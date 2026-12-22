// أهل القرية: كل نوع شبكة وحدة Instanced، والمشي في الشيدر
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeFolk, stepFolk, awake, linesFor } from './folklogic.js';

// الأدوار: 0 بشرة، 1 ثوب، 2 لون ثاني، 3 شعر، 4 أبيض، 5 غامق، 6 فانوس، 7 شفاه
// المفاصل: 0 جسم، 1 ذراع يسار، 2 ذراع يمين، 3 رجل يسار، 4 رجل يمين، 5 راس، 6 ثوب
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function shape(type, far) {
  const q = (n, low) => Math.max(low, Math.round(n * (far ? .42 : .74)));                     // far: نسخة خفيفة للبعيد
  const parts = [], add = (g, role, joint) => { if (type < 3 && (joint === 3 || joint === 4)) joint += 3; /* تحت الدشداشة الخطوة أقصر */  g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { a[i * 2] = role; a[i * 2 + 1] = joint; } g.setAttribute('aPart', new THREE.BufferAttribute(a, 2)); parts.push(g); };
  const ball = (x, y, z, a, b, c, role, joint, w = 14, h = 10) => far && Math.max(a, b, c) < .03 || add(new THREE.SphereGeometry(1, q(w, 6), q(h, 4)).scale(a, b, c).translate(x, y, z), role, joint);
  const lathe = (pts, dz, role, joint, seg = 20, z = 0) => add(new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(far ? pts.length : Math.round(pts.length * 1.5)), q(seg, 8)).scale(1, 1, dz).translate(0, 0, z), role, joint);
  const tube = (pts, r, role, joint, seg = 8) => { if (far && r[0] < .012 && role !== 5) return; seg = far ? Math.min(seg, 3) : Math.min(seg, 6); const n = far ? 5 : 8, c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(c, seg, 1, n), pos = g.attributes.position, P = V(), q = V(); for (let i = 0; i < pos.count; i++) { const u = Math.floor(i / (n + 1)) / seg; c.getPointAt(u, P); q.fromBufferAttribute(pos, i).sub(P).multiplyScalar(r[0] + (r[1] - r[0]) * u).add(P); pos.setXYZ(i, q.x, q.y, q.z); } add(g, role, joint); };
  const ring = (y, R, r, dz, role, joint, tx = 0, z = 0, tz = 0) => far && r < .008 || add(new THREE.TorusGeometry(R, r, far ? 4 : 6, q(24, 9)).rotateX(Math.PI / 2).rotateX(tx).rotateZ(tz).scale(1, 1, dz).translate(0, y, z), role, joint);
  const kid = type === 4, k = kid ? 1.42 : 1, H = (y, z = 0) => [1.5 + (y - 1.5) * k, z * k];      // راس الطفل أكبر بالنسبة لجسمه
  const face = (x, y, z, a, b, c, role, w = 10, h = 8) => { const [Y, Z] = H(y, z); ball(x * k, Y, Z, a * k, b * k, c * k, role, 5, w, h); };
  // الوجه
  lathe([[.052, 1.4], [.05, 1.48], [.052, 1.56]], 1, 0, 0, 12); face(0, 1.625, 0, .097, .128, .108, 0, 22, 16);
  for (const s of [-1, 1]) { face(s * .037, 1.637, .0945, .0175, .0125, .0085, 4); face(s * .036, 1.637, .1015, .0085, .0105, .004, 5); face(s * .038, 1.669, .0915, .02, .0038, .008, type === 1 ? 4 : 3); if (type !== 2) face(s * .097, 1.62, -.004, .012, .027, .018, 0); }
  face(0, 1.606, .107, .0125, .023, .015, 0); face(0, 1.562, .0945, .013, .0045, .005, 7); for (const s of [-1, 1]) face(s * .013, 1.5645, .0928, .007, .0035, .004, 7, 6, 5);
  // الأذرع
  const sleeve = type === 3 || kid ? .55 : 1;
  for (const s of [-1, 1]) {
    const j = s < 0 ? 1 : 2, a = [s * .158, 1.362, 0], b = [s * .235, 1.13, -.012], c = [s * .25, .885, .055], cloth = type === 3 ? 1 : 1;
    ball(...a, .068, .066, .064, cloth, j, 14, 10);
    if (sleeve < 1) { tube([a, b], [.064, .06], 1, j, 5); tube([[s * .242, 1.15, -.01], [s * .25, 1.0, .02], c], [.042, .032], 0, j, 6); } else tube([a, b, c], [.064, type === 2 ? .07 : .056], 1, j, 9);
    ball(s * .25, .835, .068, .029, .048, .036, 0, j, 10, 8); ball(s * .232, .845, .095, .011, .026, .012, 0, j, 8, 6);
  }
  // الأقدام
  for (const s of [-1, 1]) { const j = s < 0 ? 3 : 4, x = s * .088; ball(x, .05, .045, .043, .034, .105, 0, j, 10, 8); ball(x, .014, .045, .05, .015, .115, 5, j, 10, 6); ball(x, .066, .06, .05, .014, .022, 5, j, 10, 6); tube([[x, .5, 0], [x, .07, 0]], [.055, .036], type === 3 ? 2 : 0, j, 4); }
  if (type === 3 || kid) {                       // قميص وسروال
    for (const s of [-1, 1]) { const j = s < 0 ? 3 : 4; tube([[s * .075, .88, 0], [s * .09, .5, .008], [s * .09, kid ? .36 : .14, 0]], [.09, kid ? .085 : .07], 2, j, 7); }
    lathe([[.001, .77], [.205, .77], [.19, .95], [.2, 1.2], [.186, 1.35], [.115, 1.43], [.05, 1.475]], .7, 1, 0); ring(.96, .178, .026, .7, kid ? 2 : 5, 0);
  } else {
    const wide = type === 2 ? .275 : .235;
    lathe([[.001, .13], [wide, .115], [wide * .92, .4], [.192, .82], [.182, 1.02], [type === 2 ? .19 : .2, 1.23], [.188, 1.36], [.11, 1.445], [.056, 1.485]], .68, 1, 6, 26);
    if (type === 2) { ring(.135, wide * .985, .014, .68, 2, 6); ring(.2, wide * .962, .007, .68, 2, 6); }
    else { ring(1.475, .06, .009, 1, 2, 0); tube([[.012, 1.47, .06], [.016, 1.37, .126], [.016, 1.25, .137]], [.007, .012], 2, 0, 5); }
  }
  // الراس
  if (type === 0) {                              // كمة ولحية خفيفة
    const [y, z] = H(1.675, -.004); add(new THREE.CylinderGeometry(.093, .101, .075, 24, 2).scale(1, 1, 1.08).translate(0, y + .03, z), 4, 5); ball(0, y + .067, z, .093, .017, .1, 4, 5, 22, 6); ring(y + .012, .1015, .0055, 1.08, 2, 5, 0, z); ring(y + .05, .0965, .004, 1.08, 2, 5, 0, z);
    face(0, 1.552, .018, .078, .05, .084, 3, 16, 10); face(0, 1.565, .1035, .018, .005, .005, 7); face(0, 1.583, .101, .028, .006, .008, 3); face(0, 1.64, -.024, .1, .085, .094, 3, 16, 12);
  } else if (type === 1) {                       // مصر ولحية بيضاء وعصا
    for (const [y, r, t, a, b] of [[1.69, .098, .03, .16, .1], [1.712, .094, .03, -.1, -.16], [1.735, .08, .03, .12, -.05]]) ring(y, r, t, 1.1, 2, 5, a, -.006, b);
    ball(0, 1.735, -.008, .085, .05, .092, 2, 5, 18, 10); tube([[.05, 1.7, -.09], [.075, 1.6, -.125], [.07, 1.47, -.13]], [.024, .034], 2, 5, 6);
    face(0, 1.535, .03, .07, .075, .08, 4, 16, 12); face(0, 1.583, .102, .032, .008, .009, 4); face(0, 1.565, .1115, .015, .004, .004, 7);
    tube([[.262, .9, .1], [.265, .45, .12], [.268, .02, .14]], [.013, .011], 5, 2, 6); ball(.262, .915, .1, .022, .02, .03, 5, 2, 8, 6);
  } else if (type === 2) {                       // شيلة
    face(0, 1.632, -.021, .118, .142, .114, 2, 24, 16); lathe([[.238, 1.22], [.232, 1.33], [.19, 1.41], [.125, 1.465], [.104, 1.53], [.112, 1.6]], .8, 2, 0, 26, -.002); tube([[-.08, 1.49, .075], [.02, 1.44, .125], [.1, 1.31, .172], [.108, 1.1, .165]], [.03, .045], 2, 0, 8);
  } else if (type === 3) {                       // قبعة خوص
    face(0, 1.652, -.02, .104, .108, .102, 3, 18, 12); add(new THREE.ConeGeometry(.235, .13, 26, 2, true).translate(0, 1.76, -.004), 6.5, 5); add(new THREE.ConeGeometry(.235, .02, 26, 1).rotateX(Math.PI).translate(0, 1.686, -.004), 6.5, 5); ring(1.74, .115, .008, 1, 2, 5);
  } else { face(0, 1.655, -.02, .106, .114, .104, 3, 18, 12); for (const x of [-.05, 0, .05]) face(x, 1.715, .062, .032, .03, .034, 3, 8, 6); }
  if (type === 0) { tube([[-.25, .82, .075], [-.25, .72, .08]], [.004, .004], 5, 1, 2); ball(-.25, .64, .08, .052, .07, .052, 6, 1, 12, 8); ball(-.25, .708, .08, .034, .012, .034, 5.5, 1, 8, 4); ball(-.25, .572, .08, .034, .012, .034, 5.5, 1, 8, 4); }
  return mergeGeometries(parts);
}
const CLOTH = [[0xf6f1e4, 0xe9dcc0, 0xc9d8dc, 0xd8c7b0, 0xb9c4a4], [0xf3eddd, 0xddd0b8, 0xcfd3cb], [0x8c2f4b, 0x1f6f78, 0x6a4a8c, 0xb5652a, 0x2f5a3c, 0x9a3b30], [0x6d7f58, 0x9a6b3f, 0x4f6d84], [0xe0a030, 0x3f8f9a, 0xc8503c, 0x7aa24a, 0xd77fa0]];
const EXTRA = [[0xa8412f, 0x2b6f7a, 0x7a5a24, 0x4a5a8c], [0xb0402f, 0x3a6a7c, 0xc79a3c, 0x6a7a4a], [0xb8402f, 0x2c7f86, 0xc77a9a, 0x2f4470, 0xe6ddd0, 0x7c3f6a, 0xc0662c], [0x3b3a48, 0x4a3b30, 0x34434a], [0x3a4a6a, 0x5a4636, 0x44404c]];
const SKIN = [0xc98d62, 0xb5774c, 0xd9a279, 0x9a6240, 0xe0b08a], HAIR = [0x1c1412, 0x2a1c16, 0x120e10];
const pick = (a, i) => new THREE.Color(a[i % a.length]);

