// نسخة الواقع الافتراضي (WebXR): منظور أول من عيون البطل، تحكم بيدين VR
import * as THREE from 'three';

export const VRS = { on: false, fwd: new THREE.Vector3(0, 0, -1), render: null, update: null };
export const VR_MODE = typeof window !== 'undefined' && (!!window.LEAF_VR || /[?&]vr\b/.test(location.search));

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
  const V = { mi: 0, menuEl: null, menuKey: '', stickT: 0, yaw: 0, headY: 1.6, prev: { left: [], right: [] }, sprint: false, turned: false, hudKey: '', hudT: 0, pulse: null };

  // ---------- زر الدخول ----------
  const btn = document.createElement('button');
  btn.id = 'vrBtn'; btn.textContent = '🥽 ندوّر على نظارة VR…'; btn.disabled = true;
  document.body.appendChild(btn);
  // دقة النظارة حسب مستوى الجودة (لازم قبل بداية الجلسة)
  const scale = () => { try { renderer.xr.setFramebufferScaleFactor(window.__q?.vrScale?.() ?? 1); } catch (e) {} };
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

  // ---------- يدين اللاعب ----------
  const handMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.85 });
  const ctrls = [0, 1].map(i => {
    const g = renderer.xr.getControllerGrip(i);
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), handMat); g.add(m);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0x4fc8ff, transparent: true, opacity: 0.25, depthWrite: false })); g.add(glow);
    dolly.add(g); return g;
  });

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
    const info = dlg || toast || txt('banner') || (nn ? 'اضغط X  •  ' + nn : '') || txt('prompt');
    const hp = Math.max(0, Math.min(1, (G.hp || 0) / (G.max || 100)));
    const key = info + '|' + hp.toFixed(2);
    if (key === V.hudKey) return; V.hudKey = key;
    cx.clearRect(0, 0, 1024, 320);
    cx.fillStyle = 'rgba(8,10,28,.72)'; cx.beginPath(); cx.roundRect(4, 4, 1016, 312, 28); cx.fill();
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
    else if (rd(5) || ld(5)) closeMenu(el);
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
    for (const src of s.inputSources) { if (!src.gamepad) continue; if (src.handedness === 'left') L = src; else if (src.handedness === 'right') R = src; }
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
    if (G.on && !G.atk) G.heading = headYaw();
    const mod = !!ln[1]; // قبضة اليسار = تبديل للتقنيات
    if (menuInput(rd, ld, L, R)) { V.prev.left = ln; V.prev.right = rn; if (performance.now() - V.hudT > 150) { V.hudT = performance.now(); drawHud(); } return; }
    if (inWorld() && W.dlg) { if (rd(0) || rd(4) || ld(4)) nextDlg(); }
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
    const first = G.on && hero;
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
    const vis = hero ? hero.root.visible : false;
    if (first) hero.root.visible = false;
    hud.visible = true;
    renderer.render(scene, camera);
    hud.visible = false;
    if (hero) hero.root.visible = vis;
    // نحفظ اتجاه النظر وارتفاع الرأس للإطار الجاي
    // بعد الرسم: three.js يحط وضعية الرأس في الكاميرا (نسبة للمجموعة)
    _q.copy(dolly.quaternion).multiply(camera.quaternion);
    VRS.fwd.set(0, 0, -1).applyQuaternion(_q); VRS.fwd.y = 0; if (VRS.fwd.lengthSq() < 1e-6) VRS.fwd.set(0, 0, -1); VRS.fwd.normalize();
    const localY = camera.position.y; if (localY > 0.3 && localY < 2.6) V.headY += (localY - V.headY) * 0.1;
    dolly.position.set(0, 0, 0); dolly.quaternion.identity();
    camera.position.copy(saveP); camera.quaternion.copy(saveQ);
  };

  renderer.xr.addEventListener('sessionstart', () => {
    window.__vrSession = renderer.xr.getSession();
    VRS.on = true; V.yaw = G.heading + Math.PI; V.prev = { left: [], right: [] }; V.hudKey = '';
    VRS.fwd.set(Math.sin(G.heading), 0, Math.cos(G.heading));
    try { renderer.xr.setFoveation(1); } catch (e) {}
    btn.textContent = 'اطلع من VR'; document.body.classList.add('invr');
  });
  renderer.xr.addEventListener('sessionend', () => {
    VRS.on = false; G.joy.x = G.joy.y = 0; G.blockHeld = false; G.sprintHeld = false;
    btn.textContent = '🥽 ادخل VR'; document.body.classList.remove('invr');
  });
  return { dolly, V, hud, ctrls, G, getHero };
}
