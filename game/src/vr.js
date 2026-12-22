// نسخة الواقع الافتراضي (WebXR): منظور أول من عيون البطل، تحكم بيدين VR
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const VRS = { on: false, first: false, renderSky: null, fwd: new THREE.Vector3(0, 0, -1), render: null, update: null };
export const VR_MODE = typeof window !== 'undefined' && (!!window.LEAF_VR || /[?&]vr\b/.test(location.search));

// كويست ٢ (وكويست ١) أضعف من كويست ٣: نخفف أكثر داخل VR
const UA = typeof navigator !== 'undefined' ? navigator.userAgent : '';
export const LOW_VR = /OculusBrowser|Quest/.test(UA) && !/Quest 3|Quest Pro/.test(UA);
const OPTS = { optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking'] };
const DZ = v => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85);

export function initVR(api) {
  const { renderer, scene, camera, G, getHero, $, startAttack, slotTech, startUlt, jump, useHeal, interact, nextDlg, W, inWorld } = api;
  const talkTown = api.talkTown || (() => false), nearName = api.nearName || (() => '');
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  // نحط الكاميرا داخل مجموعة نحركها مكان البطل (في الوضع العادي تبقى بدون تأثير)
  const dolly = new THREE.Group(); dolly.name = 'vrDolly';
  scene.add(dolly); dolly.add(camera);
  const V = { localYaw: Math.PI, inSky: false, skyYaw: 0, menuBtn: false, mi: 0, menuEl: null, menuKey: '', stickT: 0, yaw: 0, headY: 1.6, prev: { left: [], right: [] }, sprint: false, turned: false, hudKey: '', hudT: 0, pulse: null };

  // ---------- زر الدخول ----------
  const btn = document.createElement('button');
  btn.id = 'vrBtn'; btn.textContent = '🥽 ندوّر على نظارة VR…'; btn.disabled = true;
  document.body.appendChild(btn);
  // دقة النظارة حسب مستوى الجودة (لازم قبل بداية الجلسة)
  const scale = () => { try { const q = window.__q?.vrScale?.() ?? 1; renderer.xr.setFramebufferScaleFactor(LOW_VR ? Math.min(q, 0.75) : q); } catch (e) {} };
  const start = s => renderer.xr.setSession(s).catch(e => api.toast('ما قدرنا نبدأ VR: ' + e.message));
  btn.onclick = async () => {
    if (renderer.xr.isPresenting) { renderer.xr.getSession().end(); return; }
    try { scale(); start(await navigator.xr.requestSession('immersive-vr', OPTS)); } catch (e) { api.toast('ما قدرنا نبدأ VR: ' + e.message); }
  };
  if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(ok => {
    btn.disabled = !ok;
    btn.textContent = ok ? '🥽 ادخل VR' : 'افتح الرابط من متصفح نظارة VR (مثل Meta Quest)';
    // متصفح Quest يعرض زر «ادخل VR» بنفسه في شريط المتصفح
    if (ok && navigator.xr.offerSession) { scale(); navigator.xr.offerSession('immersive-vr', OPTS).then(start).catch(() => {}); }
  }).catch(() => {});
  else btn.textContent = 'متصفحك ما يدعم VR. افتح الرابط من نظارة VR';

  // ---------- يدين اللاعب: يد البطل نفسه (غوجو وغيره) ----------
  const LOOKS = {
    gojo: { skin: 0xf6dccb, sleeve: 0x15151d, cuff: 0x2b2d3d, glow: [0x4fa8ff, 0xff3355] },
    boruto: { skin: 0xf1c9a6, sleeve: 0x1c1c25, cuff: 0xc9393f, glow: [0x7fd6ff, 0x7fd6ff] },
    deku: { skin: 0xf1c9a6, sleeve: 0x2d7356, cuff: 0xf2f2f2, glow: [0x28ff9b, 0x28ff9b] },
    saqr: { skin: 0xd6a37c, sleeve: 0x2f7f78, cuff: 0x1d1d22, glow: [0x5fd4ff, 0x5fd4ff] },
    raad: { skin: 0xd6a37c, sleeve: 0x7d1f2c, cuff: 0x232a5c, glow: [0xb78cff, 0xb78cff] },
  };
  function seg(len, r, mat, r2 = r) {
    // عقلة إصبع: أسطوانة تضعف شوي لطرفها مع مفصل دائري في البداية
    const g = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, 10, 1, true), mat);
    m.rotation.x = Math.PI / 2; m.position.z = -len / 2; m.castShadow = false;
    const j = new THREE.Mesh(new THREE.SphereGeometry(r * 1.04, 10, 8), mat);
    g.add(m, j); return g;
  }
  // يد البطل: أبعاد يد حقيقية، كف مدوّر، ثلاث عقل لكل إصبع، أظافر، وإبهام طالع من جنب الكف
  // مبنية والكف لتحت والأصابع لقدّام، بعدين نلفها لوضعية مسكة يد التحكم
  function makeHand(side, look) {
    const sgn = side === 'right' ? 1 : -1;
    const skin = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.62, metalness: 0 });
    skin.emissive.setHex(look.skin).multiplyScalar(0.06);
    const nailM = new THREE.MeshStandardMaterial({ color: new THREE.Color(look.skin).lerp(new THREE.Color(0xffffff), 0.45), roughness: 0.35 });
    const cloth = new THREE.MeshStandardMaterial({ color: look.sleeve, roughness: 0.85 });
    const cuffM = new THREE.MeshStandardMaterial({ color: look.cuff, roughness: 0.6 });
    const root = new THREE.Group(), H = new THREE.Group(); root.add(H);
    // الكف: صندوق مدوّر أعرض عند المفاصل وأضيق عند المعصم
    const palmGeo = new RoundedBoxGeometry(0.08, 0.028, 0.092, 3, 0.012);
    { const p = palmGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = 1 - Math.max(0, z) * 1.6; p.setX(i, p.getX(i) * k); if (p.getY(i) < 0) p.setY(i, p.getY(i) * 1.15); } palmGeo.computeVertexNormals(); }
    const palm = new THREE.Mesh(palmGeo, skin); palm.position.z = -0.004; H.add(palm);
    // بروز عضلة الإبهام تحت الكف
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), skin); pad.scale.set(1, 0.55, 1.35); pad.position.set(-0.024 * sgn, -0.01, 0.018); H.add(pad);
    const fingers = [];
    //       x        عقلة١  عقلة٢  عقلة٣   نصف القطر  بداية z
    const spec = [[-0.0285, 0.041, 0.025, 0.021, 0.0094, -0.046], [-0.0095, 0.045, 0.028, 0.022, 0.0098, -0.049], [0.0095, 0.042, 0.026, 0.021, 0.0092, -0.047], [0.0275, 0.033, 0.02, 0.018, 0.0081, -0.041]];
    spec.forEach(([x, a, b, c, r, z0], i) => {
      const p1 = new THREE.Group(); p1.position.set(x * sgn, 0.002, z0); p1.rotation.y = (0.06 - i * 0.04) * sgn; H.add(p1);
      p1.add(seg(a, r, skin, r * 0.93));
      const p2 = new THREE.Group(); p2.position.z = -a; p1.add(p2); p2.add(seg(b, r * 0.93, skin, r * 0.86));
      const p3 = new THREE.Group(); p3.position.z = -b; p2.add(p3); p3.add(seg(c, r * 0.86, skin, r * 0.8));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 10, 8), skin); tip.position.z = -c; p3.add(tip);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(r * 0.72, 10, 6), nailM); nail.scale.set(1, 0.32, 1.15); nail.position.set(0, r * 0.62, -c * 0.62); p3.add(nail);
      fingers.push([p1, p2, p3]);
    });
    // الإبهام: ثلاث عقل، طالع من جنب الكف قريب من المعصم
    const t0 = new THREE.Group(); t0.position.set(-0.034 * sgn, -0.008, 0.026); t0.rotation.set(0.12, 0.95 * sgn, -0.55 * sgn); H.add(t0);
    t0.add(seg(0.036, 0.0128, skin, 0.0118));
    const t1 = new THREE.Group(); t1.position.z = -0.036; t0.add(t1); t1.add(seg(0.029, 0.0112, skin, 0.0104));
    const t2 = new THREE.Group(); t2.position.z = -0.029; t1.add(t2); t2.add(seg(0.024, 0.0102, skin, 0.0094));
    const tt = new THREE.Mesh(new THREE.SphereGeometry(0.0094, 10, 8), skin); tt.position.z = -0.024; t2.add(tt);
    const tn = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 10, 6), nailM); tn.scale.set(1, 0.32, 1.15); tn.position.set(0, 0.0065, -0.015); t2.add(tn);
    // المعصم والساعد والكم (أقصر من قبل عشان ما يغطي نظرك)
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.055, 14), skin); wrist.scale.set(1.25, 0.78, 1); wrist.rotation.x = Math.PI / 2; wrist.position.z = 0.066; H.add(wrist);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 8, 20), cuffM); cuff.scale.set(1.15, 0.88, 1); cuff.position.z = 0.1; H.add(cuff);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.044, 0.15, 16, 1, true), cloth); sleeve.scale.set(1.12, 0.9, 1); sleeve.rotation.x = Math.PI / 2; sleeve.position.z = 0.177; H.add(sleeve);
    // كرة الطاقة عند أطراف الأصابع
    const glowC = look.glow[side === 'right' ? 1 : 0];
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.95, depthWrite: false }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); orb.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.25, depthWrite: false }));
    orb.add(halo); orb.position.set(0, -0.035, -0.13); orb.visible = false; H.add(orb);
    // من وضعية «الكف لتحت» إلى مسكة يد التحكم (الإبهام فوق)
    H.rotation.z = -sgn * Math.PI / 2; H.rotation.x = -0.25; H.position.set(0.028 * sgn, -0.01, 0.04);
    root.userData = { fingers, thumb: [t0, t1, t2], orb, halo, sgn, mats: [skin, cloth, cuffM, nailM] };
    poseHand(root, 0.15, 0.12, 0.3, false);
    return root;
  }
  // الثني يتوزع على العقل الثلاث مثل اليد الحقيقية، وفيه ثنية خفيفة دايماً عشان ما تبان خشبية
  function poseHand(h, curl, index, thumb, peace) {
    const { fingers, thumb: [t0, t1, t2], sgn } = h.userData;
    fingers.forEach(([p1, p2, p3], i) => {
      let c = peace && i < 2 ? 0.04 : i === 0 ? index : curl;
      c = Math.max(c, 0.1 + i * 0.03);
      p1.rotation.x = -c * 1.35; p2.rotation.x = -c * 1.6; p3.rotation.x = -c * 1.15;
      p1.rotation.y = peace ? (i === 0 ? 0.14 : i === 1 ? -0.1 : 0) * sgn : (0.06 - i * 0.04) * sgn;
    });
    t0.rotation.x = 0.12 - thumb * 0.3; t0.rotation.y = (0.95 - thumb * 0.45) * sgn;
    t1.rotation.x = -thumb * 0.55; t2.rotation.x = -0.1 - thumb * 0.7;
  }

  // ---------- يدين متتبَّعة (بدون يد تحكم): نرسم اليد من مفاصلك الحقيقية ----------
  // ٢٥ مفصل: ٠ المعصم، ١-٤ الإبهام، ٥-٩ السبابة، ١٠-١٤ الوسطى، ١٥-١٩ البنصر، ٢٠-٢٤ الخنصر
  const BONES = [[1, 2], [2, 3], [3, 4], [6, 7], [7, 8], [8, 9], [11, 12], [12, 13], [13, 14], [16, 17], [17, 18], [18, 19], [21, 22], [22, 23], [23, 24]];
  const cylU = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true), sphU = new THREE.SphereGeometry(1, 12, 10);
  const palmU = new RoundedBoxGeometry(1, 1, 1, 3, 0.18);
  const tracked = { left: null, right: null };
  function trackedHand(side, look) {
    const skin = new THREE.MeshStandardMaterial({ color: look.skin, roughness: 0.62 }); skin.emissive.setHex(look.skin).multiplyScalar(0.06);
    const cloth = new THREE.MeshStandardMaterial({ color: look.sleeve, roughness: 0.85 });
    const g = new THREE.Group(); g.visible = false;
    const joints = Array.from({ length: 25 }, () => { const m = new THREE.Mesh(sphU, skin); g.add(m); return m; });
    const bones = BONES.map(() => { const m = new THREE.Mesh(cylU, skin); g.add(m); return m; });
    const palm = new THREE.Mesh(palmU, skin), sleeve = new THREE.Mesh(cylU, cloth); g.add(palm, sleeve);
    dolly.add(g);
    return { g, joints, bones, palm, sleeve, skin, cloth, look, pos: Array.from({ length: 25 }, () => new THREE.Vector3()), rad: new Float32Array(25), seen: 0 };
  }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _m4 = new THREE.Matrix4();
  function drawTracked(frame, ref) {
    const s = renderer.xr.getSession(); if (!s || !frame || !ref || !frame.getJointPose) return;
    const id = getHero()?.id || 'gojo', look = LOOKS[id] || LOOKS.gojo;
    const seen = { left: false, right: false };
    for (const src of s.inputSources) {
      const side = src.handedness; if (!src.hand || (side !== 'left' && side !== 'right')) continue;
      let T = tracked[side];
      if (T && T.look !== look) { T.g.removeFromParent(); T.skin.dispose(); T.cloth.dispose(); T = tracked[side] = null; }
      if (!T) T = tracked[side] = trackedHand(side, look);
      const js = [...src.hand.values()]; let ok = js.length >= 25;
      for (let i = 0; ok && i < 25; i++) { const jp = frame.getJointPose(js[i], ref); if (!jp) { ok = false; break; } const p = jp.transform.position; T.pos[i].set(p.x, p.y, p.z); T.rad[i] = jp.radius || 0.008; }
      if (!ok) continue;
      seen[side] = true;
      T.joints.forEach((m, i) => { m.position.copy(T.pos[i]); m.scale.setScalar(T.rad[i] * (i === 0 ? 1.6 : 1.05)); m.visible = i !== 5 && i !== 10 && i !== 15 && i !== 20; });
      BONES.forEach(([a, b], k) => {
        const m = T.bones[k]; _a.copy(T.pos[b]).sub(T.pos[a]); const len = _a.length();
        m.position.copy(T.pos[a]).addScaledVector(_a, 0.5); m.quaternion.setFromUnitVectors(_u, _a.normalize());
        const r = (T.rad[a] + T.rad[b]) * 0.5; m.scale.set(r, len, r);
      });
      // الكف: من المعصم لمفاصل الأصابع، عرضه من السبابة للخنصر
      const W = T.pos[0], mid = T.pos[11];
      _a.copy(mid).sub(W); const L = _a.length(); _a.normalize();               // قدّام
      _b.copy(T.pos[21]).sub(T.pos[6]); const Wd = _b.length(); _b.normalize(); // يمين اليد
      _c.crossVectors(_b, _a).normalize(); _b.crossVectors(_a, _c);             // فوق
      _m4.makeBasis(_b, _c, _a); T.palm.quaternion.setFromRotationMatrix(_m4);
      T.palm.position.copy(W).addScaledVector(_a, L * 0.5);
      T.palm.scale.set(Wd + 0.022, 0.03, L * 1.02);
      // الكم ورا المعصم
      T.sleeve.quaternion.setFromUnitVectors(_u, _a);
      T.sleeve.position.copy(W).addScaledVector(_a, -0.1); T.sleeve.scale.set(0.04, 0.16, 0.04);
      T.g.visible = true;
    }
    for (const side of ['left', 'right']) {
      if (tracked[side] && !seen[side]) tracked[side].g.visible = false;
      // يد التحكم المرسومة تختفي لما يدك الحقيقية متتبَّعة
      for (const g of ctrls) if (g.userData.side === side && g.userData.hand) g.userData.hand.visible = !seen[side];
    }
    VRS.tracked = seen.left || seen.right;
  }

  const ctrls = [0, 1].map(i => {
    const g = renderer.xr.getControllerGrip(i);
    g.addEventListener('connected', e => { g.userData.side = e.data.handedness; g.userData.heroId = null; });
    g.addEventListener('disconnected', () => { g.userData.side = null; });
    dolly.add(g); return g;
  });
  function syncHands() {
    const id = getHero()?.id || 'gojo';
    for (const g of ctrls) {
      const side = g.userData.side; if (side !== 'left' && side !== 'right') continue;
      if (g.userData.heroId === id && g.userData.hand) continue;
      if (g.userData.hand) { g.remove(g.userData.hand); g.userData.hand.traverse(o => { o.geometry?.dispose(); }); g.userData.hand.userData.mats.forEach(m => m.dispose()); }
      g.userData.hand = makeHand(side, LOOKS[id] || LOOKS.gojo); g.userData.heroId = id; g.add(g.userData.hand);
    }
  }
  // مكان اليدين في العالم (بعد كل رسم) عشان التقنيات تطلع من يدك
  const handW = { left: new THREE.Vector3(), right: new THREE.Vector3() }, handOk = { left: false, right: false };
  const BASE_GWP = THREE.Object3D.prototype.getWorldPosition;
  function patchBone(b, side) {
    if (!b || b.__vrSide) return; b.__vrSide = side;
    b.getWorldPosition = function (t) { return VRS.on && VRS.first && handOk[side] ? t.copy(handW[side]) : BASE_GWP.call(this, t); };
  }
  function patchHero() {
    const h = getHero(); if (!h) return;
    patchBone(h.bones?.RightHand, 'right'); patchBone(h.bones?.LeftHand, 'left');
    const r = h.retarget?.bones; if (r) { patchBone(r.handR_141, 'right'); patchBone(r.handL_116, 'left'); }
  }
  const _tip = new THREE.Vector3();
  function readHands() {
    handOk.left = handOk.right = false;
    for (const g of ctrls) {
      const side = g.userData.side, hand = g.userData.hand; if (!hand || !g.visible || (side !== 'left' && side !== 'right')) continue;
      hand.userData.orb.getWorldPosition(_tip); handW[side].copy(_tip).addScaledVector(VRS.fwd, 0.28); handOk[side] = true;
    }
  }
  function animHands(L, R) {
    const val = (src, i) => (src?.gamepad?.buttons[i]?.value || 0), touch = (src, i) => !!src?.gamepad?.buttons[i]?.touched;
    const h = getHero(), gojo = h?.id === 'gojo', atk = G.atk, lim = atk?.limit;
    const fistR = !!atk && (!gojo || lim===5), peace = gojo && lim === 4;
    const tech = !!(L && val(L, 1) > 0.5), t = performance.now() / 1000;
    for (const g of ctrls) {
      const hand = g.userData.hand; if (!hand) continue;
      const side = g.userData.side, src = side === 'left' ? L : R;
      let curl = Math.max(val(src, 1), fistR ? 1 : 0), index = Math.max(val(src, 0), fistR ? 1 : 0);
      const thumb = touch(src, 3) || touch(src, 4) || touch(src, 5) || curl > 0.6 ? 0.85 : 0.25;
      // غوجو: اليمين تفتح السبابة والوسطى (توسّع المجال)، واليد تنفتح مع الأزرق/الأحمر
      const open = gojo && lim != null && lim < 4 && ((lim === 0 && side === 'left') || (lim === 1 && side === 'right') || lim === 2);
      if (open) curl = index = 0.1;
      poseHand(hand, curl, index, thumb, peace && side === 'right');
      // كرة الطاقة: تظهر وقت التقنيات، ومع غوجو الأزرق يسار والأحمر يمين
      const { orb, halo } = hand.userData;
      const show = tech || open || (lim === 4 && side === 'right') || (lim === 2);
      orb.visible = show;
      if (show) { const k = 1 + Math.sin(t * 14 + (side === 'left' ? 0 : 2)) * 0.12; orb.scale.setScalar((open ? 1.3 : 0.8) * k); halo.material.opacity = 0.18 + 0.1 * Math.sin(t * 9); }
    }
  }

  // ---------- لوحة معلومات صغيرة تتبع النظر ----------
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 320;
  const cx = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const hud = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.28), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }));
  hud.position.set(0, -0.42, -1.25); hud.rotation.x = -0.32; hud.renderOrder = 999; hud.visible = false; camera.add(hud);
  const txt = id => { const el = $(id); return el && !el.hidden && el.offsetParent !== null ? el.textContent.trim() : ''; };
  function drawHud() {
    const dlg = W.dlg ? ($('dlgN')?.textContent || '') + ': ' + ($('dlgT')?.textContent || '') : '';
    const toastEl = $('toast'), toast = toastEl && toastEl.classList.contains('show') ? toastEl.textContent : '';
    const nn = nearName();
    const info = dlg || toast || ($('banner')?.hidden === false ? $('banT').textContent + ' • ' + $('banS').textContent : '') || (nn ? 'اضغط X  •  ' + nn : '') || txt('prompt') || (/ ث$/.test($('sideL')?.textContent || '') ? $('sideL').textContent : '');
    const hp = Math.max(0, Math.min(1, (G.hp || 0) / (G.max || 100)));
    const key = info + '|' + hp.toFixed(2);
    if (key === V.hudKey) return; V.hudKey = key;
    cx.clearRect(0, 0, 1024, 320);
    // بدون كلام: بس شريط الصحة عشان ما يغطي يدينك
    cx.fillStyle = 'rgba(8,10,28,.72)'; cx.beginPath(); cx.roundRect(4, 4, 1016, info ? 312 : 78, 28); cx.fill();
    cx.fillStyle = '#3b1420'; cx.fillRect(40, 30, 944, 26); cx.fillStyle = hp > 0.3 ? '#4fe3a0' : '#ff4f6a'; cx.fillRect(40 + 944 * (1 - hp), 30, 944 * hp, 26);
    cx.direction = 'rtl'; cx.textAlign = 'right'; cx.fillStyle = '#fff'; cx.font = 'bold 40px Tajawal, Tahoma, sans-serif';
    const words = info.split(/\s+/); let line = '', y = 120; const lines = [];
    for (const w of words) { const t = line ? line + ' ' + w : w; if (cx.measureText(t).width > 940 && line) { lines.push(line); line = w; } else line = t; }
    if (line) lines.push(line);
    for (const l of lines.slice(0, 4)) { cx.fillText(l, 984, y); y += 52; }
    tex.needsUpdate = true;
  }

  // ---------- قوائم اللعبة (الرحلات، الحوار، النتائج) داخل النظارة ----------
  const MENUS = ['journal', 'doors', 'dres', 'res', 'cmb'];
  const mcv = document.createElement('canvas'); mcv.width = 1024; mcv.height = 1024;
  const mcx = mcv.getContext('2d'); const mtex = new THREE.CanvasTexture(mcv); mtex.colorSpace = THREE.SRGBColorSpace;
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: mtex, transparent: true, depthTest: false, depthWrite: false }));
  menu.position.set(0, 0.02, -1.15); menu.renderOrder = 1000; menu.visible = false; camera.add(menu);
  const shown = el => el && !el.hidden && el.offsetParent !== null;
  function openMenu() {
    for (const id of MENUS) { const el = $(id); if (el && !el.hidden) return el; }
    return null;
  }
  function menuInfo(el) {
    const t = id => ($(id)?.textContent || '').trim();
    const id = el.id;
    const title = id === 'journal' ? t('titleL') : id === 'dres' ? t('dresT') : id === 'res' ? 'انتهى التحدي • ' + t('resScore') : (el.querySelector('h2,h3')?.textContent || '').trim();
    const desc = id === 'journal' ? t('textL') : id === 'dres' ? t('dresS') : id === 'doors' ? 'اختر منطقة ثم امشِ داخل البوابة المضيئة' : '';
    const btns = [...el.querySelectorAll('button')].filter(shown);
    return { title, desc, btns };
  }
  function wrap(ctx, text, maxW) {
    const out = []; let line = '';
    for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    if (line) out.push(line); return out;
  }
  function drawMenu(info) {
    const key = info.title + '|' + info.desc + '|' + V.mi + '|' + info.btns.map(b => b.textContent).join('/');
    if (key === V.menuKey) return; V.menuKey = key;
    const c = mcx; c.clearRect(0, 0, 1024, 1024);
    c.fillStyle = 'rgba(10,12,32,.9)'; c.beginPath(); c.roundRect(8, 8, 1008, 1008, 36); c.fill();
    c.strokeStyle = '#4fc8ff'; c.lineWidth = 4; c.stroke();
    c.direction = 'rtl'; c.textAlign = 'right';
    c.fillStyle = '#ffd36b'; c.font = 'bold 54px Tajawal, Tahoma, sans-serif';
    c.fillText(info.title.slice(0, 40), 970, 86);
    c.fillStyle = '#cdd6ff'; c.font = '34px Tajawal, Tahoma, sans-serif';
    let y = 140; for (const l of wrap(c, info.desc, 920).slice(0, 2)) { c.fillText(l, 970, y); y += 42; }
    // نعرض ٨ أزرار حول الزر المختار
    const n = info.btns.length, per = 8, first = Math.max(0, Math.min(n - per, V.mi - 3));
    y = Math.max(y + 10, 200);
    for (let i = first; i < Math.min(n, first + per); i++) {
      const b = info.btns[i], sel = i === V.mi;
      const main = (b.firstChild?.nodeType === 3 ? b.firstChild.textContent : b.textContent).trim();
      const small = b.querySelector('small')?.textContent?.trim() || '';
      c.fillStyle = sel ? '#1e6fa8' : 'rgba(255,255,255,.08)'; c.beginPath(); c.roundRect(50, y, 924, 84, 18); c.fill();
      if (sel) { c.strokeStyle = '#9fe8ff'; c.lineWidth = 4; c.stroke(); }
      c.fillStyle = '#fff'; c.font = 'bold 40px Tajawal, Tahoma, sans-serif'; c.fillText((sel ? '◀ ' : '') + main.slice(0, 30), 950, y + 54);
      if (small) { c.textAlign = 'left'; c.fillStyle = '#a9b6dd'; c.font = '28px Tajawal, Tahoma, sans-serif'; c.fillText(small.slice(0, 28), 74, y + 52); c.textAlign = 'right'; }
      y += 96;
    }
    if (first > 0) { c.fillStyle = '#9fe8ff'; c.fillText('▲', 520, 196); }
    if (first + per < n) { c.fillStyle = '#9fe8ff'; c.fillText('▼', 520, y + 30); }
    c.fillStyle = '#9fe8ff'; c.font = '30px Tajawal, Tahoma, sans-serif'; c.textAlign = 'center';
    c.fillText('العصا فوق/تحت للاختيار  •  الزناد أو A للتأكيد  •  B للرجوع', 512, 990);
    mtex.needsUpdate = true;
  }
  function closeMenu(el) {
    const back = el.id === 'journal' ? $('closeL') : el.id === 'doors' ? $('gClose') : el.id === 'cmb' ? $('cmbX') : el.id === 'res' ? $('resClose') : el.id === 'dres' ? $('dTrain') : null;
    if (back) back.click(); else el.hidden = true;
  }
  // يرجع true إذا القائمة مفتوحة (ونوقف أزرار القتال)
  function menuInput(rd, ld, L, R) {
    const el = openMenu();
    if (!el) { V.menuEl = null; menu.visible = false; return false; }
    const info = menuInfo(el);
    if (el !== V.menuEl) { V.menuEl = el; V.mi = 0; V.menuKey = ''; V.stickT = 0; }
    const n = info.btns.length;
    if (n) {
      V.mi = Math.min(V.mi, n - 1);
      const sy = (R ? R.gamepad.axes[3] || 0 : 0) || (L ? L.gamepad.axes[3] || 0 : 0);
      const now = performance.now();
      if (Math.abs(sy) > 0.6) { if (now - V.stickT > 260) { V.mi = (V.mi + (sy > 0 ? 1 : -1) + n) % n; V.stickT = now; buzz(R || L, 0.2, 15); } }
      else V.stickT = 0;
    }
    G.joy.x = G.joy.y = 0;
    if (rd(0) || rd(4) || ld(0) || ld(4)) { const b = info.btns[V.mi]; if (b) { V.menuEl = null; buzz(R || L, 0.5, 40); b.click(); } }
    else if (rd(5) || ld(5) || V.menuBtn) closeMenu(el);
    drawMenu(info); menu.visible = true;
    return true;
  }

  // ---------- أزرار اليدين ----------
  function buzz(src, k = 0.5, ms = 40) { try { src.gamepad?.hapticActuators?.[0]?.pulse(k, ms); } catch (e) {} }
  function headYaw() { return Math.atan2(VRS.fwd.x, VRS.fwd.z); }
  VRS.update = () => {
    if (!renderer.xr.isPresenting) return;
    const s = renderer.xr.getSession(); if (!s) return;
    let L = null, R = null;
    for (const src of s.inputSources) { if (!src.gamepad) continue; if (src.hand && window.__storm?.vrHands) continue; /* اليدين بدون يد تحكم: لقبضة العاصفة */ if (src.handedness === 'left') L = src; else if (src.handedness === 'right') R = src; }
    const pressed = src => (src ? src.gamepad.buttons.map(b => !!(b && (b.pressed || b.value > 0.5))) : []);
    const ln = pressed(L), rn = pressed(R);
    const ld = i => ln[i] && !V.prev.left[i], rd = i => rn[i] && !V.prev.right[i];
    const ax = (src, i) => (src ? DZ(src.gamepad.axes[i] || 0) : 0);
    // الحركة: العصا اليسار باتجاه النظر
    G.joy.x = ax(L, 2); G.joy.y = ax(L, 3);
    if (ld(3)) V.sprint = !V.sprint; if (!G.joy.x && !G.joy.y) V.sprint = false;
    G.sprintHeld = V.sprint;
    // الصد: زناد اليسار مطوّل
    G.blockHeld = !!ln[0];
    // اللف: العصا اليمين يمين ويسار (٣٠ درجة)
    const rx = ax(R, 2);
    if (Math.abs(rx) > 0.7 && !V.turned) { V.yaw -= Math.sign(rx) * Math.PI / 6; V.turned = true; }
    else if (Math.abs(rx) < 0.3) V.turned = false;
    // البطل يواجه وين ما تشوف
    if (G.on && !G.atk && !G.lock) G.heading = headYaw();
    const mod = !!ln[1]; // قبضة اليسار = تبديل للتقنيات
    syncHands(); patchHero(); animHands(L, R);
    // زر ☰ في اليد اليسار (الخطوط الثلاث) = قائمة الرحلات
    let menuBtn = false; for (let i = 6; i < ln.length; i++) if (ld(i)) menuBtn = true;
    V.menuBtn = menuBtn;
    if (menuBtn && !openMenu() && G.on) { api.travel?.(); buzz(L, 0.4, 30); V.prev.left = ln; V.prev.right = rn; return; }
    if (menuInput(rd, ld, L, R)) { V.prev.left = ln; V.prev.right = rn; if (performance.now() - V.hudT > 150) { V.hudT = performance.now(); drawHud(); } return; }
    if (W.dlg) { if (rd(0) || rd(4) || ld(4)) nextDlg(); }
    else if (G.on) {
      if (mod) {
        if (rd(0)) { slotTech(0); buzz(R); } if (rd(1)) { slotTech(1); buzz(R); }
        if (rd(4)) { slotTech(2); buzz(R); } if (rd(5)) { slotTech(3); buzz(R); }
      } else {
        if (rd(0)) { startAttack('punch'); buzz(R, 0.4); }
        if (rd(1)) { startAttack('kick'); buzz(R, 0.6); }
        if (rd(4)) { startAttack('flip'); buzz(R, 0.5); }
        if (rd(5)) { startAttack('blast'); buzz(R, 0.5); }
      }
      if (rd(3)) { startUlt(); buzz(R, 1, 120); buzz(L, 1, 120); }
      // X: تكلّم مع اللي جنبك (أو نطّة إذا ما في أحد)
      if (ld(4)) { if (mod) api.heroPanel?.(); else if (!(inWorld() ? interact() : talkTown())) jump(); }
      // Y: قائمة الرحلات والانتقال • قبضة اليسار + Y: علاج
      if (ld(5)) { if (mod) useHeal(); else api.travel?.(); }
    }
    V.prev.left = ln; V.prev.right = rn;
    if (performance.now() - V.hudT > 150) { V.hudT = performance.now(); drawHud(); }
  };

  // ---------- الرسم داخل النظارة ----------
  const up = new THREE.Vector3(0, 1, 0), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Vector3();
  VRS.render = () => {
    const hero = getHero();
    const saveP = camera.position.clone(), saveQ = camera.quaternion.clone();
    const first = !!(G.on && hero) && !window.__watchOn; VRS.first = first; // وقت المشاهدة: نشوف من الكاميرا السينمائية
    if (first) {
      const ht = hero.root.scale.x || 1.8, eye = ht * 0.93;
      const r = hero.root.position;
      dolly.position.set(r.x, r.y + eye - V.headY, r.z);
      dolly.quaternion.setFromAxisAngle(up, V.yaw);
    } else {
      // شاشة التخصيص: نشوف البطل من مكان الكاميرا العادية
      camera.getWorldDirection(_d);
      dolly.position.set(camera.position.x, camera.position.y - V.headY, camera.position.z);
      dolly.quaternion.setFromAxisAngle(up, Math.atan2(-_d.x, -_d.z));
    }
    camera.position.set(0, 0, 0); camera.quaternion.identity();
    try { drawTracked(renderer.xr.getFrame(), renderer.xr.getReferenceSpace()); } catch (e) {}
    const vis = hero ? hero.root.visible : false;
    if (first) hero.root.visible = false;
    hud.visible = true;
    renderer.render(scene, camera);
    (VRS.rig ||= new THREE.Matrix4()).copy(dolly.matrixWorld); // مكان الرأس في العالم (لقبضة العاصفة)
    readHands();
    hud.visible = false;
    if (hero) hero.root.visible = vis;
    // نحفظ اتجاه النظر وارتفاع الرأس للإطار الجاي
    // بعد الرسم: three.js يحط وضعية الرأس في الكاميرا (نسبة للمجموعة)
    V.inSky = false;
    _d.set(0, 0, -1).applyQuaternion(camera.quaternion); V.localYaw = Math.atan2(_d.x, _d.z);
    _q.copy(dolly.quaternion).multiply(camera.quaternion);
    VRS.fwd.set(0, 0, -1).applyQuaternion(_q); VRS.fwd.y = 0; if (VRS.fwd.lengthSq() < 1e-6) VRS.fwd.set(0, 0, -1); VRS.fwd.normalize();
    const localY = camera.position.y; if (localY > 0.3 && localY < 2.6) V.headY += (localY - V.headY) * 0.1;
    dolly.position.set(0, 0, 0); dolly.quaternion.identity();
    camera.position.copy(saveP); camera.quaternion.copy(saveQ);
  };

  // ---------- مشهد الكوكب (نهائية بوروتو) داخل النظارة ----------
  // نكبّر المشهد عشان الكوكب يبين ضخم قدامك، وتشوف موجة الضربة تمشي عليه
  const SKY_K = 7;
  VRS.renderSky = (sky, cp) => {
    if (!V.inSky) { V.inSky = true; V.skyYaw = Math.PI - V.localYaw; }
    sky.scale.setScalar(SKY_K);
    const pts = []; sky.traverse(o => { if (o.isPoints) { pts.push([o, o.material.size]); o.material.size *= SKY_K * 0.6; } });
    dolly.position.set(0, -V.headY, (cp.z * 0.55 + 0.25) * SKY_K);
    dolly.quaternion.setFromAxisAngle(up, V.skyYaw);
    const saveP = camera.position.clone(), saveQ = camera.quaternion.clone();
    camera.position.set(0, 0, 0); camera.quaternion.identity();
    dolly.updateMatrixWorld(true);
    renderer.render(sky, camera);
    sky.scale.setScalar(1); for (const [o, sz] of pts) o.material.size = sz;
    dolly.position.set(0, 0, 0); dolly.quaternion.identity();
    camera.position.copy(saveP); camera.quaternion.copy(saveQ);
  };

  // ---------- وضع كويست ٢: بدون ظلال وعشب أقل ----------
  const perf = { on: false, light: null, grass: [] };
  const shadows = () => { if (api.shadowLight) api.shadowLight.castShadow = !LOW_VR && window.__q?.mode === 'high'; };
  shadows(); $('qBtn')?.addEventListener('click', () => setTimeout(shadows));
  function perfOn() {
    perf.on = true;
    // خريطة الظل ترسم المشهد مرة زيادة: ما تشتغل في النظارة إلا لو اخترت الجودة «عالي» بنفسك
    shadows();
    if (!LOW_VR && (window.__q?.level ?? 0) < 2) return;
    scene.traverse(o => {
      if (!o.isInstancedMesh || o.count < 3000 || o.userData.solid) return;
      if (!o.userData.vrShuffled) { // نخلط الترتيب مرة وحدة عشان نخفف بالتساوي في كل مكان
        o.userData.vrShuffled = true;
        const m = o.instanceMatrix.array, c = o.instanceColor?.array, n = o.count;
        for (let i = n - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          for (let k = 0; k < 16; k++) { const t = m[i * 16 + k]; m[i * 16 + k] = m[j * 16 + k]; m[j * 16 + k] = t; }
          if (c) for (let k = 0; k < 3; k++) { const t = c[i * 3 + k]; c[i * 3 + k] = c[j * 3 + k]; c[j * 3 + k] = t; }
        }
        o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true;
      }
      perf.grass.push([o, o.count]); o.count = Math.ceil(o.count * 0.4);
    });
  }
  function perfOff() {
    if (!perf.on) return; perf.on = false;
    for (const [o, n] of perf.grass) o.count = n; perf.grass.length = 0;
  }

  renderer.xr.addEventListener('sessionstart', () => {
    window.__vrSession = renderer.xr.getSession();
    VRS.on = true; V.yaw = G.heading + Math.PI; V.prev = { left: [], right: [] }; V.hudKey = '';
    VRS.fwd.set(Math.sin(G.heading), 0, Math.cos(G.heading));
    try { renderer.xr.setFoveation(1); } catch (e) {}
    perfOn();
    // ٧٢ إطار ثابتة أريح من ٩٠ متقطعة
    try { const s = renderer.xr.getSession(); if (s.supportedFrameRates?.includes(72)) s.updateTargetFrameRate(72).catch(() => {}); } catch (e) {}
    btn.textContent = 'اطلع من VR'; document.body.classList.add('invr');
  });
  renderer.xr.addEventListener('sessionend', () => {
    perfOff();
    VRS.on = false; VRS.first = false; G.joy.x = G.joy.y = 0; G.blockHeld = false; G.sprintHeld = false;
    btn.textContent = '🥽 ادخل VR'; document.body.classList.remove('invr');
  });
  return { dolly, V, hud, ctrls, G, getHero };
}
