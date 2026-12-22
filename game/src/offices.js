// مكاتب الشخصيات: غرفة واحدة تنحمّل عند الدخول، والقرية تختفي وأنت داخلها.
// الـGLB من blender/office_*.py: خامات على UV0، والضوء المخبوز على UV1 في خانة occlusion.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { fuse } from './lite.js';

const box = (x, z, hx, hz, a = 0) => ({ x, z, hx, hz, c: Math.cos(a), s: Math.sin(a), R: Math.hypot(hx, hz) });
export const OFFICES = {
  maple: {
    label: 'مكتب القيقب', note: 'مقر ناروتو  •  مبنى المجلس', file: 'offices/maple.glb',
    door: [0, -54.2], back: [0, -51.6], spawn: [0, 2.1], exit: [0, 4.4], walk: 4.55, wallZ: -3.8, ceil: 4.0,
    who: { model: 'naruto', name: 'ناروتو', at: [0, -2.72], h: 1.86, reach: 3.1 },
    solid: { c: [{ x: 3.15, z: -2.45, r: .42 }, { x: 3, z: 1.2, r: .5 }], s: [], b: [box(0, -1.95, 1.56, .52), box(0, -3.3, .34, .3)], river: false },
    shelfX: -3.95,
    lines: [
      ['حيّاك في مكتب القيقب! الباب مفتوح لكل أهل القرية.', 'هذي الرفوف فيها طلبات الناس، وكل لفافة وراها أحد ينتظر المساعدة.', 'ابدأ بساحة الحرس، وتدرّب زين قبل ما تطلع من البوابة.'],
      ['رجعت بسرعة! شكلك جاهز لمهمة ثانية.', 'افتح قائمة الرحلات واختار وجهتك. وإذا تعبت، الشاي على الطاولة.'],
      ['شوف الغروب من النافذة. كل بيت تحت هو سبب نتعب عشانه.', 'لا تشيل كل شي بروحك. القوي هو اللي يعرف متى يطلب عون.']
    ]
  },
  rain: {
    label: 'مرصد المطر', note: 'مقر ساسكي  •  دار الحرس الشرقية', file: 'offices/rain.glb', wet: true,
    door: [14.6, 4.7], back: [14.6, 7.5], hut: [4.6, 3.8, 3.7], spawn: [0, 1.0], exit: [0, 3.2], rect: [3.95, 3.15], out: [4.35, 3.35], ceil: 3.4,
    skin: { frame: 0x2c3442, panel: 0x35508c, trim: 0xc3ccd6, paper: 0xcfe0f2, wall: 0x7f8fa6, board: '#1a2233', ink: '#e4edf8' },
    mood: { bg: 0x5f748f, sky: 0xc9d8ea, ground: 0x3c4657, hemi: 1.9, key: 0xdce8f8, kv: 1.6 },
    who: { model: 'sasuke', name: 'ساسكي', at: [0, -2.05], h: 1.82, reach: 2.8 },
    solid: { c: [{ x: -3.7, z: -2.8, r: .2 }, { x: 3.6, z: 2.9, r: .2 }, { x: -3.7, z: 2.9, r: .2 }], s: [], b: [box(0, -.75, 1.18, .55)], river: false },
    lines: [
      ['ادخل بهدوء. المطر يغطي خطواتك، بس ما يغطي نيتك.', 'هذي الخريطة فيها كل طريق حول القرية. اللي يعرف الطريق ما ينصاد.'],
      ['ما أحتاج أحد يمدح شغلي. يكفيني إن البوابة محروسة.', 'تبي تتدرب؟ لقيني عند النهر.'],
      ['اسمع المطر شوي. أحيانًا أحسن خطة هي إنك تنتظر.']
    ]
  },
  candle: {
    label: 'غرفة الشموع', gain: { 'floor-floor': 2.4, floor: 1.35, walls: 1.5, props: 1.2 }, note: 'مقر إيتاتشي  •  الجناح الغربي للمجلس', file: 'offices/candle.glb',
    door: [-8.5, -52.6], turn: Math.PI / 2, back: [-5.9, -52.6], hut: [4.2, 3.9, 3.7], spawn: [0, 1.5], exit: [0, 3.4], walk: 3.45, camWalk: 3.75, wallZ: -3.3, ceil: 3.7,
    skin: { frame: 0x1d1719, panel: 0x6b1d2c, trim: 0xb08440, paper: 0xffc27a, wall: 0x3a2529, board: '#1a1013', ink: '#f0c987' },
    mood: { bg: 0x0a0608, sky: 0xffc48a, ground: 0x4a2030, hemi: 1.35, key: 0xffa050, kv: 1.5 },
    who: { model: 'itachi', name: 'إيتاتشي', at: [0, -2.3], h: 1.84, reach: 2.7 },
    solid: { c: [], s: [], b: [box(0, -1.35, .78, .42), box(-2.2, .35, .68, 1.16), box(2.2, .35, .68, 1.16)], river: false },
    lines: [
      ['اجلس إذا تعبت. الشمعة ما تستعجل، وأنت بعد لا تستعجل.', 'شوف الماء الساكن. إذا هدأت مثله، بتشوف كل شي بوضوح.'],
      ['كل شمعة هنا لشخص وعدت أحميه.', 'القوة بدون رحمة مجرد ظل طويل.'],
      ['إذا بغيت نزال، بتلقاني في ساحة القرية. هنا بس شاي وهدوء.']
    ]
  },
  rock: {
    label: 'قاعة الصخر', note: 'مقر مادارا  •  طرف حيّ الجبل', file: 'offices/rock.glb',
    door: [-54.3, -87], back: [-54.3, -84.2], hut: [6.2, 4.6, 4.8], spawn: [0, 2.3], exit: [0, 4.6], rect: [5.3, 4.55], out: [5.7, 4.8], ceil: 5.6,
    skin: { frame: 0x322c30, panel: 0x4a2422, trim: 0xb06a3c, paper: 0xff9a5a, wall: 0x57494a, board: '#231a1c', ink: '#ffb98a' },
    mood: { bg: 0x1a0a0e, sky: 0xffb898, ground: 0x4a2426, hemi: 1.6, key: 0xff8a50, kv: 2.0 },
    who: { model: 'sage', name: 'مادارا', at: [0, -3.2], y: .54, h: 1.95, reach: 3.2 },
    solid: { c: [-3.3, 0, 3.3].flatMap(z => [-4.55, 4.55].map(x => ({ x, z, r: .58 }))).concat([-1, 1].flatMap(s => [{ x: s * 2.45, z: -1.55, r: .44 }, { x: s * 2.75, z: 2.6, r: .44 }])), s: [], b: [box(0, -3.55, 2.5, 1.45)], river: false },
    lines: [
      ['وصلت لين هنا؟ أغلبهم يرجعون من أول الدرج.', 'هذي القاعة انحفرت في الصخر، وما طاحت منها حصاة وحدة.'],
      ['الناس تبني جدران من خوفها. أنا بنيتها عشان أفكر.', 'إذا تبي تختبر نفسك، قمر الدم ينتظرك.'],
      ['النار تعلّمك شي واحد: لا تقرب إلا وأنت مستعد.']
    ]
  },
  white: {
    label: 'المكتب الأبيض', note: 'مقر غوجو  •  دار الحرس الغربية', file: 'offices/white.glb',
    door: [-14.6, 4.7], back: [-14.6, 7.5], hut: [4.6, 3.8, 3.7], spawn: [.3, 1.4], exit: [0, 3.6], rect: [4.0, 3.65], out: [4.4, 3.85], ceil: 3.8,
    skin: { frame: 0x15181d, panel: 0xe8edf2, trim: 0x4f9fdc, paper: 0xd6efff, wall: 0xe6ecf1, board: '#f4f8fb', ink: '#1d3f66' },
    mood: { bg: 0x9fd2f5, sky: 0xf2f8ff, ground: 0xb8c6d4, hemi: 2.3, key: 0xfff2dc, kv: 1.7 },
    who: { model: 'gojo', name: 'غوجو', at: [0, -2.55], h: 1.92, reach: 2.9 },
    solid: { c: [{ x: -2.1, z: 1.1, r: .44 }, { x: 3.7, z: -3.2, r: .26 }, { x: -3.8, z: -3.1, r: .26 }, { x: 3.8, z: 3.2, r: .26 }].concat([-2.5, -2.03, -1.57, -1.1, -.63].map(t => ({ x: -2.2 + 1.45 * Math.sin(t), z: 1.1 + 1.45 * Math.cos(t), r: .42 }))), s: [], b: [box(0, -1.55, 1.24, .5)], river: false },
    lines: [
      ['أهلًا أهلًا! أحلى مكتب في القرية، صح؟ لا تجاوب، أدري.', 'السقف زجاج عشان ما يفصلني عن السماء شي.'],
      ['الأريكة للضيوف، والكتب للزينة. لا تعلّم أحد.', 'درس اليوم: المسافة بينك وبين خصمك أنت اللي تقررها.'],
      ['خذ راحتك. وإذا صار خطر، أنا موجود، يعني ما في خطر.']
    ]
  }
};

