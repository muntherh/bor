// قبضة العاصفة: إشارات اليد (كاميرا اللابتوب أو يدين الـVR) تطلق قوة البطل وتكسّر القرية
import * as THREE from 'three';
import { pose } from './handtrack.js';

// الإشارات الست. الأثر على القرية واحد، والاسم واللون حسب البطل
export const STORM_MOVES = [
  ['bolt', '☝️', 'أشّر وارسم خط بيدك، أو أشّر ونزّل الإبهام', 'صف صواعق على طول الخط', 'كلك / F'],
  ['gust', '🖐', 'كف مفتوح وادفعه قدام', 'موجة إعصار تطيّر السقوف', 'Q'],
  ['sun', '✊', 'ارفع قبضتك فوق ثم افتحها', 'كرة عملاقة تنزل من السما', 'E'],
  ['grab', '🤏', 'قرصة مطوّلة على بيت، حرّكها وفكّها', 'ترفع البيت وترميه', 'R مطوّل'],
  ['eye', '✌️', 'إصبعين ثابتين ثانية وحدة', 'دوّامة تمشي في الشوارع', 'T'],
  ['dragon', '✊ ✌️ 🖐', 'قبضة ثم إصبعين ثم كف', 'تنين طاقة يحرق القرية', 'V'],
];
const LOOK = {
  gojo: { c: [0x4fb8ff, 0xff3b3b, 0xb46bff], n: { bolt: 'خط الأزرق', gust: 'الأحمر', sun: 'البنفسجي', grab: 'جذب الأزرق', eye: 'الفراغ اللانهائي', dragon: 'تنين اللانهائية' } },
  boruto: { c: [0x58c8ff, 0x9ff0ff, 0x2f8fff], n: { bolt: 'صاعقة الكرة', gust: 'كرة المدار', sun: 'راسنغان الكوكب', grab: 'قبضة الشاكرا', eye: 'وضع العاصفة', dragon: 'تنين الرياح' } },
  deku: { c: [0x46ff8a, 0xb6ff5a, 0x2fd06a], n: { bolt: 'برق ون فور أول', gust: 'ديلاوير سماش', sun: 'ديترويت سماش', grab: 'السوط الأسود', eye: 'إعصار نيويورك', dragon: 'تنين الفول كاول' } },
  raad: { c: [0x9fd8ff, 0xe2f4ff, 0x6fa8ff], n: { bolt: 'خط الرعد', gust: 'زوبعة الرعد', sun: 'شمس البرق', grab: 'قبضة المغناطيس', eye: 'عين العاصفة', dragon: 'تنين الرعد' } },
  saqr: { c: [0xffa040, 0xff6a2a, 0xffd070], n: { bolt: 'رماح الحجر', gust: 'رشق الحجر', sun: 'سقوط النيزك', grab: 'قبضة الجبل', eye: 'دوّامة الحجر', dragon: 'تنين الصخر' } },
};
const lookOf = id => LOOK[id] || LOOK.raad;
const POSE_AR = { none: 'وريني يدك', fist: '✊', open: '🖐', v: '✌️', point: '☝️', three: '🤟', pinch: '🤏', thumb: '👍' };