export function initFolk(api) {
  const F = { all: makeFolk(), near: null, hold: null, time: { value: 0 }, night: { value: 0 } }, sets = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), P = V(), S = V(), dir = V();
  F.build = (group, coll) => {
    F.g = new THREE.Group(); group.add(F.g);
    const mat = new THREE.MeshLambertMaterial();
    mat.onBeforeCompile = s => {
      s.uniforms.uNight = F.night;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 aPart;attribute vec4 iMove;attribute vec3 iSkin,iCloth,iExtra,iHair;uniform float uNight;varying vec3 vTint;varying float vLamp;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float role=aPart.x,part=floor(aPart.y+.5),sw=sin(iMove.x)*iMove.y;mat3 R=mat3(1.);vec3 piv=vec3(0.);
if(part==1.){R=rx(-sw*.5-.04);piv=vec3(-.158,1.362,0.);}
else if(part==2.){R=rz(iMove.z*.35)*rx(sw*.5-.04-iMove.z*2.1+iMove.z*.16*sin(iMove.x*.5));piv=vec3(.158,1.362,0.);}
else if(part==3.){R=rx(sw*.42);piv=vec3(-.09,.9,0.);}
else if(part==4.){R=rx(-sw*.42);piv=vec3(.09,.9,0.);}
else if(part==6.){R=rx(sw*.08);piv=vec3(-.09,.9,0.);}
else if(part==7.){R=rx(-sw*.08);piv=vec3(.09,.9,0.);}
else if(part==5.){R=ry(iMove.w)*rx(.03*sin(iMove.x*2.)*iMove.y);piv=vec3(0.,1.5,0.);}
objectNormal=R*objectNormal;
vTint=role<.5?iSkin:role<1.5?iCloth:role<2.5?iExtra:role<3.5?iHair:role<4.5?vec3(.87,.85,.8):role<5.8?vec3(.05,.035,.03):role<6.2?vec3(1.,.5,.16):role<6.8?vec3(.62,.45,.2):iSkin*vec3(.62,.42,.4);
vLamp=role>5.8&&role<6.2?1.:0.;`)
        .replace('#include <begin_vertex>', `vec3 transformed=R*(position-piv)+piv;
if(part==6.){float low=clamp((.95-position.y)/.85,0.,1.);transformed.z-=sw*.21*low*clamp(-position.x*9.,-1.,1.);}
transformed.y+=.018*abs(cos(iMove.x))*iMove.y;
if(part==1.&&(role>5.4&&role<6.2||role==5.&&position.y<.83))transformed=mix(R*(vec3(-.25,.835,.068)-piv)+piv,transformed,step(.35,uNight));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint;varying float vLamp;').replace('#include <color_fragment>', 'diffuseColor.rgb=vTint;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vTint*vLamp*.9+vTint*.05;');
    };
    for (let j = 0; j < 10; j++) {                 // 0-4 قريب، 5-9 بعيد
      const t = j % 5, men = F.all.filter(p => p.type === t), n = men.length + (t < 3 ? 6 : 0), geo = shape(t, j > 4), mesh = new THREE.InstancedMesh(geo, mat, n), at = {};
      for (const k of ['iSkin', 'iCloth', 'iExtra', 'iHair']) geo.setAttribute(k, at[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('iMove', at.iMove = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); at.iMove.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false; mesh.count = 0; F.g.add(mesh); sets.push({ mesh, at, n: 0 });
    }
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 3, 32, 32, 31); g.addColorStop(0, '#000b'); g.addColorStop(.5, '#0006'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    F.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, .85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }), F.all.length + 18); F.shade.frustumCulled = false; F.shade.renderOrder = 3; F.g.add(F.shade);
    F.coll = coll; for (const p of F.all) dress(p);
  };
  const dress = p => { const i = p.id; p.size = p.type === 4 ? .66 + (i % 3) * .04 : (p.type === 2 ? .945 : 1) * (.97 + (i * 7 % 5) * .015); p.tint = [pick(SKIN, i * 3 + 1), pick(CLOTH[p.type], i), pick(EXTRA[p.type], i * 2 + 1), p.type === 1 ? new THREE.Color(0xcfc9bf) : pick(HAIR, i)]; p.y ??= 0; p.c = { x: p.x, z: p.z, r: .3 }; F.coll.push(p.c); };
  // ناس في أزقة البلدة القديمة بعد ما يحمّل مجسّمها: أقرب أرض مستوية تحت السطح اللي توصل له
  F.settle = (area, x, z, floor, names) => {
    const y = floor(x, z), spots = [], flat = (X, Z, r) => { const h = floor(X, Z); return h > 1 && h < y - 5 && [0, 1, 2, 3, 4, 5, 6, 7].every(i => Math.abs(floor(X + r * Math.cos(i * .785), Z + r * Math.sin(i * .785)) - h) < .22) ? h : 0; };
    find: for (let r = 3; r < 46; r += 1) for (let a = 0; a < 6.28; a += 1.2 / r) { const X = x + r * Math.cos(a), Z = z + r * Math.sin(a), h = flat(X, Z, 2); if (h) { spots.push(...names.map((_, i) => [X + 1.05 * Math.cos(i * 2.1), Z + 1.05 * Math.sin(i * 2.1), h])); x = X; z = Z; break find; } }
    spots.forEach(([X, Z, h], i) => { const [name, type] = names[i], p = { name, type, x: X, z: Z, y: h, area, late: 1, home: Math.atan2(x - X, z - Z), stand: 1, id: F.all.length, phase: i, stride: 0, wave: 0, look: 0, v: 0, on: true }; p.yaw = p.home; dress(p); F.all.push(p); });
    return spots.length;
  };
  F.tick = (dt, T, p, y, t, night, camera) => {
    F.night.value = night; F.near = null; let best = 2.3, n = 0; for (const s of sets) s.n = 0; camera.getWorldDirection(dir);
    if (F.hold && (!api.W.dlg || api.W.dlg.npc !== F.hold || Math.hypot(F.hold.x - p.x, F.hold.z - p.z) > 4.5)) { if (api.W.dlg?.npc === F.hold) api.closeDlg(); F.hold = null; }
    for (const o of F.all) {
      const d = Math.hypot(o.x - p.x, o.z - p.z), up = Math.abs(o.y - y) > 1.2, want = awake(o, t);
      if (want !== o.on && o !== F.hold && (d > 45 || d > 9 && (o.x - camera.position.x) * dir.x + (o.z - camera.position.z) * dir.z < -2 || F.fresh)) o.on = !!want;
      o.c.r = o.on && !up ? .3 : -9; if (!o.on) continue;
      if (d > (api.lite?.on ? 55 * api.lite.k : 85)) { if (o.loop) stepFolk(o, [], dt, T, { x: 1e4, z: 1e4 }); o.c.x = o.x; o.c.z = o.z; continue; }
      stepFolk(o, F.all, dt, T, { x: p.x, z: p.z, up }, o === F.hold); o.c.x = o.x; o.c.z = o.z;
      if (d < best && !up) { best = d; F.near = o; }
      const back = (o.x - camera.position.x) * dir.x + (o.z - camera.position.z) * dir.z < -2.5; if (back) continue;
      const s = sets[o.type + (d > (api.lite?.on ? 8 * api.lite.k : 13) ? 5 : 0)], i = s.n++; Q.setFromAxisAngle(UP, o.yaw); M.compose(P.set(o.x, o.y + .03, o.z), Q, S.setScalar(o.size)); s.mesh.setMatrixAt(i, M);
      s.at.iMove.setXYZW(i, o.phase, o.stride, o.type === 1 ? o.wave * .12 : o.wave, o.look); ['iSkin', 'iCloth', 'iExtra', 'iHair'].forEach((k, j) => s.at[k].setXYZ(i, o.tint[j].r, o.tint[j].g, o.tint[j].b));
      if (d < 40) F.shade.setMatrixAt(n++, M.makeScale(o.size, 1, o.size).setPosition(o.x, o.y + .055, o.z));
    }
    F.fresh = false;
    for (const s of sets) { s.mesh.count = s.n; s.mesh.visible = s.n > 0; s.mesh.instanceMatrix.needsUpdate = true; for (const a of Object.values(s.at)) a.needsUpdate = true; }
    F.shade.count = n; F.shade.instanceMatrix.needsUpdate = true;
  };
  F.talk = t => { const o = F.near; if (!o || api.W.dlg) return; F.hold = o; api.openDlg(o.name, linesFor(o, t, api.side()), o); };
  return F;
}
