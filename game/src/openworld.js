// العالم المفتوح: دورة اليوم، الطرق والبوابات، والمهام الجانبية من المكاتب
import * as THREE from 'three';
import { DAY_LEN, PHASES, dayState, isNight, phaseOf, ROADS, roadDistance, GATES, DISTRICTS, BELL, QUESTS, startQuest, targets, reach, countdown } from './worldlogic.js';

// يقرّب التوهج من الكاميرا شوي عشان ما يختفي داخل الفانوس نفسه
const lift = m => { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'vec4 nearer=mvPosition;nearer.xyz*=max(.2,1.-.55/length(mvPosition.xyz));vec4 np=projectionMatrix*nearer;gl_Position.z=np.z/np.w*gl_Position.w;\n#include <logdepthbuf_vertex>'); }; return m; };

export function initOpenWorld(api) {
  const { scene, SUN, hemi, key, rimL, bloom, town, wallet, persist, earn, toast, banner, burst, sfx, AR, floor, $ } = api;
  const O = { t: .5, next: 0, glow: null, pools: null, marks: [], lamps: [], u: { sunDir: { value: new THREE.Vector3(-19, 6.2, 13) }, sunCol: { value: new THREE.Color(0xffa04a) }, grade: { value: new THREE.Vector2(1, 0) } } };
  const store = () => { const w = wallet(); w.side ??= { on: null, done: [], seen: [] }; return w.side; };

  // ---------- دورة اليوم ----------
  O.light = () => {
    const d = dayState(O.t);
    SUN.fromArray(d.sun); if (scene.fog) { scene.fog.color.set(d.fog); scene.fog.density = d.density; }
    hemi.color.set(d.sky); hemi.groundColor.set(d.ground); hemi.intensity = d.hemi; key.color.set(d.key); key.intensity = d.power; rimL.intensity = d.rim; bloom.strength = d.bloom;
    O.u.sunDir.value.set(d.sun[0], d.sun[1] * .46, d.sun[2]).normalize(); O.u.sunCol.value.set(d.key); O.u.grade.value.set(d.dusk, d.night);
    const lit = Math.max(d.night, d.dusk * .35);
    if (O.glow) { O.glow.material.opacity = lit * .95; O.pools.material.opacity = lit * .42; O.glow.visible = O.pools.visible = lit > .02; }
  };
  O.skip = () => { const i = (phaseOf(O.t) + 1) % PHASES.length; O.t = PHASES[i][1]; O.light(); api.skipped?.(); toast('الوقت الآن: ' + PHASES[i][0]); };
  O.phase = () => PHASES[phaseOf(O.t)][0];

  // ---------- البناء: كل القطع تدخل دفعات القرية نفسها ----------
  O.clear = t => roadDistance(t.x, t.z) > 3.6 && Math.hypot(t.x - BELL[0], t.z - BELL[1]) > 6;
  O.build = (group, B) => {
    const { box, cyl, rod, put, GB, solid, tree } = B, beam = 0x673628, red = 0xb13128, teal = 0x226672, dark = 0x382932, stone = 0x8d8378, lamp = 0xff8037;
    const at = (x, z, a) => (X, Z) => [x + X * Math.cos(a) + Z * Math.sin(a), z - X * Math.sin(a) + Z * Math.cos(a)];
    for (const [x, z, a, name, note] of GATES) {
      const p = at(x, z, a);
      for (const s of [-1, 1]) {
        const [X, Z] = p(s * 3.7, 0); cyl(red, X, 2.8, Z, .24, 5.6); cyl(dark, X, .4, Z, .36, .8); solid(X, Z, .42);
        const [lx, lz] = p(s * 2.5, .1); rod(lx, 4.6, lz, lx, 3.95, lz, .02, dark); put(GB.sph, lamp, lx, 3.65, lz, .26, .38, .26);
      }
      box(red, x, 4.72, z, 8.6, .26, .34, a); box(beam, x, 5.62, z, 9.6, .36, .6, a); box(teal, x, 5.88, z, 10.2, .16, .86, a);
      for (const s of [1, -1]) { const m = sign(name, note, 3.4, .82); const [X, Z] = p(0, s * .24); m.position.set(X, 5.16, Z); m.rotation.y = a + (s < 0 ? Math.PI : 0); group.add(m); }
    }
    // أعمدة الإنارة كل ١٣ م، يمين ويسار بالتناوب
    for (const r of ROADS) {
      let left = 9, side = 1;
      for (let i = 1; i < r.length; i++) {
        const [a, b] = r[i - 1], dx = r[i][0] - a, dz = r[i][1] - b, L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
        for (; left < L; left += 13, side = -side) {
          const x = a + ux * left - uz * side * 2.9, z = b + uz * left + ux * side * 2.9;
          if (GATES.some(g => Math.hypot(g[0] - x, g[1] - z) < 5) || floor(x, z) > .3 || ROADS.some(q => q !== r && near(q, x, z) < 2.6)) continue;
          cyl(beam, x, 1.6, z, .085, 3.2); cyl(dark, x, .12, z, .2, .24); const X = x + uz * side * .42, Z = z - ux * side * .42; rod(x, 3.1, z, X, 3.1, Z, .035, dark); put(GB.sph, lamp, X, 2.74, Z, .22, .32, .22);
        }
        left -= L;
      }
    }
    // لافتات المفرق
    for (const s of [-1, 1]) {
      const x = s * 8.6, z = 20; cyl(beam, x, 1.6, z, .1, 3.2); solid(x, z, .25);
      [[s > 0 ? 'حي النهر' : 'الحي الغربي', 2.75], [s > 0 ? 'حيّ الجبل' : 'قاعة الصخر', 2.1]].forEach(([n, y]) => {
        box(beam, x + s * .7, y, z, 2.1, .52, .08);
        for (const f of [1, -1]) { const right = s * f > 0, m = sign(right ? n + '  ⟶' : '⟵  ' + n, '', 2, .44, 'ltr'); m.position.set(x + s * .7, y, z + f * .052); m.rotation.y = f > 0 ? 0 : Math.PI; group.add(m); }
      });
    }
    // مظلة الجرس في نهاية الطريق الغربي
    const [bx, bz] = BELL;
    cyl(stone, bx, .12, bz, 3.4, .24); cyl(stone, bx, .3, bz, 2.7, .2);
    for (const u of [-1, 1]) for (const v of [-1, 1]) { cyl(red, bx + u * 1.8, 2.3, bz + v * 1.8, .16, 4.2); solid(bx + u * 1.8, bz + v * 1.8, .3); }
    box(beam, bx, 4.4, bz, 4.4, .24, 4.4); box(teal, bx, 4.72, bz, 5.4, .34, 5.4); box(teal, bx, 5.1, bz, 3.6, .46, 3.6); box(0xe1ad54, bx, 5.6, bz, .5, .6, .5);
    cyl(0xb98a3e, bx, 3.2, bz, .62, 1.15); cyl(0xd9ab55, bx, 2.62, bz, .72, .14); rod(bx, 4.3, bz, bx, 3.8, bz, .05, dark); solid(bx, bz, .8);
    // بستان حول الجرس يخفي طرف الأرض
    let g = 11; const rnd = () => (g = g * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, r = 11 + rnd() * 34, x = bx + Math.cos(a) * r, z = bz + Math.sin(a) * r; if (x < bx + 24) tree(x, z, 5 + rnd() * 8, i % 4 === 0); }
    for (let i = 0; i < 12; i++) { const a = 1.7 + i * .27, r = 7 + rnd() * 2; put(GB.ico, i % 2 ? 0x8a8072 : 0x766d62, bx + Math.cos(a) * r, .1, bz + Math.sin(a) * r, .5 + rnd() * .8, .5 + rnd() * .7, .6 + rnd() * .6, a); }
    // فوانيس إيتاتشي الحجرية
    for (const [x, z] of QUESTS.candle.at) { cyl(stone, x, .14, z, .42, .28); cyl(stone, x, .75, z, .17, 1); box(stone, x, 1.36, z, .62, .16, .62); box(0x4a4038, x, 1.66, z, .42, .44, .42); box(stone, x, 1.98, z, .82, .16, .82); box(stone, x, 2.13, z, .4, .16, .4); solid(x, z, .42); }
    group.add(roads());

    // توهج كل فوانيس القرية: نقطة رسم واحدة، وبقع الضوء على الأرض دفعة واحدة
    const spots = (B.batches.get(GB.sph) || []).map(([m]) => new THREE.Vector3().setFromMatrixPosition(m)), tex = halo();
    const geo = new THREE.BufferGeometry().setFromPoints(spots);
    O.glow = new THREE.Points(geo, lift(new THREE.PointsMaterial({ map: tex, color: 0xffa250, size: 2.3, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
    const low = spots.filter(p => p.y < 4 && floor(p.x, p.z) < .3), flat = new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2), M = new THREE.Matrix4();
    O.pools = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({ map: tex, color: 0xff9244, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), low.length);
    low.forEach((p, i) => O.pools.setMatrixAt(i, M.makeTranslation(p.x, .07, p.z))); O.pools.computeBoundingSphere(); O.pools.renderOrder = 2; group.add(O.glow, O.pools);

    // علامات المهمة
    const ray = new THREE.CylinderGeometry(.55, .75, 26, 18, 1, true).translate(0, 13, 0), gem = new THREE.OctahedronGeometry(.36), fade = beamTex();
    O.ray = new THREE.MeshBasicMaterial({ map: fade, transparent: true, opacity: .24, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); O.gem = new THREE.MeshBasicMaterial({ fog: false });
    for (let i = 0; i < 5; i++) { const g = new THREE.Group(), d = new THREE.Mesh(gem, O.gem); d.position.y = 1.35; g.add(new THREE.Mesh(ray, O.ray), d); g.visible = false; group.add(g); O.marks.push(g); }
    for (const [x, z] of QUESTS.candle.at) { const s = new THREE.Sprite(lift(new THREE.SpriteMaterial({ map: tex, color: 0xffa648, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))); s.position.set(x, 1.66, z); s.scale.setScalar(2.6); s.visible = false; group.add(s); O.lamps.push(s); }
    show();   // الإضاءة تنضبط من townLight بعد ما يتركّب ضباب القرية، عشان ما يتغيّر ضباب الساحة
  };
  const near = (r, x, z) => { let b = 1e9; for (let i = 1; i < r.length; i++) { const [p, q] = r[i - 1], dx = r[i][0] - p, dz = r[i][1] - q, u = Math.max(0, Math.min(1, ((x - p) * dx + (z - q) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(x - p - dx * u, z - q - dz * u)); } return b; };
  function canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
  function sign(name, note, w, h, dir = 'rtl') {
    const H = Math.round(640 * h / w), t = canvas(640, H, c => {
      c.fillStyle = '#3a1c14'; c.fillRect(0, 0, 640, H); c.strokeStyle = '#e0ad50'; c.lineWidth = 7; c.strokeRect(8, 8, 624, H - 16);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = dir; c.fillStyle = '#ffe2a6'; c.font = `bold ${note ? 66 : 78}px Tajawal, Tahoma, Arial`; c.fillText(name, 320, note ? H * .4 : H * .54, 600);
      if (note) { c.fillStyle = '#d9a85c'; c.font = '34px Tajawal, Tahoma, Arial'; c.fillText(note, 320, H * .77, 600); }
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }));
  }
  const halo = () => canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, '#fff'); g.addColorStop(.16, '#fffc'); g.addColorStop(.45, '#fff4'); g.addColorStop(1, '#fff0'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const beamTex = () => canvas(8, 128, c => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#fff0'); g.addColorStop(.7, '#fff8'); g.addColorStop(1, '#fff'); c.fillStyle = g; c.fillRect(0, 0, 8, 128); });
  function roads() {
    const v = [], uv = [], ix = [], W = 2.35; let y = .024;
    for (const r of ROADS) {
      let run = 0; const base = v.length / 3; y += .004;
      r.forEach(([x, z], i) => {
        const a = r[i - 1] || r[i], b = r[i + 1] || r[i], n = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
        const d1 = i ? n(a, r[i]) : n(r[i], b), d2 = i < r.length - 1 ? n(r[i], b) : d1; let tx = d1[0] + d2[0], tz = d1[1] + d2[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
        const w = W / Math.max(.5, tx * d1[0] + tz * d1[1]); if (i) run += Math.hypot(x - a[0], z - a[1]);
        v.push(x - tz * w, y, z + tx * w, x + tz * w, y, z - tx * w); uv.push(0, run / 4.7, 1, run / 4.7);
        if (i) { const k = base + i * 2; ix.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    const t = canvas(512, 512, c => {
      c.fillStyle = '#a9855c'; c.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 12; j++) for (let i = -1; i < 7; i++) { const h = 512 / 12, x = i * 86 + (j % 2) * 43 + rnd() * 6, q = 186 + rnd() * 34 | 0; c.fillStyle = `rgb(${q},${q * .86 | 0},${q * .67 | 0})`; c.beginPath(); c.roundRect(x + 3, j * h + 3, 78, h - 6, 9); c.fill(); }
      for (let i = 0; i < 5000; i++) { c.fillStyle = rnd() < .5 ? '#fff1' : '#4a2c1c1c'; c.fillRect(rnd() * 512, rnd() * 512, 2, 2); }
      c.globalCompositeOperation = 'destination-in'; const m = c.createLinearGradient(0, 0, 512, 0); m.addColorStop(0, '#0000'); m.addColorStop(.12, '#000'); m.addColorStop(.88, '#000'); m.addColorStop(1, '#0000'); c.fillStyle = m; c.fillRect(0, 0, 512, 512);
    }); t.wrapT = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, side: 2 })); mesh.receiveShadow = true; mesh.renderOrder = 1; return mesh;
  }

  // ---------- المهام الجانبية ----------
  function show() {
    const s = store(), q = s.on && QUESTS[s.on.id], ok = q && (!q.night || isNight(O.t)), list = ok ? targets(s.on) : [];
    O.marks.forEach((m, i) => { const k = list[i]; m.visible = k != null; if (m.visible) { const [x, z] = q.at[k]; m.position.set(x, floor(x, z), z); m.userData.k = k; } });
    if (q) { O.ray.color.set(q.color); O.gem.color.set(q.color).lerp(new THREE.Color(0xffffff), .35); }
    O.lamps.forEach((l, i) => l.visible = s.done.includes('candle') || s.on?.id === 'candle' && s.on.got.includes(i));
    text();
  }
  function text() {
    const s = store().on, q = s && QUESTS[s.id], el = $('sideL'); if (!el) return;
    const line = !q ? '' : q.name + '  •  ' + AR(s.got.length) + ' / ' + AR(q.at.length) + (s.left != null ? '  •  ' + AR(Math.ceil(s.left)) + ' ث' : q.night && !isNight(O.t) ? '  •  انتظر الليل' : ''); if (el.textContent !== line) el.textContent = line;
  }
  O.quest = k => {                             // تناديها المكاتب وقت الكلام
    const s = store(), q = QUESTS[k]; if (!q) return null;
    if (s.on?.id === k) return { lines: ['«' + q.name + '»: باقي ' + AR(q.at.length - s.on.got.length) + '. اتبع أعمدة الضوء.'] };
    if (s.done.includes(k)) return O.said === k ? null : (O.said = k, { lines: [q.thanks] });
    if (s.on) return null;
    return { lines: q.offer, onEnd: () => { s.on = startQuest(k); persist(); show(); O.stale = true; banner('مهمة: ' + q.name, 'المكافأة ' + AR(q.pay) + ' ريو', 'gold'); } };
  };
  O.cancel = () => { store().on = null; persist(); show(); toast('ألغيت المهمة'); };
  O.active = () => { const s = store().on; return s && { ...QUESTS[s.id], got: s.got.length }; };
  O.entries = (shut, panel, book) => {
    const s = store(), q = O.active();
    return [['الوقت: ' + O.phase(), 'اضغط للانتقال للوقت التالي', O.skip],
      [q ? 'المهمة: ' + q.name : 'المهام الجانبية', q ? AR(q.got) + ' من ' + AR(q.at.length) : AR(s.done.length) + ' من ' + AR(5) + ' مكتملة', () => panel('المهام الجانبية', 'كلّم صاحب كل مكتب عشان تبدأ مهمته. مهمة وحدة في كل مرة.', [
        ...Object.entries(QUESTS).map(([k, v]) => [(s.done.includes(k) ? '✓  ' : '') + v.name, v.by + '  •  ' + (s.on?.id === k ? 'جارية' : s.done.includes(k) ? 'مكتملة' : AR(v.pay) + ' ريو'), () => api.visit(k)]),
        ...(q ? [['إلغاء المهمة الحالية', q.name, O.cancel]] : []), ['رجوع', 'الرحلات', book]])]];
  };
  // هدف البوصلة
  O.goal = p => { let best = null, d = 1e9; for (const m of O.marks) if (m.visible) { const k = Math.hypot(m.position.x - p.x, m.position.z - p.z); if (k < d) { d = k; best = m; } } return best && { p: best.position, d }; };

  let was = null, clock = 0;
  O.tick = (dt, p, y, T, calm) => {
    O.t = (O.t + dt / DAY_LEN) % 1; O.next -= dt;
    if (O.next <= 0 && calm) { O.next = .2; O.light(); const n = isNight(O.t); if (n !== was) { was = n; show(); } }
    if (O.stale) { O.stale = false; show(); }          // ارتفاع الأسطح ما ينعرف إلا بعد الخروج من المكتب
    const s = store();
    for (const [k, name, hit] of DISTRICTS) if (!s.seen.includes(k) && hit(p.x, p.z)) { s.seen.push(k); earn(15); banner('اكتشفت ' + name, AR(s.seen.length) + ' من ' + AR(DISTRICTS.length) + ' أحياء', 'gold'); }
    if (!s.on) return;
    const q = QUESTS[s.on.id];
    if (countdown(s.on, dt)) { persist(); show(); toast('خلص الوقت! ارجع لأول علامة'); sfx('tick'); return; }
    clock -= dt; if (clock <= 0) { clock = .25; text(); }
    for (const m of O.marks) {
      if (!m.visible) continue; m.children[1].rotation.y = T * 1.8; m.children[1].position.y = 1.35 + .12 * Math.sin(T * 2.6);
      if (Math.hypot(m.position.x - p.x, m.position.z - p.z) > 1.9 || Math.abs(m.position.y - y) > 1.5) continue;
      const r = reach(s.on, m.userData.k); if (!r) continue;
      burst(m.position.clone().setY(m.position.y + 1.2), 36, q.color, 3.4, .8); sfx('charge');
      if (r === 'step') { toast(q.step + '  •  ' + AR(s.on.got.length) + ' من ' + AR(q.at.length)); persist(); show(); return; }
      const id = s.on.id; s.on = null; s.done.push(id); O.said = null; earn(q.pay); show(); banner('اكتملت: ' + q.name, '+' + AR(q.pay) + ' ريو من ' + q.by, 'gold');
      if (s.done.length === 5) setTimeout(() => { earn(500); banner('حارس العالم المفتوح', 'أنهيت مهام المكاتب الخمسة  •  +' + AR(500) + ' ريو', 'gold'); }, 3800);
      return;
    }
  };
  return O;
}
