// مكاتب الشخصيات: غرفة واحدة تنحمّل عند الدخول، والقرية تختفي وأنت داخلها.
// الـGLB من blender/office_*.py: خامات على UV0، والضوء المخبوز على UV1 في خانة occlusion.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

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
  }
};

export function initOffices(api) {
  const { scene, town, figure, loadL, labelL, openDlg, W, hemi, key, rimL, bloom, VR } = api;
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
        if (!swap.has(o.material)) swap.set(o.material, dress(o.material));
        o.material = swap.get(o.material);
      });
      g.add(gltf.scene);
      const m = figure(D.who.model, who, D.who.h); m.position.set(D.who.at[0], 0, D.who.at[1]); g.add(m); m.add(new THREE.Group());
      const tag = labelL(D.who.name); tag.position.set(D.who.at[0], D.who.h + .42, D.who.at[1]); tag.scale.multiplyScalar(.62); g.add(tag);
      const out = labelL('العودة للقرية'); out.position.set(D.exit[0], 2.9, D.exit[1] + .3); out.scale.multiplyScalar(.7); g.add(out);
      g.add(blob(D.who.at[0], D.who.at[1])); g.visible = false; scene.add(g);
      return { g, m, h0: m.scale.y };
    })().catch(e => { delete cache[k]; throw e; });
  }
  // الضوء كله مخبوز: على النظارة خامة بدون إضاءة، وعلى الكمبيوتر نضيف لمعة الخشب والمعدن فقط.
  function dress(m) {
    const glow = m.emissiveIntensity > 0 && (m.emissive.r + m.emissive.g + m.emissive.b) > 0;
    if (glow) { const map = m.emissiveMap, c = m.emissive.clone(); if (!map) c.multiplyScalar(/lantern/.test(m.name) ? 1.7 : 1.08); return new THREE.MeshBasicMaterial({ name: m.name, map, color: c, side: map ? THREE.DoubleSide : m.side }); }
    const lm = m.aoMap; if (lm) { lm.colorSpace = THREE.SRGBColorSpace; lm.needsUpdate = true; }
    if (VR) return new THREE.MeshBasicMaterial({ name: m.name, map: m.map, color: m.metalness > .5 ? m.color.clone().multiplyScalar(1.2) : m.color, side: m.side, lightMap: lm, lightMapIntensity: 4 * Math.PI });
    m.aoMap = null; m.lightMap = lm; m.lightMapIntensity = 4 * Math.PI; m.metalness *= .35; m.envMapIntensity = 0;
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader
      .replace('#include <lights_fragment_maps>', 'irradiance = vec3(0.);\n#include <lights_fragment_maps>')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular *= min(vec3(1.), reflectedLight.indirectDiffuse * 2.);'); };
    m.customProgramCacheKey = () => 'bakedOffice';
    return m;
  }
  function blob(x, z) {
    if (!O.shade) { const c = document.createElement('canvas'); c.width = c.height = 64; const p = c.getContext('2d'), r = p.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, '#000a'); r.addColorStop(1, '#0000'); p.fillStyle = r; p.fillRect(0, 0, 64, 64); O.shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }); }
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), O.shade); b.rotation.x = -Math.PI / 2; b.position.set(x, .025, z); return b;
  }

  // بوابات المكاتب في القرية
  O.gates = (group, addActor) => {
    for (const [k, D] of Object.entries(OFFICES)) {
      const g = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({ color: c }), wood = M(0x5a2f22), red = M(0xb0402a), gold = M(0xe0ad50), paper = new THREE.MeshBasicMaterial({ color: 0xffd08a });
      const add = (mat, x, y, z, w, h, d) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      for (const s of [-1, 1]) {
        add(wood, s * 1.35, 1.6, 0, .26, 3.2, .3); add(gold, s * 1.35, .12, 0, .34, .24, .38);
        add(red, s * .6, 1.32, -.12, 1.18, 2.64, .1); add(paper, s * .6, 1.75, -.05, .86, 1.3, .04);
        for (let i = -1; i < 2; i++) add(wood, s * .6 + i * .29, 1.75, -.02, .035, 1.3, .04);
        for (const y of [1.45, 2.05]) add(wood, s * .6, y, -.02, .86, .035, .04);
        add(gold, s * .1, 1.05, -.03, .05, .3, .06);
      }
      add(wood, 0, 2.82, 0, 3.3, .24, .36); const roof = add(red, 0, 3.42, .12, 3.7, .13, 1); roof.rotation.x = .16; add(wood, 0, 3.27, 0, 3.4, .14, .5);
      const sign = document.createElement('canvas'); sign.width = 768; sign.height = 160; const c = sign.getContext('2d');
      c.fillStyle = '#3a1c14'; c.fillRect(0, 0, 768, 160); c.strokeStyle = '#e0ad50'; c.lineWidth = 8; c.strokeRect(10, 10, 748, 140);
      c.fillStyle = '#ffe2a6'; c.font = 'bold 76px Tajawal, Tahoma, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.fillText(D.label + '  •  ' + D.who.name, 384, 84, 710);
      const t = new THREE.CanvasTexture(sign); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(2.5, .52), new THREE.MeshBasicMaterial({ map: t })); board.position.set(0, 3.02, .29); g.add(board);
      g.position.set(D.door[0], 0, D.door[1]); g.rotation.y = D.turn || 0; group.add(g); addActor(k, D);
    }
  };

  O.enter = async k => {
    const D = OFFICES[k], room = await load(k);
    O.leaveQuiet(); O.on = k; O.room = room; room.g.visible = true; town.g.visible = false; O.bg = scene.background; scene.background = new THREE.Color(0x140c0a); scene.fog = null;
    // هذي الأضواء للشخصيات فقط، الغرفة ضوءها مخبوز
    hemi.color.set(0xffe2bd); hemi.groundColor.set(0x8a4a34); hemi.intensity = 2.1; key.color.set(0xffb978); key.intensity = 1.9; rimL.intensity = .9; bloom.strength = .2;
    api.place(D.spawn[0], D.spawn[1], D.solid); O.hero ??= blob(0, 0); scene.add(O.hero); O.hero.visible = true;
  };
  O.leaveQuiet = () => { if (!O.on) return false; O.room.g.visible = false; if (O.hero) O.hero.visible = false; scene.background = O.bg ?? null; O.on = O.near = null; document.body.classList.remove('office'); if (W.dlg) { W.dlg = null; document.getElementById('dlg').hidden = true; } return true; };
  O.leave = () => { const D = OFFICES[O.on]; if (O.leaveQuiet()) { api.townLight(); api.place(D.back[0], D.back[1], null); } };
  O.talk = () => { const k = O.on, D = OFFICES[k], n = O.talks[k] = (O.talks[k] ?? -1) + 1; openDlg(D.who.name, D.lines[n % D.lines.length], null, () => api.talked?.(k)); };
  O.tick = (p, T, y) => {
    const D = OFFICES[O.on], w = D.who, m = O.room.m, d = Math.hypot(p.x - w.at[0], p.z - w.at[1]);
    O.near = W.dlg ? null : p.z > D.exit[1] - 1 && Math.abs(p.x) < 1.6 ? 'exit' : d < w.reach ? 'talk' : null;
    const a = Math.max(-.6, Math.min(.6, Math.atan2(p.x - w.at[0], p.z - w.at[1]))); m.rotation.y += (a - m.rotation.y) * .06; m.scale.y = O.room.h0 * (1 + .003 * Math.sin(T * 2.4));
    O.hero.position.set(p.x, .03, p.z); O.hero.material.opacity = 1; O.hero.scale.setScalar(Math.max(.3, 1 - y * .3));
    if (W.dlg && d > w.reach + 1) { W.dlg = null; document.getElementById('dlg').hidden = true; }
  };
  O.text = () => O.near === 'exit' ? 'العودة للقرية' : O.near === 'talk' ? 'تكلّم مع ' + OFFICES[O.on].who.name : '';
  O.walk = p => { const D = OFFICES[O.on], r = Math.hypot(p.x, p.z), q = D.walk - .1; if (r > q) { p.x *= q / r; p.z *= q / r; } if (p.z < D.wallZ + .3) p.z = D.wallZ + .3; if (p.x < D.shelfX + .3 && Math.abs(p.z) < 3.2) p.x = D.shelfX + .3; };
  O.out = p => { const D = OFFICES[O.on]; return Math.hypot(p.x, p.z) > D.walk || p.z < D.wallZ || p.y > D.ceil || p.x < D.shelfX && Math.abs(p.z) < 3.2; };
  return O;
}
