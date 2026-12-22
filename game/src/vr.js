// نسخة الواقع الافتراضي (WebXR): منظور أول من عيون البطل، تحكم بيدين VR
import * as THREE from 'three';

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
  // Elliptical cross sections in millimetres, from fingertips to forearm.
  function sculpt(parent,mat,rows){
    const p=[],ix=[],N=16;
    rows.forEach(([z,w,d,x=0,y=0],j)=>{
      for(let i=0;i<N;i++){
        const a=i*2*Math.PI/N,k=N*j+i,q=N*j+(i+1)%N;
        p.push((x+w*Math.cos(a))*.001,(y+d*Math.sin(a))*.001,z*.001);
        if(j)ix.push(k-N,q-N,k,q-N,q,k);
      }
    })
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals()
    const o=new THREE.Mesh(g,mat);parent.add(o);return o
  }
  function makeHand(side, look) {
    const sgn=side==='right'?1:-1,glove=look===LOOKS.deku
    const material=(color,roughness=.68)=>new THREE.MeshStandardMaterial({color,roughness})
    const skin=material(glove?0xe8ede6:look.skin),cloth=material(look.sleeve,.91),cuffM=material(look.cuff),nail=material(glove?0x49605f:new THREE.Color(look.skin).lerp(new THREE.Color(0xffb9a9),.31),.42)
    const root=new THREE.Group(),H=new THREE.Group();root.add(H)
    sculpt(H,skin,[[-52,0,0],[-48,30,9],[-40,40,13],[-25,43,15],[-6,41,16], [9,37,17,-3*sgn,-2],[25,33,15,-2*sgn],[40,28,14],[58,27,16],[84,32,22],[98,0,0]])
    const pad=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),skin);pad.scale.set(.021,.014,.036);pad.position.set(-.022*sgn,-.009,.001);pad.rotation.y=-.42*sgn;H.add(pad)
    function joint(base,x,y,z){let a=new THREE.Group();base.add(a);a.position.set(x*.001,y*.001,z*.001);return a}
    function digit(base,len,r,tip=false){
      sculpt(base,skin,[[-len-r*.67,0,0],[-len-r*.43,r*.7,r*.64],[-len,r*.91,r*.87],[-len*.55,r*.96,r*.91],[-2,r,r],[2,r*.96,r*.95],[6,r*.6,r*.58],[8,0,0]])
      if(tip){const o=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),nail);o.scale.set(r*.00064,.00145,len*.00033);o.position.set(0,r*.00084,-len*.00073);base.add(o)}
    }
    const fingers=[[-29,42,25,18,16,9.7],[-9,45,29,20,17,10],[11,43,27,19,16,9.5],[29,37,22,15,14,8.2]].map(([x,z,a,b,c,r])=>{
      const p1=joint(H,x*sgn,1,-z),p2=joint(p1,0,0,-a),p3=joint(p2,0,0,-b)
      digit(p1,a,r);digit(p2,b,r*.91);digit(p3,c,r*.84,true)
      return [p1,p2,p3]
    })
    const t0=joint(H,-29*sgn,-8,11),t1=joint(t0,0,0,-35)
    digit(t0,35,13);digit(t1,25,11,true)
    sculpt(H,cloth,[[75,29,20],[86,35,25],[113,37,28],[147,40,32],[212,46,39],[269,45,39],[298,39,35],[300,0,0]])
    sculpt(H,cuffM,[[68,28,20],[70,35,24],[75,36,25],[95,38,28],[99,37,27],[100,31,22]])
    const trim=material(look.glow[sgn>0?1:0]);trim.emissive.copy(trim.color).multiplyScalar(.28)
    sculpt(H,trim,[[82,36,26],[83,37.5,27],[86,37.5,27],[87,36,26]])
    // كرة الطاقة عند أطراف الأصابع
    const glowC = look.glow[side === 'right' ? 1 : 0];
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 12), new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.95, depthWrite: false }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); orb.add(core);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: glowC, transparent: true, opacity: 0.25, depthWrite: false }));
    orb.add(halo); orb.position.set(0, -0.035, -0.12); orb.visible = false; H.add(orb);
    // من وضعية «الكف لتحت» إلى مسكة يد التحكم (الإبهام فوق)
    H.rotation.z = -sgn * Math.PI / 2; H.rotation.x = -0.25; H.position.set(0.028 * sgn, -0.01, 0.035);
    root.userData = { fingers, thumb: [t0, t1], orb, halo, sgn, mats: [skin,cloth,cuffM,nail,trim,orb.material,core.material,halo.material] };
    return root;
  }
  function poseHand(h, curl, index, thumb, peace) {
    const { fingers, thumb: [t0, t1], sgn } = h.userData;
    const now=performance.now(),blend=1-Math.exp(-.022*Math.min(70,now-(h.userData.last??now-17)));h.userData.last=now
    const ease=(r,key,n)=>r[key]+=(n-r[key])*blend
    fingers.forEach(([p1,p2,p3],i)=>{
      const c=peace?(i<2?0:.94):Math.min(1,.055+i*.024+(i===0?index:curl)*.92)
      ease(p1.rotation,'x',-c*1.31);ease(p2.rotation,'x',-c*1.54);ease(p3.rotation,'x',-c*.97)
      ease(p1.rotation,'y',sgn*(peace&&i<2?(i===0?-.19:.18):(.12-.08*i)*(1-c)))
      ease(p1.rotation,'z',peace&&i===0?.25*sgn:0)
    })
    ease(t0.rotation,'x',-.42-thumb*.43);ease(t1.rotation,'x',-.24-thumb*.51)
    ease(t0.rotation,'y',(.86-thumb*.74)*sgn);ease(t1.rotation,'y',-thumb*.85*sgn)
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
    const first = !!(G.on && hero); VRS.first = first;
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