export function initStorm(api) {
  const { scene, camera, G, $, toast } = api;
  const now = () => performance.now() / 1000;
  const S = { on: false, dmg: 0, total: 0, houses: new Map(), parts: new Map(), hits: 0, vrHands: false, cursor: { x: 0.5, y: 0.5, set: false } };
  const root = new THREE.Group(); root.name = 'storm'; scene.add(root);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler();
  const col = i => new THREE.Color(lookOf(api.heroId()).c[i]);
  const nameOf = k => lookOf(api.heroId()).n[k];

  // ---------- واجهة ----------
  const btn = document.createElement('button'); btn.className = 'hb'; btn.id = 'stormBtn'; btn.type = 'button'; btn.textContent = '🌩️ قبضة العاصفة';
  const hand = $('handBtn'); (hand?.parentElement || document.body).insertBefore(btn, hand ? hand.nextSibling : null);
  const hud = document.createElement('div'); hud.id = 'stormHud'; hud.hidden = true;
  hud.innerHTML = '<b>🌩️ قبضة العاصفة</b><span id="stormDmg">الدمار ٠٪</span><span id="stormSay">وريني يدك</span><button type="button" id="stormFix">🏗 رجّع القرية</button><button type="button" id="stormHelpB">الإشارات</button><div id="stormPads"></div><ul id="stormHelp" hidden></ul>';
  document.body.appendChild(hud);
  const cur = document.createElement('div'); cur.id = 'stormCur'; cur.hidden = true; document.body.appendChild(cur);
  const help = hud.querySelector('#stormHelp');
  const st = document.createElement('style');
  st.textContent = `#stormBtn.on{background:linear-gradient(135deg,#5a2aa8,#1d5f8c);border-color:#c7a8ff}
#stormHud{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:6;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;max-width:min(760px,94vw);background:#140e22e0;border:1px solid #c7a8ff66;border-radius:16px;padding:8px 14px;color:#fff;font:14px Tajawal,Tahoma,sans-serif}
#stormHud[hidden]{display:none}#stormHud b{color:#c7a8ff;font-size:15px}#stormDmg{font-weight:800;color:#ffb35a}#stormSay{min-width:120px;text-align:center;font-weight:800}
#stormHud button{min-height:40px;padding:0 12px;border-radius:10px;border:1px solid #ffffff33;background:#ffffff14;color:#fff;font:700 14px Tajawal,Tahoma,sans-serif;cursor:pointer}
#stormHelp{flex-basis:100%;list-style:none;margin:4px 0 0;padding:0;display:grid;gap:4px;font-size:13px}#stormHelp li{display:grid;grid-template-columns:64px 1fr auto;gap:8px;align-items:center}#stormHelp li span{font-size:18px}#stormHelp li i{font-style:normal;opacity:.7;direction:ltr}
#stormCur{position:fixed;z-index:5;width:44px;height:44px;margin:-22px 0 0 -22px;border:3px solid #c7a8ff;border-radius:50%;box-shadow:0 0 18px #b46bff;pointer-events:none;transition:transform .08s}
#stormCur.fire{transform:scale(1.6);border-color:#ffd38a}
#stormPads{display:none;flex-basis:100%;gap:6px;justify-content:center}#stormPads button{min-width:48px;min-height:48px;font-size:22px;padding:0}#stormPads button.on{background:#c7a8ff;color:#140e22}
@media(max-width:900px){#stormHud{bottom:auto;top:110px}}
/* الجوال: أزرار القوى للمس، وزر الكاميرا وزر العاصفة ثابتين على اليسار عشان ما يضيعون */
@media(pointer:coarse){#stormPads{display:flex}#stormHud{bottom:auto;top:62px;max-width:calc(100vw - 16px);padding:6px 8px;gap:6px}#stormHud b,#stormHelpB{display:none}
body.arena #hud #handBtn,body.arena #hud #stormBtn{position:fixed;left:8px;z-index:7;min-height:46px;padding:0 12px;font-size:14px}body.arena #hud #handBtn{top:42%}body.arena #hud #stormBtn{top:calc(42% + 54px)}body.arena #hud #handHelpBtn{position:fixed;left:8px;top:calc(42% - 52px);z-index:7}}`;
  document.head.appendChild(st);
  const renderHelp = () => { help.innerHTML = STORM_MOVES.map(m => `<li><span>${m[1]}</span><div><b>${nameOf(m[0])}</b> • ${m[3]}<br><small>${m[2]}</small></div><i>${m[4]}</i></li>`).join('') + '<li><span>👍</span><div><b>رجّع القرية</b><br><small>إبهام فوق ثابت ثانيتين</small></div><i>Y</i></li>'; };
  hud.querySelector('#stormHelpB').onclick = () => { renderHelp(); help.hidden = !help.hidden; };
  hud.querySelector('#stormFix').onclick = () => repair();
  // أزرار القوى للمس (الجوال): الضغطة تطلق القوة على الدائرة، أو وسط الشاشة
  const pads = hud.querySelector('#stormPads');
  pads.innerHTML = STORM_MOVES.map(m => `<button type="button" data-k="${m[0]}" aria-label="${m[3]}">${m[1].split(' ')[0]}</button>`).join('');
  pads.addEventListener('click', e => {
    const b = e.target.closest('[data-k]'); if (!b) return; e.stopPropagation(); const k = b.dataset.k;
    if (k === 'grab') { if (held) { grabDrop(); b.classList.remove('on'); } else { grabStart(aimPoint()); if (held) b.classList.add('on'); } return; }
    doCast(k, aimPoint());
  });
  pads.addEventListener('pointerup', e => e.stopPropagation());
  const say = t => { const e = $('stormSay'); if (e) e.textContent = t; vrText(t); };

  function setOn(v) {
    S.on = v; btn.classList.toggle('on', v); hud.hidden = !v; document.body.classList.toggle('stormon', v);
    btn.textContent = v ? '🌩️ العاصفة شغّالة' : '🌩️ قبضة العاصفة';
    if (v) {
      renderHelp(); help.hidden = false; setTimeout(() => { help.hidden = true; }, 12000);
      if (!api.handOn() && !S.vrHands) toast('شغّل «✋ تحكم اليد» عشان تطلق القوى بيدك، أو استخدم الكلك و F Q E R T V');
      else toast('العاصفة شغّالة: يدك تطلق قوى ' + api.heroName());
    } else { cur.hidden = true; G.blockHeld = false; }
  }
  btn.addEventListener('click', e => { e.stopPropagation(); setOn(!S.on); });
  btn.addEventListener('pointerup', e => e.stopPropagation());

  // ---------- الأرض والتصويب ----------
  const ground = (x, z) => { try { const y = api.floor(x, z); return Number.isFinite(y) ? y : G.pos.y; } catch (e) { return G.pos.y; } };
  // نمشي على الشعاع لين يلمس الأرض أو سقف بيت
  function rayGround(o, d, max = 140) {
    let prev = o.clone();
    for (let s = 0.6; s <= max; s += 0.6) {
      tmp.copy(o).addScaledVector(d, s);
      if (tmp.y <= ground(tmp.x, tmp.z)) { tmp.y = ground(tmp.x, tmp.z); return tmp.clone(); }
      prev.copy(tmp);
    }
    prev.y = ground(prev.x, prev.z); return prev;
  }
  const _ray = new THREE.Raycaster();
  function screenTarget(x, y) { // x,y من ٠ إلى ١
    _ray.setFromCamera(new THREE.Vector2(x * 2 - 1, -(y * 2 - 1)), camera);
    return rayGround(_ray.ray.origin.clone(), _ray.ray.direction.clone());
  }
  function aimPoint() {
    if (S.vrAim) return S.vrAim.clone();
    const c = S.cursor; return screenTarget(c.set ? c.x : 0.5, c.set ? c.y : 0.5);
  }

  // ---------- المؤثرات: شرار، دخان ونار، حطام، حفر، موجات ----------
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, '#ffffffaa'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const NP = api.low ? 700 : 1400;
  const P = { pos: new Float32Array(NP * 3), col: new Float32Array(NP * 3), size: new Float32Array(NP), vel: new Float32Array(NP * 3), life: new Float32Array(NP), max: new Float32Array(NP), kind: new Uint8Array(NP), base: new Float32Array(NP * 3), i: 0 };
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(P.pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(P.col, 3)); pg.setAttribute('size', new THREE.BufferAttribute(P.size, 1));
  const pmat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, k: { value: 300 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute float size;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*300./max(.5,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D map;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);if(t.a<.02)discard;gl_FragColor=vec4(vC*t.a,t.a);}',
  });
  const pts = new THREE.Points(pg, pmat); pts.frustumCulled = false; root.add(pts);
  // الدخان بمزج عادي (مو مضيء)
  const NS = api.low ? 260 : 520;
  const SM = { pos: new Float32Array(NS * 3), col: new Float32Array(NS * 3), size: new Float32Array(NS), vel: new Float32Array(NS * 3), life: new Float32Array(NS), max: new Float32Array(NS), i: 0 };
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(SM.pos, 3)); sg.setAttribute('color', new THREE.BufferAttribute(SM.col, 3)); sg.setAttribute('size', new THREE.BufferAttribute(SM.size, 1));
  const smat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } }, transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: 'attribute float size;varying vec3 vC;void main(){vC=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=size*300./max(.5,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform sampler2D map;varying vec3 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);if(t.a<.02)discard;gl_FragColor=vec4(vC,t.a*.55);}',
  });
  const smoke = new THREE.Points(sg, smat); smoke.frustumCulled = false; root.add(smoke);
  for (let i = 0; i < NP; i++) P.pos[i * 3 + 1] = -999;
  for (let i = 0; i < NS; i++) SM.pos[i * 3 + 1] = -999;
  function spark(p, v, c, size, life, kind = 0) {
    const i = P.i = (P.i + 1) % NP;
    P.pos.set([p.x, p.y, p.z], i * 3); P.vel.set([v.x, v.y, v.z], i * 3); P.col.set([c.r, c.g, c.b], i * 3); P.base.set([c.r, c.g, c.b], i * 3);
    P.size[i] = size; P.life[i] = P.max[i] = life; P.kind[i] = kind;
  }
  function puff(p, v, size, life, dark = 0.18) {
    const i = SM.i = (SM.i + 1) % NS;
    SM.pos.set([p.x, p.y, p.z], i * 3); SM.vel.set([v.x, v.y, v.z], i * 3); SM.col.set([dark, dark * 0.95, dark * 0.92], i * 3);
    SM.size[i] = size; SM.life[i] = SM.max[i] = life;
  }
  // الحطام
  const ND = api.low ? 90 : 180;
  const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), ND);
  debris.instanceMatrix.setUsage(THREE.DynamicDrawUsage); debris.frustumCulled = false; debris.castShadow = false; root.add(debris);
  const D = Array.from({ length: ND }, () => ({ p: new THREE.Vector3(0, -999, 0), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: 0, life: 0 }));
  let di = 0;
  const DCOL = [0x6b4a36, 0x8e6a4a, 0x3a2e2a, 0xb13128, 0x226672, 0x7a7068].map(c => new THREE.Color(c));
  for (let i = 0; i < ND; i++) { debris.setColorAt(i, DCOL[i % DCOL.length]); debris.setMatrixAt(i, _m.makeTranslation(0, -999, 0)); }
  function chunk(p, power) {
    const d = D[di = (di + 1) % ND];
    d.p.copy(p).add(tmp.set((Math.random() - 0.5) * 2, Math.random(), (Math.random() - 0.5) * 2));
    d.v.set((Math.random() - 0.5) * 2, 0.6 + Math.random(), (Math.random() - 0.5) * 2).normalize().multiplyScalar(power * (0.5 + Math.random()));
    d.w.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); d.s = 0.15 + Math.random() * 0.45; d.life = 4 + Math.random() * 3;
  }
  // الحفر
  const crTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#0b0806f0'); r.addColorStop(0.55, '#1d140ecc'); r.addColorStop(0.8, '#2a1c1255'); r.addColorStop(1, '#0000'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); })();
  const crMat = new THREE.MeshBasicMaterial({ map: crTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  const craters = []; const crGeo = new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2);
  function crater(p, r) {
    let m = craters.length < 36 ? new THREE.Mesh(crGeo, crMat) : craters.shift();
    m.position.set(p.x, ground(p.x, p.z) + 0.05, p.z); m.scale.setScalar(r); m.rotation.y = Math.random() * 6; m.renderOrder = 2;
    root.add(m); craters.push(m);
  }
  // موجات وأضواء
  const waves = [];
  const ringGeo = new THREE.RingGeometry(0.85, 1, 48).rotateX(-Math.PI / 2);
  function wave(p, r, c, dur = 0.7) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(p).y += 0.3; root.add(m); waves.push({ m, r, t: 0, dur });
  }
  // ضوء الانفجار: على النظارات الضعيفة نستغني عنه عشان السرعة
  const lights = api.low ? [] : [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 30, 1.6); l.userData.k = 1; root.add(l); return l; }); let li = 0;
  function flash(p, c, k = 40) { if (!lights.length) return; const l = lights[li = (li + 1) % lights.length]; l.color.copy(c); l.position.copy(p).y += 3; l.intensity = k; l.userData.k = k; }
  const fires = []; // نار تبقى في البيوت المكسورة

  // ---------- الضرر على القرية ----------
  // البيوت (نسخ من نفس المجسم) تميل وتطيح، والمباني المرسومة تحترق وتنزل
  function eachPart(fn) {
    for (const m of api.cityParts()) {
      if (!m.isInstancedMesh) continue;
      if (!S.parts.has(m)) { const n = m.count, orig = new Float32Array(m.instanceMatrix.array.slice(0, n * 16)), oc = m.instanceColor ? new Float32Array(m.instanceColor.array.slice(0, n * 3)) : null; S.parts.set(m, { orig, oc, hit: new Float32Array(n), anim: new Map() }); S.total += n; }
      fn(m, S.parts.get(m));
    }
  }
  function damage(p, r, k) {
    let any = 0;
    eachPart((m, rec) => {
      for (let i = 0; i < m.count; i++) {
        const o = rec.orig, x = o[i * 16 + 12], y = o[i * 16 + 13], z = o[i * 16 + 14];
        const dist = Math.hypot(x - p.x, z - p.z); if (dist > r) continue;
        const before = rec.hit[i];
        rec.hit[i] = Math.min(1, before + k * (1 - dist / r) + 0.15);
        if (rec.hit[i] > before) { any++; rec.anim.set(i, { from: before, to: rec.hit[i], t: 0, ax: Math.random() - 0.5, az: Math.random() - 0.5, push: Math.atan2(x - p.x, z - p.z) }); }
        if (before < 0.6 && rec.hit[i] >= 0.6 && fires.length < (api.low ? 14 : 28)) fires.push({ p: new THREE.Vector3(x, y + 1, z), t: 12 + Math.random() * 10 });
      }
    });
    if (any) updateDmg();
    return any;
  }
  function applyPart(m, rec, i, h, a) {
    const o = rec.orig;
    _m.fromArray(o, i * 16); _m.decompose(_p, _q, _s);
    // كل ما زاد الضرر: يميل، ينضغط وينزل تحت الأرض شوي
    const tilt = Math.min(1, h * 1.3) * 0.55;
    _e.set(a.ax * tilt * 1.6 + Math.cos(a.push) * tilt * 0.6, 0, a.az * tilt * 1.6 + Math.sin(a.push) * tilt * 0.6);
    const tq = new THREE.Quaternion().setFromEuler(_e); _q.premultiply(tq);
    _s.y *= 1 - h * 0.62; _p.y -= h * 0.35 * Math.max(0.5, _s.y);
    _m.compose(_p, _q, _s); m.setMatrixAt(i, _m); m.instanceMatrix.needsUpdate = true;
    if (rec.oc && m.instanceColor) { const f = 1 - h * 0.72; m.instanceColor.array[i * 3] = rec.oc[i * 3] * f; m.instanceColor.array[i * 3 + 1] = rec.oc[i * 3 + 1] * f * 0.92; m.instanceColor.array[i * 3 + 2] = rec.oc[i * 3 + 2] * f * 0.85; m.instanceColor.needsUpdate = true; }
  }
  function updateDmg() {
    let sum = 0, n = 0; for (const rec of S.parts.values()) { for (const h of rec.hit) sum += h; n += rec.hit.length; }
    S.dmg = n ? Math.min(100, Math.round(sum / n * 100 * 2.2)) : 0;
    const e = $('stormDmg'); if (e) e.textContent = 'الدمار ' + S.dmg.toLocaleString('ar-EG') + '٪';
  }
  function repair() {
    for (const [m, rec] of S.parts) {
      m.instanceMatrix.array.set(rec.orig); m.instanceMatrix.needsUpdate = true;
      if (rec.oc && m.instanceColor) { m.instanceColor.array.set(rec.oc); m.instanceColor.needsUpdate = true; }
      rec.hit.fill(0); rec.anim.clear();
    }
    craters.forEach(c => root.remove(c)); craters.length = 0; fires.length = 0; held = null;
    updateDmg(); toast('رجعت القرية مثل ما كانت'); say('🏗 القرية رجعت');
  }

  // ---------- القوى ----------
  function boom(p, r, power, c, k = 0.6) {
    const n = api.low ? 14 : 26;
    for (let i = 0; i < n; i++) spark(p, tmp2.set((Math.random() - 0.5) * 2, Math.random() * 1.6, (Math.random() - 0.5) * 2).normalize().multiplyScalar(power * (0.4 + Math.random())), c, 0.5 + Math.random() * 0.9, 0.5 + Math.random() * 0.5);
    for (let i = 0; i < 6; i++) puff(tmp2.copy(p).add(tmp.set((Math.random() - 0.5) * r, Math.random() * 2, (Math.random() - 0.5) * r)), tmp.set((Math.random() - 0.5), 1 + Math.random() * 1.5, (Math.random() - 0.5)), 2 + Math.random() * 3, 2.5 + Math.random() * 2);
    for (let i = 0; i < Math.min(12, r * 2); i++) chunk(p, power * 0.9);
    wave(p, r * 1.4, c); flash(p, c, 30 + power * 2); crater(p, r * 0.6);
    damage(p, r, k);
    const d = camera.position.distanceTo(p); G.shake = Math.max(G.shake, Math.min(1.2, (power / 10) * (1 - Math.min(1, d / 90))));
    api.buzz?.(Math.min(1, power / 14));
  }
  // صاعقة: خط متكسر من السما للأرض
  const bolts = [];
  function strike(p, c) {
    const top = p.clone().add(tmp.set((Math.random() - 0.5) * 6, 26, (Math.random() - 0.5) * 6));
    const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12; pts.push(new THREE.Vector3().lerpVectors(top, p, a).add(tmp.set((Math.random() - 0.5) * 2.2 * (1 - a), 0, (Math.random() - 0.5) * 2.2 * (1 - a)))); }
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending }));
    const core = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.12, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    root.add(line, core); bolts.push({ o: [line, core], t: 0 });
    boom(p, 4.5, 9, c, 0.55);
  }
  const queue = []; // ضربات مؤجلة
  const later = (dt, fn) => queue.push({ t: now() + dt, fn });

  // أجسام تطير (كرة، تنين، بيت مرمي)
  const flyers = [];
  function orb(c, r) { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })), new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }))); return g; }

  const cast = {
    bolt(a, b) { // a,b نقطتين: خط. بدون b = صاعقة وحدة
      const c = col(0); a = a || aimPoint();
      if (!b) { strike(a, c); return; }
      const n = Math.max(3, Math.min(9, Math.round(a.distanceTo(b) / 4)));
      for (let i = 0; i <= n; i++) { const p = new THREE.Vector3().lerpVectors(a, b, i / n); p.y = ground(p.x, p.z); later(i * 0.09, () => strike(p, c)); }
    },
    gust(p) { // موجة تمشي من البطل للهدف وتكسّر اللي في طريقها
      p = p || aimPoint(); const c = col(1), from = heroPos(), dir = p.clone().sub(from).setY(0); const L = Math.max(8, Math.min(46, dir.length())); dir.normalize();
      for (let i = 1; i <= 8; i++) { const q = from.clone().addScaledVector(dir, L * i / 8); q.y = ground(q.x, q.z); later(i * 0.07, () => { boom(q, 3.6 + i * 0.35, 7 + i, c, 0.45); for (let k = 0; k < 6; k++) puff(q, tmp2.copy(dir).multiplyScalar(6).setY(2), 3, 1.6, 0.55); }); }
      api.anim?.('blast');
    },
    sun(p) { // كرة عملاقة تنزل
      p = p || aimPoint(); const c = col(2), o = orb(c, 4.2); o.position.copy(p).add(tmp.set(0, 42, 0)); root.add(o);
      flyers.push({ o, t: 0, dur: 1.15, from: o.position.clone(), to: p.clone(), done: () => { boom(p, 15, 16, c, 1.2); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, q = p.clone().add(tmp.set(Math.cos(a) * 9, 0, Math.sin(a) * 9)); q.y = ground(q.x, q.z); later(0.15 + i * 0.03, () => boom(q, 5, 8, c, 0.6)); } } });
      api.anim?.('flip');
    },
    eye(p) { // دوّامة تمشي
      p = p || aimPoint(); const c = col(0);
      const g = new THREE.Group(); const cone = new THREE.Mesh(new THREE.CylinderGeometry(6, 0.8, 22, 28, 6, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, wireframe: true }));
      cone.position.y = 11; g.add(cone); g.position.copy(p); root.add(g);
      const head = Math.random() * Math.PI * 2;
      flyers.push({ o: g, t: 0, dur: 8, eye: true, c, head, next: 0 });
    },
    dragon(p) { // تنين: سلسلة كرات تمشي في قوس فوق القرية
      p = p || aimPoint(); const c = col(2), from = heroPos().add(tmp.set(0, 3, 0));
      const side = tmp2.copy(p).sub(from).setY(0).normalize(); const perp = new THREE.Vector3(-side.z, 0, side.x);
      const pts = [from, from.clone().lerp(p, 0.3).add(perp.clone().multiplyScalar(14)).setY(from.y + 16), from.clone().lerp(p, 0.65).add(perp.clone().multiplyScalar(-12)).setY(from.y + 10), p.clone().add(tmp.set(0, 1, 0))];
      const curve = new THREE.CatmullRomCurve3(pts);
      const segs = []; for (let i = 0; i < 16; i++) { const s = orb(c, 1.3 - i * 0.055); root.add(s); segs.push(s); }
      flyers.push({ o: null, segs, curve, t: 0, dur: 2.4, c, next: 0, dragon: true });
      api.anim?.('blast');
    },
  };
  function heroPos() { return (api.getHero() ? api.getHero().root.position : G.pos).clone(); }
  function doCast(k, ...a) {
    if (!S.on && !S.vrHands) return;
    const t = now(); if (t < (S.cool[k] || 0)) return; S.cool[k] = t + ({ bolt: 0.35, gust: 1.2, sun: 3, eye: 6, dragon: 6, grab: 0.4 })[k];
    try { cast[k](...a); } catch (e) { console.warn('storm', k, e); }
    S.hits++; say(STORM_MOVES.find(m => m[0] === k)[1] + ' ' + nameOf(k) + '!');
    cur.classList.add('fire'); setTimeout(() => cur.classList.remove('fire'), 160);
  }
  S.cool = {};

  // الإمساك: نشيل بيت ونرميه
  let held = null;
  function grabStart(p) {
    p = p || aimPoint(); let best = null, bd = 9;
    // البيوت أول، وإذا ما في بيت قريب ناخذ أقرب قطعة من المباني
    for (const only of [true, false]) {
      eachPart((m, rec) => { if (!!m.userData.house !== only) return; for (let i = 0; i < m.count; i++) { const o = rec.orig; const d = Math.hypot(o[i * 16 + 12] - p.x, o[i * 16 + 14] - p.z); if (d < bd && rec.hit[i] < 1) { bd = d; best = { m, rec, i }; } } });
      if (best) break; bd = 6;
    }
    if (!best) { say('🤏 ما في بيت قريب'); return; }
    const o = best.rec.orig; _m.fromArray(o, best.i * 16); _m.decompose(_p, _q, _s);
    held = { ...best, q: _q.clone(), s: _s.clone(), pos: _p.clone(), spin: new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(2), t: 0 };
    best.rec.hit[best.i] = 1; updateDmg();
    for (let k = 0; k < 8; k++) chunk(_p, 6);
    say('🤏 ' + nameOf('grab') + ': حرّك يدك وفكّها');
  }
  function grabMove(p, dt) {
    if (!held) return; held.t += dt;
    const want = tmp.copy(p || aimPoint()); want.y = ground(want.x, want.z) + 9 + Math.sin(held.t * 3);
    held.pos.lerp(want, Math.min(1, dt * 4));
    const q = held.q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(held.spin.x * held.t * 0.3, held.spin.y * held.t * 0.3, 0)));
    held.m.setMatrixAt(held.i, _m.compose(held.pos, q, held.s)); held.m.instanceMatrix.needsUpdate = true;
    if (Math.random() < dt * 20) spark(held.pos, tmp2.set(0, -2, 0), col(0), 0.6, 0.5);
  }
  function grabDrop() {
    if (!held) return; const h = held; held = null;
    const to = h.pos.clone(); to.y = ground(to.x, to.z);
    const obj = { o: null, t: 0, dur: 0.55, from: h.pos.clone(), to, house: h, done: () => { boom(to, 9, 13, col(1), 1); h.m.setMatrixAt(h.i, _m.compose(to.clone().setY(to.y - 3), h.q, tmp.copy(h.s).multiply(_s.set(1, 0.2, 1)))); h.m.instanceMatrix.needsUpdate = true; } };
    flyers.push(obj); say('💥 ' + nameOf('grab'));
  }

  // ---------- محرّك الإشارات (لكل يد) ----------
  function tracker(src) {
    return { src, hist: [], stable: 'none', cand: 'none', candT: 0, since: 0, fired: false, seq: [], pinchT: 0, thumbOut: false, fistUp: null, sm: null };
  }
  // f: { p, thumbOut, x, y, size, t, fwd } — x,y موقع اليد (على الشاشة أو بالأمتار)، fwd: كم اليد تقدّمت للأمام
  function gesture(T, f, aim) {
    const t = f.t;
    T.hist.push({ t, x: f.x, y: f.y, s: f.size, fwd: f.fwd || 0 }); while (T.hist.length && t - T.hist[0].t > 0.4) T.hist.shift();
    if (f.p !== T.cand) { T.cand = f.p; T.candT = t; }
    const prev = T.stable;
    if (T.cand !== T.stable && t - T.candT > 0.07) {
      T.stable = T.cand; T.since = t; T.fired = false;
      if (T.stable !== 'none') { T.seq.push({ p: T.stable, t }); while (T.seq.length > 4) T.seq.shift(); }
      // ختم التنين: قبضة ← إصبعين ← كف خلال ثانيتين
      const q = T.seq.slice(-3);
      if (q.length === 3 && q[0].p === 'fist' && q[1].p === 'v' && q[2].p === 'open' && t - q[0].t < 2.2) { doCast('dragon', aim()); T.seq.length = 0; T.fistUp = null; return; }
      // الشمس: قبضة مرفوعة ثم كف
      if (T.stable === 'open' && T.fistUp && t - T.fistUp < 0.9) { doCast('sun', aim()); T.fistUp = null; T.hist.length = 0; return; }
      // قرصة قصيرة = صاعقة، فك القرصة المطولة = رمي البيت
      if (prev === 'pinch') { if (held) grabDrop(); else if (t - T.pinchT < 0.3) doCast('bolt', aim()); }
      if (T.stable === 'pinch') T.pinchT = t;
      if (prev === 'point' && T.stable === 'fist') { /* ما نسوي شي */ }
    }
    const s = T.stable, h0 = T.hist[0];
    const dx = h0 ? f.x - h0.x : 0, dy = h0 ? f.y - h0.y : 0, grow = h0 && h0.s ? f.size / h0.s : 1, push = h0 ? (f.fwd || 0) - h0.fwd : 0;
    const vr = f.vr;
    // ☝️: نزّل الإبهام (مسدس) = صاعقة، أو ارسم خط = صف صواعق
    if (s === 'point') {
      if (T.thumbOut && !f.thumbOut && t - T.since > 0.15) doCast('bolt', aim());
      T.thumbOut = f.thumbOut;
      const sw = vr ? 0.28 : 0.2;
      if (!T.lineA) T.lineA = aim();
      if (!T.line && Math.hypot(dx, dy) > sw) {
        T.line = true; const a = T.lineA, b = aim();
        if (a && b && a.distanceTo(b) > 4) doCast('bolt', a, b); else doCast('bolt', b);
        T.hist.length = 0;
      }
    } else { T.line = false; T.lineA = null; }
    // 🖐 دفعة
    if (s === 'open' && (vr ? push > 0.22 : grow > 1.25)) { doCast('gust', aim()); T.hist.length = 0; }
    // ✊ مرفوعة
    if (s === 'fist' && (vr ? dy > 0.2 : dy < -0.14)) T.fistUp = t;
    // 🤏 مطوّلة = إمساك
    if (s === 'pinch' && !held && t - T.since > 0.45 && !T.fired) { T.fired = true; if (S.on || S.vrHands) grabStart(aim()); }
    // ✌️ ثانية = دوّامة
    if (s === 'v' && !T.fired && t - T.since > 1.0) { T.fired = true; doCast('eye', aim()); }
    // 👍 ثانيتين = إصلاح
    if (s === 'thumb' && !T.fired && t - T.since > 2.0) { T.fired = true; repair(); }
    if (prev !== s || !T.shown) { T.shown = true; if (!held) say(POSE_AR[s] || POSE_AR.none); }
  }

  // ---------- كاميرا اللابتوب ----------
  const cam = tracker('cam');
  function handFrame(L, t = now()) { // L نقاط MediaPipe
    if (!cam.sm) cam.sm = L.map(p => ({ ...p }));
    else for (let i = 0; i < 21; i++) { const a = cam.sm[i], b = L[i]; a.x += (b.x - a.x) * 0.6; a.y += (b.y - a.y) * 0.6; a.z += (b.z - a.z) * 0.6; }
    const ps = pose(cam.sm), tip = ps.p === 'point' || ps.p === 'pinch' ? cam.sm[8] : cam.sm[9];
    // الصورة معكوسة مثل المراية
    const x = 1 - tip.x, y = tip.y;
    S.cursor.x += (x - S.cursor.x) * 0.5; S.cursor.y += (y - S.cursor.y) * 0.5; S.cursor.set = true;
    cur.hidden = false; cur.style.left = (S.cursor.x * innerWidth) + 'px'; cur.style.top = (S.cursor.y * innerHeight) + 'px';
    gesture(cam, { p: ps.p, thumbOut: ps.thumbOut, x, y, size: ps.size, t }, h => h ? screenTarget(h.x, h.y) : aimPoint());
  }
  function handLost() { cam.sm = null; cam.hist.length = 0; if (cam.stable !== 'none') { cam.stable = cam.cand = 'none'; say(POSE_AR.none); } if (held) grabDrop(); cur.hidden = true; }

  // ---------- يدين الـVR (تتبع اليد في كويست) ----------
  // ترتيب مفاصل WebXR إلى ترتيب نقاط MediaPipe
  const MAP = [0, 1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 21, 22, 23, 24];
  const vrT = { left: tracker('left'), right: tracker('right') };
  const head = new THREE.Vector3(), hq = new THREE.Quaternion(), hf = new THREE.Vector3();
  let vrSprite = null, vrCtx = null, vrLast = '';
  function vrText(t) {
    if (!S.vrHands) return;
    if (!vrSprite) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96; vrCtx = c.getContext('2d');
      vrSprite = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.094), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
      vrSprite.renderOrder = 999; vrSprite.position.set(0, -0.28, -0.9); camera.add(vrSprite);
    }
    const s = t + '   •   الدمار ' + S.dmg + '٪'; if (s === vrLast) return; vrLast = s;
    const g = vrCtx; g.clearRect(0, 0, 512, 96); g.fillStyle = '#140e22cc'; g.beginPath(); g.roundRect(4, 4, 504, 88, 24); g.fill();
    g.fillStyle = '#fff'; g.font = '700 34px Tajawal, Tahoma, sans-serif'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(s, 256, 60);
    vrSprite.material.map.needsUpdate = true;
  }
  function vrFrame() {
    const r = api.renderer; if (!r.xr.isPresenting) { if (S.vrHands) { S.vrHands = false; S.vrAim = null; if (vrSprite) vrSprite.visible = false; } return; }
    const frame = r.xr.getFrame(), ref = r.xr.getReferenceSpace(), sess = r.xr.getSession(); if (!frame || !ref || !sess) return;
    const rig = api.vrRig?.(); const rigQ = rig ? new THREE.Quaternion().setFromRotationMatrix(rig) : null;
    const xf = frame.getViewerPose(ref); if (!xf) return;
    const vp = xf.transform.position, vo = xf.transform.orientation;
    head.set(vp.x, vp.y, vp.z); hq.set(vo.x, vo.y, vo.z, vo.w);
    if (rig) { head.applyMatrix4(rig); hq.premultiply(rigQ); }
    hf.set(0, 0, -1).applyQuaternion(hq);
    let any = false; const t = now();
    for (const src of sess.inputSources) {
      if (!src.hand || (src.handedness !== 'left' && src.handedness !== 'right')) continue;
      const L = []; let ok = true;
      const joints = [...src.hand.values()];
      for (const j of MAP) { const jp = joints[j] && frame.getJointPose(joints[j], ref); if (!jp) { ok = false; break; } const p = new THREE.Vector3(jp.transform.position.x, jp.transform.position.y, jp.transform.position.z); if (rig) p.applyMatrix4(rig); L.push(p); }
      if (!ok) continue; any = true;
      const T = vrT[src.handedness];
      const ps = pose(L);
      // نصوّب من العين عبر طرف السبابة (وين ما تأشر)
      const tip = ps.p === 'open' || ps.p === 'fist' ? L[9] : L[8];
      const aim = h => { const d = tmp.copy(tip).sub(head).normalize(); if (d.y > -0.05) d.y = -0.05; return rayGround(head.clone(), d.clone(), 160); };
      const rel = tmp2.copy(L[0]).sub(head);
      gesture(T, { p: ps.p, thumbOut: ps.thumbOut, x: rel.dot(new THREE.Vector3(hf.z, 0, -hf.x).normalize()), y: rel.y, size: ps.size, fwd: rel.dot(hf), t, vr: true }, h => aim(h));
      S.vrAim = aim(); if (held) grabMove(S.vrAim, 1 / 72);
    }
    if (any !== S.vrHands) { S.vrHands = any; document.body.classList.toggle('stormvr', any); if (vrSprite) vrSprite.visible = any; if (any) { say('🌩️ يدينك صارت سلاح'); api.toast('قبضة العاصفة: يدينك تطلق القوى'); } }
  }

  // ---------- الكيبورد والفأرة (وضع العاصفة شغّال) ----------
  const KEYS = { KeyF: 'bolt', KeyQ: 'gust', KeyE: 'sun', KeyT: 'eye', KeyV: 'dragon' };
  window.addEventListener('keydown', e => {
    if (e.target?.tagName === 'INPUT') return;
    if (e.code === 'KeyN' && !e.repeat) { setOn(!S.on); e.preventDefault(); return; }
    if (!S.on) return;
    if (KEYS[e.code]) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat) doCast(KEYS[e.code], aimPoint()); }
    else if (e.code === 'KeyR') { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat && !held) grabStart(aimPoint()); }
    else if (e.code === 'KeyY') { e.stopImmediatePropagation(); repair(); }
  }, true);
  window.addEventListener('keyup', e => { if (S.on && e.code === 'KeyR') { e.stopImmediatePropagation(); grabDrop(); } }, true);
  const canvas = api.renderer.domElement;
  let downAt = null;
  canvas.addEventListener('pointerdown', e => { if (S.on && e.button === 0) downAt = { x: e.clientX, y: e.clientY, t: now() }; });
  canvas.addEventListener('pointerup', e => {
    if (!S.on || !downAt || e.button !== 0) return; const d = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y); const a = downAt; downAt = null;
    if (d < 8 && now() - a.t < 0.4) { doCast('bolt', screenTarget(e.clientX / innerWidth, e.clientY / innerHeight)); }
  });
  canvas.addEventListener('pointermove', e => { if (S.on && !api.handOn()) { S.cursor.x = e.clientX / innerWidth; S.cursor.y = e.clientY / innerHeight; S.cursor.set = true; } });

  // ---------- كل إطار ----------
  function update(dt) {
    if (api.renderer.xr.isPresenting) vrFrame(); else if (S.vrHands) vrFrame();
    const t = now();
    for (let i = queue.length - 1; i >= 0; i--) if (t >= queue[i].t) { const q = queue.splice(i, 1)[0]; try { q.fn(); } catch (e) {} }
    if (held && !S.vrHands) grabMove(aimPoint(), dt);
    // انميشن الضرر
    for (const [m, rec] of S.parts) for (const [i, a] of rec.anim) {
      a.t = Math.min(1, a.t + dt * 3); const h = a.from + (a.to - a.from) * (1 - (1 - a.t) ** 3);
      if (held && held.m === m && held.i === i) { rec.anim.delete(i); continue; }
      applyPart(m, rec, i, h, a); if (a.t >= 1) { rec.anim.delete(i); a.from = a.to; }
    }
    // الشرار
    for (let i = 0; i < NP; i++) {
      if (P.life[i] <= 0) continue; P.life[i] -= dt; const k = i * 3;
      if (P.life[i] <= 0) { P.pos[k + 1] = -999; continue; }
      P.vel[k + 1] -= dt * (P.kind[i] ? -1.5 : 6); P.pos[k] += P.vel[k] * dt; P.pos[k + 1] += P.vel[k + 1] * dt; P.pos[k + 2] += P.vel[k + 2] * dt;
      const f = P.life[i] / P.max[i]; P.col[k] = P.base[k] * f; P.col[k + 1] = P.base[k + 1] * f; P.col[k + 2] = P.base[k + 2] * f;
    }
    pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true;
    for (let i = 0; i < NS; i++) {
      if (SM.life[i] <= 0) continue; SM.life[i] -= dt; const k = i * 3;
      if (SM.life[i] <= 0) { SM.pos[k + 1] = -999; continue; }
      SM.pos[k] += SM.vel[k] * dt; SM.pos[k + 1] += SM.vel[k + 1] * dt; SM.pos[k + 2] += SM.vel[k + 2] * dt; SM.vel[k] *= 0.98; SM.vel[k + 2] *= 0.98;
      SM.size[i] += dt * 1.6;
    }
    sg.attributes.position.needsUpdate = sg.attributes.size.needsUpdate = sg.attributes.color.needsUpdate = true;
    // النار في البيوت المكسورة
    for (let i = fires.length - 1; i >= 0; i--) {
      const f = fires[i]; f.t -= dt; if (f.t <= 0) { fires.splice(i, 1); continue; }
      if (Math.random() < dt * 14) spark(tmp.copy(f.p).add(tmp2.set((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3)), tmp2.set(0, 1.5 + Math.random(), 0), new THREE.Color(1, 0.45 + Math.random() * 0.3, 0.1), 0.9 + Math.random(), 0.8, 1);
      if (Math.random() < dt * 4) puff(tmp.copy(f.p).add(tmp2.set(0, 2, 0)), tmp2.set((Math.random() - 0.5), 2.2, (Math.random() - 0.5)), 2.5, 3.5, 0.12);
    }
    // الحطام
    let dm = false;
    for (let i = 0; i < ND; i++) {
      const d = D[i]; if (d.life <= 0) continue; d.life -= dt; dm = true;
      d.v.y -= 18 * dt; d.p.addScaledVector(d.v, dt); const gy = ground(d.p.x, d.p.z);
      if (d.p.y < gy + d.s * 0.5) { d.p.y = gy + d.s * 0.5; d.v.multiplyScalar(0.35); d.v.y = Math.abs(d.v.y) * 0.3; d.w.multiplyScalar(0.5); }
      d.r.addScaledVector(d.w, dt);
      const s = d.life < 1 ? d.s * d.life : d.s;
      debris.setMatrixAt(i, _m.compose(d.p, _q.setFromEuler(_e.set(d.r.x, d.r.y, d.r.z)), _s.setScalar(s)));
      if (d.life <= 0) debris.setMatrixAt(i, _m.makeTranslation(0, -999, 0));
    }
    if (dm) debris.instanceMatrix.needsUpdate = true;
    // الموجات والأضواء والصواعق
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; const a = w.t / w.dur; w.m.scale.setScalar(0.5 + a * w.r); w.m.material.opacity = 1 - a; if (a >= 1) { root.remove(w.m); w.m.material.dispose(); waves.splice(i, 1); } }
    for (const l of lights) if (l.intensity > 0) l.intensity = Math.max(0, l.intensity - dt * l.userData.k * 2.5);
    for (let i = bolts.length - 1; i >= 0; i--) { const b = bolts[i]; b.t += dt; b.o.forEach(o => { o.material.opacity = Math.max(0, 1 - b.t / 0.35) * (Math.random() < 0.7 ? 1 : 0.3); }); if (b.t > 0.35) { b.o.forEach(o => { root.remove(o); o.geometry.dispose(); o.material.dispose(); }); bolts.splice(i, 1); } }
    // الطايرين
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i]; f.t += dt; const a = Math.min(1, f.t / f.dur);
      if (f.eye) {
        f.head += (Math.random() - 0.5) * dt * 2; const sp = 6 * dt;
        f.o.position.x += Math.sin(f.head) * sp; f.o.position.z += Math.cos(f.head) * sp; f.o.position.y = ground(f.o.position.x, f.o.position.z);
        f.o.children[0].rotation.y += dt * 6; f.o.children[0].scale.setScalar(0.6 + Math.min(1, f.t) * 0.4 + Math.sin(f.t * 9) * 0.04);
        if (Math.random() < dt * 30) { const ang = Math.random() * 6.28, rr = 1 + Math.random() * 5, hh = Math.random() * 20; spark(tmp.copy(f.o.position).add(tmp2.set(Math.cos(ang) * rr, hh, Math.sin(ang) * rr)), tmp2.set(-Math.sin(ang) * 8, 3, Math.cos(ang) * 8), f.c, 0.7, 0.6); }
        if (t > f.next) { f.next = t + 0.45; boom(f.o.position.clone(), 6, 7, f.c, 0.35); for (let k = 0; k < 3; k++) chunk(f.o.position, 9); }
        if (a >= 1) { root.remove(f.o); f.o.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); flyers.splice(i, 1); }
        continue;
      }
      if (f.dragon) {
        f.segs.forEach((s, k) => { const u = Math.max(0, Math.min(1, a - k * 0.025)); f.curve.getPoint(u, s.position); s.visible = a - k * 0.025 > 0; });
        if (t > f.next && a > 0.15) { f.next = t + 0.16; const p = f.curve.getPoint(a); const g = p.clone(); g.y = ground(g.x, g.z); boom(g, 5, 8, f.c, 0.5); }
        if (Math.random() < dt * 60) spark(f.segs[0].position, tmp2.set((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3), f.c, 1.1, 0.5);
        if (a >= 1) { const p = f.curve.getPoint(1); p.y = ground(p.x, p.z); boom(p, 13, 15, f.c, 1.1); f.segs.forEach(s => { root.remove(s); s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }); flyers.splice(i, 1); }
        continue;
      }
      if (f.house) { const p = tmp.lerpVectors(f.from, f.to, a * a); f.house.m.setMatrixAt(f.house.i, _m.compose(p, f.house.q, f.house.s)); f.house.m.instanceMatrix.needsUpdate = true; }
      else if (f.o) { f.o.position.lerpVectors(f.from, f.to, a * a); f.o.rotation.y += dt * 4; if (Math.random() < dt * 50) spark(f.o.position, tmp2.set((Math.random() - 0.5) * 6, 4, (Math.random() - 0.5) * 6), col(2), 1.4, 0.5); }
      if (a >= 1) { if (f.o) { root.remove(f.o); f.o.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); } flyers.splice(i, 1); f.done?.(); }
    }
    if (S.on && !api.handOn() && !S.vrHands) { // بدون كاميرا: الدائرة على الفأرة
      cur.hidden = !S.cursor.set; if (S.cursor.set) { cur.style.left = (S.cursor.x * innerWidth) + 'px'; cur.style.top = (S.cursor.y * innerHeight) + 'px'; }
    }
  }

  return {
    get on() { return S.on; }, get vrHands() { return S.vrHands; }, get damage() { return S.dmg; },
    setOn, update, handFrame, handLost, repair, cast: doCast, grabStart, grabDrop,
  };
}
