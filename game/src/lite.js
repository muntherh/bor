// تخفيف نسخة النظارة: مجسّمات أقل، رسم اللي قدامك بس، وصور أشجار للبعيد. ما يشتغل إلا في صفحة VR.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ندمج قطع ثابتة في مجسّم واحد ونحط ألوان خاماتها على الرؤوس
export function fuse(meshes) {
  const parts = meshes.map(o => {
    o.updateMatrix(); const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix), n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) o.material.color.toArray(c, i * 3);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    return g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  });
  const g = mergeGeometries(parts); g.computeBoundingSphere(); return g;
}

export function initLite({ on, renderer, camera, G, VRS, low }) {
  const L = { on, k: low ? .7 : 1, eye: null }, dir = new THREE.Vector3(), memo = new Map(), statics = [], homes = [];
  // داخل النظارة العين هي راس اللاعب، مو كاميرا الشاشة
  L.eye = { position: new THREE.Vector3(), getWorldDirection: t => VRS.on && VRS.first ? t.copy(VRS.fwd) : camera.getWorldDirection(t) };
  const look = () => { if (VRS.on && VRS.first) L.eye.position.set(G.pos.x, G.y + 1.6, G.pos.z); else L.eye.position.copy(camera.position); L.eye.getWorldDirection(dir).setY(0); if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize(); };
  // مخروط أوسع من مجال النظارة (٨٠ درجة لكل جهة) عشان ما يبان شي ينقص لو لفّيت بسرعة
  L.sees = (x, z, r = 1) => { const a = x - L.eye.position.x, b = z - L.eye.position.z, d = Math.hypot(a, b); return d < 14 + r || a * dir.x + b * dir.z + r > .17 * d; };
  L.dist = (x, z) => Math.hypot(x - L.eye.position.x, z - L.eye.position.z);
  L.range = d => on ? d * L.k : d;
  // ما نعيد الترتيب إلا لو تحركت مترين أو لفّيت ١١ درجة
  L.turned = key => {
    look(); const p = L.eye.position, m = memo.get(key);
    if (m && m.k === L.k && Math.hypot(p.x - m.x, p.z - m.z) < 2 && dir.x * m.a + dir.z * m.b > .981) return false;
    memo.set(key, { x: p.x, z: p.z, a: dir.x, b: dir.z, k: L.k }); return true;
  };

  // ---------- مجسّمات مبسّطة ----------
  const base = typeof document !== 'undefined' ? document.baseURI : '';
  const table = on ? Promise.all([fetch(new URL('lite/lite.json', base)), fetch(new URL('lite/lite.bin', base))]).then(async ([a, b]) => { if (!a.ok || !b.ok) throw new Error('lite ' + a.status + '/' + b.status); return [await a.json(), await b.arrayBuffer()]; }).catch(e => { console.warn('نكمل بالمجسّمات الكاملة', e); return null; }) : null;
  const indexOf = (t, name, lv, key) => { const e = t?.[0][name]?.[lv]?.[key]; return e && new THREE.BufferAttribute(e[2] ? new Uint32Array(t[1], e[0], e[1]) : new Uint16Array(t[1], e[0], e[1]), 1); };
  L.trim = async (name, gltf, lv = 0) => {
    if (!on) return gltf; const t = await table;
    gltf.scene.traverse(o => { const a = o.isMesh && gltf.parser.associations.get(o); const ix = a && indexOf(t, name, lv, a.meshes + '_' + a.primitives); if (ix) o.geometry.setIndex(ix); });
    return gltf;
  };

  // ---------- صور أصغر وخامات أرخص ----------
  const done = new WeakSet();
  L.shrink = async (tex, max) => {
    const im = tex?.image, s = tex && Math.max(im?.width || 0, im?.height || 0); if (!s || s <= max || done.has(tex.source)) return; done.add(tex.source);
    const r = max / s, b = await createImageBitmap(im, { resizeWidth: Math.round(im.width * r), resizeHeight: Math.round(im.height * r), resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    tex.source.data = b; tex.needsUpdate = true;
  };
  L.slim = async (gltf, { max = 1024, swap = true } = {}) => {
    if (!on) return gltf; const made = new Map(), jobs = [];
    gltf.scene.traverse(o => {
      if (!o.isMesh) return; const one = m => {
        if (made.has(m)) return made.get(m); let r = m;
        if (swap && m.isMeshStandardMaterial) { r = new THREE.MeshLambertMaterial({ name: m.name, color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, alphaMap: m.alphaMap, alphaTest: m.alphaTest, transparent: m.transparent, opacity: m.opacity, side: m.side, vertexColors: m.vertexColors, depthWrite: m.depthWrite }); }
        if (r.transparent && r.side === THREE.DoubleSide) r.forceSinglePass = true;
        for (const k of ['map', 'emissiveMap', 'alphaMap', 'normalMap', 'roughnessMap', 'metalnessMap']) if (r[k]) jobs.push(L.shrink(r[k], max));
        made.set(m, r); return r;
      };
      o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    });
    await Promise.all(jobs).catch(e => console.warn('lite texture', e)); return gltf;
  };

  // نصوّر مجسّم في صورة شفافة (مرة وحدة وقت التحميل)
  const shoot = (w, h, tint, meshes, lights, run) => {
    const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, 0, -100, 100); scene.add(...meshes, ...lights);
    // خلفية بلون المجسّم وشفافية صفر عشان الحواف ما تسودّ من بعيد
    const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.NoBlending, uniforms: { c: { value: tint } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,0.);}' })); back.frustumCulled = false; back.renderOrder = -1; scene.add(back);
    const old = renderer.getRenderTarget(), ac = renderer.autoClear, xr = renderer.xr.enabled, sh = renderer.shadowMap.enabled; renderer.xr.enabled = renderer.autoClear = renderer.shadowMap.enabled = false; renderer.setRenderTarget(rt); renderer.clear();
    run((x, y, a, b) => { rt.viewport.set(x, y, a, b); rt.scissor.set(x, y, a, b); rt.scissorTest = true; renderer.setRenderTarget(rt); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); renderer.render(scene, cam); }, cam);
    renderer.setRenderTarget(old); renderer.autoClear = ac; renderer.xr.enabled = xr; renderer.shadowMap.enabled = sh; for (const m of [...meshes, back]) m.material.dispose(); back.geometry.dispose(); return rt.texture;
  };

  // ---------- قطع المباني المكررة: نرسم اللي قدامك ونترك التفاصيل الصغيرة البعيدة ----------
  L.adopt = mesh => {
    mesh.userData.solid = true; if (!on) return;
    const n = mesh.count, M = mesh.instanceMatrix.array.slice(), C = mesh.instanceColor?.array.slice(), at = new Float32Array(n * 4), m = new THREE.Matrix4(), c = new THREE.Vector3();
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere(); const s = mesh.geometry.boundingSphere;
    for (let i = 0; i < n; i++) { m.fromArray(M, i * 16); c.copy(s.center).applyMatrix4(m); const e = m.elements, w = [0, 4, 8].map(k => Math.hypot(e[k], e[k + 1], e[k + 2])).sort((a, b) => a - b); at.set([c.x, c.z, s.radius * w[2], (22 + 260 * w[1] * (mesh.geometry.type === 'BoxGeometry' ? 1 : 2))], i * 4); }
    mesh.frustumCulled = false; statics.push({ mesh, n, M, C, at }); memo.delete('town');
  };
  const sweep = ({ mesh, n, M, C, at }) => {
    const A = mesh.instanceMatrix.array, B = mesh.instanceColor?.array; let k = 0;
    for (let i = 0; i < n; i++) {
      const x = at[i * 4], z = at[i * 4 + 1], r = at[i * 4 + 2]; if (L.dist(x, z) > at[i * 4 + 3] * L.k || !L.sees(x, z, r)) continue;
      for (let j = 0; j < 16; j++) A[k * 16 + j] = M[i * 16 + j]; if (C) for (let j = 0; j < 3; j++) B[k * 3 + j] = C[i * 3 + j]; k++;
    }
    mesh.count = k; mesh.visible = k > 0; if (!k) return;
    for (const [a, w] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) if (a) { a.clearUpdateRanges(); a.addUpdateRange(0, k * w); a.needsUpdate = true; }
  };
  // قبضة العاصفة تكسّر القطع برقمها: نرجّع كل قطعة مكانها ونوقف الترتيب من أول ضربة
  L.release = () => {
    if (!on || L.freed) return; L.freed = true;
    for (const { mesh, n, M, C } of statics) { mesh.instanceMatrix.array.set(M); mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.needsUpdate = true; if (C) { mesh.instanceColor.array.set(C); mesh.instanceColor.clearUpdateRanges(); mesh.instanceColor.needsUpdate = true; } mesh.count = n; mesh.visible = true; }
    for (const h of homes) { h.near.instanceMatrix.array.set(h.M); h.near.instanceMatrix.needsUpdate = true; h.near.count = h.n; h.near.visible = true; h.far.count = 0; h.far.visible = false; }
  };
  // البيوت: القريب مجسّم كامل، والبعيد صورة من ١٦ زاوية نختار أقربها لعينك
  L.houses = near => {
    if (!on) return; const S = 320, geo = near.geometry; geo.computeBoundingBox(); const b = geo.boundingBox, R = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z) * 1.16, H = b.max.y * 1.02;
    const sunH = new THREE.DirectionalLight(0xffffff, 1.3); sunH.position.set(.5, 1, .55);
    const map = shoot(S * 4, S * 4, new THREE.Color(.16, .07, .05), [new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: near.material.map, side: 2 }))], [new THREE.HemisphereLight(0xffffff, 0x9a8f84, 2.5), sunH], (draw, cam) => {
      Object.assign(cam, { left: -R, right: R, top: H, bottom: 0 }); for (let i = 0; i < 16; i++) { cam.rotation.y = i * Math.PI / 8; draw(i % 4 * S, (i >> 2) * S, S, S); }
    });
    const g = new THREE.PlaneGeometry(R * 2, H).translate(0, H / 2, 0), nn = g.attributes.normal; for (let i = 0; i < 4; i++) nn.setXYZ(i, 0, 1, 0); const tile = new THREE.InstancedBufferAttribute(new Float32Array(near.count * 2), 2); g.setAttribute('iTile', tile);
    const mat = new THREE.MeshLambertMaterial({ name: 'far-house', map, alphaTest: .5 }); mat.onBeforeCompile = s => { s.vertexShader = 'attribute vec2 iTile;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(uv+iTile)*.25;'); }; mat.customProgramCacheKey = () => 'farHouse';
    const far = new THREE.InstancedMesh(g, mat, near.count); far.frustumCulled = false; far.count = 0; near.parent.add(far); homes.push({ near, far, tile, M: near.instanceMatrix.array.slice(), n: near.count, R }); memo.delete('town');
  };
  L.update = () => {
    if (!on || L.freed || !L.turned('town')) return; for (const s of statics) sweep(s);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    for (const h of homes) {
      h.near.count = h.far.count = 0;
      for (let i = 0; i < h.n; i++) {
        m.fromArray(h.M, i * 16).decompose(p, q, s); if (!L.sees(p.x, p.z, 14)) continue;
        if (L.dist(p.x, p.z) < h.R * s.x * 6.2 * L.k) { h.near.setMatrixAt(h.near.count++, m); continue; }
        const face = Math.atan2(L.eye.position.x - p.x, L.eye.position.z - p.z), own = 2 * Math.atan2(q.y, q.w), v = (Math.round((face - own) / (Math.PI / 8)) % 16 + 16) % 16, c = h.far.count++;
        h.far.setMatrixAt(c, m.compose(p, q.setFromAxisAngle(up, face), s)); h.tile.setXY(c, v % 4, v >> 2);
      }
      h.tile.needsUpdate = true; for (const t of [h.near, h.far]) { t.visible = t.count > 0; t.instanceMatrix.needsUpdate = true; }
    }
  };

  // ---------- أشجار بعيدة: نصوّر الشجرة من جهتين ونرسمها لوحين متقاطعين ----------
  L.billboard = (parts, type) => {
    const S = 512, box = new THREE.Box3(), leaf = parts.find(p => p.leaves)?.mat.color || new THREE.Color(1, 1, 1), list = [];
    for (const { geo, mat } of parts) { geo.computeBoundingBox(); box.union(geo.boundingBox); list.push(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: mat.map, color: mat.color, alphaTest: mat.alphaTest, side: 2 }))); }
    const w = Math.max(-box.min.x, box.max.x, -box.min.z, box.max.z) * 1.02, h = box.max.y * 1.01, sun = new THREE.DirectionalLight(0xffffff, 3.4); sun.position.set(.5, 1, .55);
    // إضاءة وقت التصوير تعطي الشجرة عمقها: فوق فاتح وتحت وداخل أغمق
    const map = shoot(S * 2, S, new THREE.Color(.09, .13, .035).multiply(leaf), list, [sun, new THREE.HemisphereLight(0xffffff, 0x3c4030, 1.5)], (draw, cam) => { Object.assign(cam, { left: -w, right: w, top: h, bottom: 0 }); for (let i = 0; i < 2; i++) { cam.rotation.y = i * Math.PI / 2; draw(i * S, 0, S, S); } });
    const p = [], u = [], nn = [], ix = [];
    for (let v = 0; v < 2; v++) for (const s of [1, -1]) { // وجهين لكل لوح، والنورمال لفوق عشان ضوء الشمس يكون متساوي
      const a = v * Math.PI / 2, cx = Math.cos(a), sx = -Math.sin(a), o = p.length / 3;
      for (const [q, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(q * w * cx, y * h, q * w * sx); u.push((v + (q + 1) / 2) / 2, y); nn.push(0, 1, 0); }
      ix.push(...(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map(k => k + o));
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setIndex(ix);
    const m = new THREE.MeshLambertMaterial({ name: 'far-tree-' + type, map, alphaTest: .42, color: 0xb4b4b4, emissiveMap: map, emissive: new THREE.Color(.335, .394, .333) });
    return [{ geo: g, mat: m, leaves: true }];
  };

  // ---------- ظل دائري تحت الشخصيات بدل خريطة الظل ----------
  if (on) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 3, 32, 32, 31); r.addColorStop(0, '#000a'); r.addColorStop(1, '#0000'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
    L.dots = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), 32); L.dots.frustumCulled = false; L.dots.count = 0;
  }
  L.shades = list => { const m = new THREE.Matrix4(); let n = 0; for (const [x, y, z] of list) if (n < 32) L.dots.setMatrixAt(n++, m.makeTranslation(x, y + .035, z)); L.dots.count = n; L.dots.visible = n > 0; L.dots.instanceMatrix.needsUpdate = true; };

  // ---------- لو النظارة ما لحقت: نقرّب مسافات التفاصيل خطوة خطوة ----------
  const t = []; let sum = 0, slow = 0; L.fps = 0;
  L.frame = (dt, target = 72) => {
    if (!VRS.on || dt > .25) { t.length = sum = slow = 0; return; }
    t.push(dt); if ((sum += dt) < 2) return; t.sort((a, b) => a - b); L.fps = 1 / t[t.length >> 1]; t.length = sum = 0;
    slow = L.fps < target * .88 ? slow + 1 : 0; if (slow >= 2 && L.k > .45) { L.k = Math.max(.45, L.k - .15); slow = 0; }
  };
  return L;
}