export function initOffices(api) {
  const { scene, town, figure, relax, loadL, labelL, openDlg, W, hemi, key, rimL, bloom, VR } = api;
  let loader; const cache = {};
  const O = { on: null, near: null, room: null, talks: {}, has: k => k in OFFICES, shade: null };

  function load(k) {
    return cache[k] ??= (async () => {
      if (!loader) { const d = new DRACOLoader().setDecoderPath(new URL('three/addons/libs/draco/gltf/', document.baseURI).href); loader = new GLTFLoader().setDRACOLoader(d); }
      const D = OFFICES[k], [gltf, who] = await Promise.all([loader.loadAsync(D.file), loadL(D.who.model)]);
      const g = new THREE.Group(), swap = new Map(); g.name = 'office-' + k;
      gltf.scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = false;
        if (!swap.has(o.material)) swap.set(o.material, dress(o.material, D.gain?.[o.material.name] ?? D.gain?.[o.material.name.split('-')[0]] ?? 1));
        o.material = swap.get(o.material);
      });
      g.add(gltf.scene);
      const m = figure(D.who.model, who, D.who.h); if (D.who.model === 'sage') trim(m, D.who.h); relax(D.who.model, m); m.position.set(D.who.at[0], D.who.y || 0, D.who.at[1]); g.add(m); m.add(new THREE.Group());
      const tag = labelL(D.who.name); tag.position.set(D.who.at[0], (D.who.y || 0) + D.who.h + .42, D.who.at[1]); tag.scale.multiplyScalar(.62); g.add(tag);
      const out = labelL('العودة للقرية'); out.position.set(D.exit[0], 2.9, D.exit[1] + .3); out.scale.multiplyScalar(.7); g.add(out);
      const sh = blob(D.who.at[0], D.who.at[1]); sh.position.y += D.who.y || 0; g.add(sh); if (D.wet) g.add(O.rain = rain()); g.visible = false; scene.add(g);
      return { g, m, h0: m.scale.y };
    })().catch(e => { delete cache[k]; throw e; });
  }
  // الضوء كله مخبوز: على النظارة خامة بدون إضاءة، وعلى الكمبيوتر نضيف لمعة الخشب والمعدن فقط.
  function dress(m, gain) {
    const glow = m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0;
    if (glow) { const map = m.emissiveMap, c = m.emissive.clone(); if (!map) c.multiplyScalar(/lantern/.test(m.name) ? 1.7 : 1.08); return new THREE.MeshBasicMaterial({ name: m.name, map, color: c, side: map ? THREE.DoubleSide : m.side }); }
    const lm = m.aoMap; if (lm) { lm.colorSpace = THREE.SRGBColorSpace; lm.needsUpdate = true; }
    if (VR) return new THREE.MeshBasicMaterial({ name: m.name, map: m.map, color: m.metalness > .5 ? m.color.clone().multiplyScalar(1.2) : m.color, side: m.side, lightMap: lm, lightMapIntensity: 4 * Math.PI * gain });
    m.aoMap = null; m.lightMap = lm; m.lightMapIntensity = 4 * Math.PI * gain; m.metalness *= .35; m.envMapIntensity = 0;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader
      .replace('#include <lights_fragment_maps>', 'irradiance = vec3(0.);\n#include <lights_fragment_maps>')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular *= min(vec3(1.), reflectedLight.indirectDiffuse * 2.);'); };
    m.customProgramCacheKey = () => 'bakedOffice';
    return m;
  }
  // ملف الحكيم معه أذرع عملاقة (٨ م) تخرّب المقاس: نخفيها هنا ونوسّط الجسم نفسه
  function trim(m, h) {
    const b = new THREE.Box3(), c = new THREE.Vector3(), v = new THREE.Vector3(); m.updateMatrixWorld(true);
    m.traverse(o => { if (!o.isMesh) return; const n = [].concat(o.material)[0].name; if (/susano/.test(n)) { o.visible = false; return; } o.material = o.material.clone(); if (o.material.isMeshStandardMaterial) { o.material.metalness = .1; o.material.roughness = .75; } if (/body|pants|face|hair/.test(n)) b.expandByObject(o, true); });
    b.getCenter(c); b.getSize(v); const k = m.scale.x, i = m.children[0]; i.position.x -= c.x / k; i.position.y -= b.min.y / k; i.position.z -= c.z / k; m.scale.setScalar(k * h / v.y);
  }
  // خطوط مطر خفيفة خلف زجاج المرصد
  function rain() {
    const n = 220, v = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { const x = Math.random() * 9 - 4.5, y = Math.random() * 5, z = -3.9 - Math.random() * 3.6; v.set([x, y, z, x + .02, y + .24, z], i * 6); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(v, 3));
    const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xdcebfa, transparent: true, opacity: .5, depthWrite: false })); l.frustumCulled = false; return l;
  }
  function pour(T) {
    const p = O.rain.geometry.attributes.position, a = p.array, dt = Math.min(.05, Math.max(0, T - (O.rainT ?? T))) * 8.5; O.rainT = T;
    for (let i = 1; i < a.length; i += 6) { a[i] -= dt; a[i + 3] -= dt; if (a[i] < -.2) { a[i] += 5; a[i + 3] += 5; } }
    p.needsUpdate = true;
  }
  function blob(x, z) {
    if (!O.shade) { const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d'), r = p.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, '#000a'); r.addColorStop(1, '#0000'); p.fillStyle = r; p.fillRect(0, 0, 64, 64); O.shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), O.shade); b.rotation.x = -Math.PI / 2; b.position.set(x, .025, z); return b;
  }

  // بوابات المكاتب في القرية
  O.gates = (group, addActor) => {
    for (const [k, D] of Object.entries(OFFICES)) {
      const g = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({ color: c }), S = D.skin || { frame: 0x5a2f22, panel: 0xb0402a, trim: 0xe0ad50, paper: 0xffd08a, board: '#3a1c14', ink: '#ffe2a6' }, wood = M(S.frame), red = M(S.panel), gold = M(S.trim), paper = new THREE.MeshBasicMaterial({ color: S.paper }), hex = '#' + S.trim.toString(16).padStart(6, '0');
      const add = (mat, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      for (const s of [-1, 1]) {
        add(wood, s * 1.35, 1.6, 0, .26, 3.2, .3); add(gold, s * 1.35, .12, 0, .34, .24, .38);
        add(red, s * .6, 1.32, -.12, 1.18, 2.64, .1); add(paper, s * .6, 1.75, -.05, .86, 1.3, .04);
        for (let i = -1; i < 2; i++) add(wood, s * .6 + i * .29, 1.75, -.02, .035, 1.3, .04);
        for (const y of [1.45, 2.05]) add(wood, s * .6, y, -.02, .86, .035, .04);
        add(gold, s * .1, 1.05, -.03, .05, .3, .06);
      }
      add(wood, 0, 2.82, 0, 3.3, .24, .36); const roof = add(red, 0, 3.42, .12, 3.7, .13, 1); roof.rotation.x = .16; add(wood, 0, 3.27, 0, 3.4, .14, .5);
      if (D.hut) { const [w, d, h] = D.hut, wall = M(S.wall); add(wall, 0, h / 2, -d / 2 - .2, w, h, d); add(wood, 0, .2, -d / 2 - .2, w + .3, .4, d + .3); add(wood, 0, h + .12, -d / 2 - .2, w + .9, .26, d + .9); add(red, 0, h + .42, -d / 2 - .2, w * .72, .4, d * .72); for (const s of [-1, 1]) add(wood, s * w / 2, h / 2, -.22, .28, h, .28); }
      const sign = document.createElement('canvas'); sign.width = 768; sign.height = 160; const c = sign.getContext('2d');
      c.fillStyle = S.board; c.fillRect(0, 0, 768, 160); c.strokeStyle = hex; c.lineWidth = 8; c.strokeRect(10, 10, 748, 140);
      c.fillStyle = S.ink; c.font = 'bold 76px Tajawal, Tahoma, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(D.label + '  •  ' + D.who.name, 384, 84, 710);
      const t = new THREE.CanvasTexture(sign); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .52), new THREE.MeshBasicMaterial({ map: t })); board.position.set(0, 3.02, .29); g.add(board);
      for (const mats of [[wood, red, gold, ...g.children.map(o => o.material).filter(m => m.isMeshLambertMaterial)], [paper]]) { const list = g.children.filter(o => o !== board && mats.includes(o.material)); g.remove(...list); const K = mats[0].isMeshLambertMaterial ? THREE.MeshLambertMaterial : THREE.MeshBasicMaterial, one = new THREE.Mesh(fuse(list), new K({ vertexColors: true })); one.castShadow = one.receiveShadow = K === THREE.MeshLambertMaterial; g.add(one); }
      g.position.set(D.door[0], 0, D.door[1]); g.rotation.y = D.turn || 0; group.add(g); addActor(k, D);
    }
  };

  O.enter = async k => {
    const D = OFFICES[k], room = await load(k);
    O.leaveQuiet(); O.on = k; O.room = room; room.g.visible = true; town.g.visible = false; O.bg = scene.background; scene.background = new THREE.Color(D.mood?.bg ?? 0x140c0a); scene.fog = null;
    // هذي الأضواء للشخصيات فقط، الغرفة ضوءها مخبوز
    const L = D.mood || { sky: 0xffe2bd, ground: 0x8a4a34, hemi: 2.1, key: 0xffb978, kv: 1.9 };
    hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi; key.color.set(L.key); key.intensity = L.kv; rimL.intensity = .9; bloom.strength = .2;
    api.place(D.spawn[0], D.spawn[1], D.solid); O.hero ??= blob(0, 0); scene.add(O.hero); O.hero.visible = true;
  };
  O.leaveQuiet = () => { if (!O.on) return false; O.room.g.visible = false; if (O.hero) O.hero.visible = false; scene.background = O.bg ?? null; O.on = O.near = null; document.body.classList.remove('office'); if (W.dlg) { W.dlg = null; document.getElementById('dlg').hidden = true; } return true; };
  O.leave = () => { const D = OFFICES[O.on]; if (O.leaveQuiet()) { api.townLight(); api.place(D.back[0], D.back[1], null, (D.turn || 0) + Math.PI); } };
  O.talk = () => { const k = O.on, D = OFFICES[k], q = api.quest?.(k); if (q) return openDlg(D.who.name, q.lines, null, q.onEnd); const n = O.talks[k] = (O.talks[k] ?? -1) + 1; openDlg(D.who.name, D.lines[n % D.lines.length], null, () => api.talked?.(k)); };
  O.tick = (p, T, y) => {
    const D = OFFICES[O.on], w = D.who, m = O.room.m, d = Math.hypot(p.x - w.at[0], p.z - w.at[1]);
    O.near = W.dlg ? null : p.z > D.exit[1] - 1 && Math.abs(p.x) < 1.6 ? 'exit' : d < w.reach ? 'talk' : null;
    const a = Math.max(-.6, Math.min(.6, Math.atan2(p.x - w.at[0], p.z - w.at[1]))); m.rotation.y += (a - m.rotation.y) * .06; m.scale.y = O.room.h0 * (1 + .003 * Math.sin(T * 2.4));
    O.hero.position.set(p.x, .03, p.z); O.hero.material.opacity = 1; O.hero.scale.setScalar(Math.max(.3, 1 - y * .3));
    if (D.wet) pour(T);
    if (W.dlg && d > w.reach + 1) { W.dlg = null; document.getElementById('dlg').hidden = true; }
  };
  O.text = () => O.near === 'exit' ? 'العودة للقرية' : O.near === 'talk' ? 'تكلّم مع ' + OFFICES[O.on].who.name : '';
  O.walk = p => { const D = OFFICES[O.on]; if (D.rect) { p.x = Math.max(-D.rect[0], Math.min(D.rect[0], p.x)); p.z = Math.max(-D.rect[1], Math.min(D.rect[1], p.z)); return; } const r = Math.hypot(p.x, p.z), q = D.walk - .1; if (r > q) { p.x *= q / r; p.z *= q / r; } if (p.z < D.wallZ + .3) p.z = D.wallZ + .3; if (D.shelfX && p.x < D.shelfX + .3 && Math.abs(p.z) < 3.2) p.x = D.shelfX + .3; };
  O.out = p => { const D = OFFICES[O.on]; if (D.out) return Math.abs(p.x) > D.out[0] || Math.abs(p.z) > D.out[1] || p.y > D.ceil; return Math.hypot(p.x, p.z) > (D.camWalk || D.walk) || p.z < D.wallZ || p.y > D.ceil || D.shelfX && p.x < D.shelfX && Math.abs(p.z) < 3.2; };
  return O;
}
