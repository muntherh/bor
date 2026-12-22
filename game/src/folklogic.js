// أهل القرية: البيانات والحركة والكلام، بدون three عشان ينفحص من tests/check.mjs
// الأنواع: 0 رجل بدشداشة وكمة، 1 شايب بمصر وعصا، 2 امرأة بشيلة، 3 عامل بقبعة خوص، 4 طفل
export const ROUTES = {
  market: { path: [[0, 9], [0, -47]], lane: 1.5, speed: 1.05, area: 'market' },
  east: { path: [[24, 17.4], [50, 17.6], [54.9, 12.5], [54.9, -4], [100, -4]], lane: 1.1, speed: 1.15, area: 'river' },
  eastN: { path: [[54.9, -10], [54.9, -84]], lane: 1.1, speed: 1.1, area: 'river' },
  west: { path: [[-24, 17.4], [-50, 17.6], [-54.9, 12.5], [-54.9, -4], [-136, -4]], lane: 1.1, speed: 1.15, area: 'west' },
  westN: { path: [[-54.8, -10], [-54.6, -64]], lane: 1.1, speed: 1.1, area: 'west' },
  gate: { path: [[0, 27], [0, 62]], lane: 1.4, speed: 1.1, area: 'gate' },
  kidsE: { ring: [77, 5, 4], speed: 2.5, area: 'river' }, kidsW: { ring: [-77, 5, 4], speed: 2.5, area: 'west' }, kidsC: { ring: [0, -.5, 5], speed: 2.4, area: 'market' }
};
// حلقة مغلقة: رايح على يمين الطريق وراجع على الجهة الثانية، فما يصطدمون ببعض
export function loopOf(r) {
  if (r.ring) { const [x, z, R] = r.ring; return Array.from({ length: 20 }, (_, i) => [x + R * Math.cos(i * Math.PI / 10), z + R * Math.sin(i * Math.PI / 10)]); }
  const side = pts => pts.map(([x, z], i) => {
    const a = pts[i - 1] || pts[i], b = pts[i + 1] || pts[i], n = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
    const d1 = i ? n(a, pts[i]) : n(pts[i], b), d2 = i < pts.length - 1 ? n(pts[i], b) : d1; let tx = d1[0] + d2[0], tz = d1[1] + d2[1]; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    const w = r.lane / Math.max(.5, tx * d1[0] + tz * d1[1]); return [x - tz * w, z + tx * w];
  });
  return [...side(r.path), ...side([...r.path].reverse())];
}
export const lengthOf = L => L.reduce((s, p, i) => s + Math.hypot(L[(i + 1) % L.length][0] - p[0], L[(i + 1) % L.length][1] - p[1]), 0);
export function along(L, s) {
  s = ((s % lengthOf(L)) + lengthOf(L)) % lengthOf(L);
  for (let i = 0; ; i = (i + 1) % L.length) { const a = L[i], b = L[(i + 1) % L.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= d) return { x: a[0] + (b[0] - a[0]) * s / d, z: a[1] + (b[1] - a[1]) * s / d, to: Math.atan2(b[0] - a[0], b[1] - a[1]) }; s -= d; }
}
// [الاسم، النوع، المسار، يسهر بالليل؟]
const WALK = [
  ['سالم', 0, 'market', 1], ['زوينة', 2, 'market', 0], ['خلفان', 3, 'market', 0], ['شيخة', 2, 'market', 1], ['العم مسعود', 1, 'market', 0], ['ناصر', 0, 'market', 0],
  ['حمد', 0, 'east', 1], ['مريم', 2, 'east', 0], ['سعيد', 3, 'east', 0], ['ثريا', 2, 'east', 0], ['بدر', 0, 'east', 0],
  ['العم سيف', 1, 'eastN', 0], ['موزة', 2, 'eastN', 0], ['هلال', 0, 'eastN', 1],
  ['راشد', 0, 'west', 1], ['بثينة', 2, 'west', 0], ['جمعة', 3, 'west', 0], ['عزة', 2, 'west', 0], ['يعقوب', 0, 'west', 0],
  ['العم حمود', 1, 'westN', 0], ['نوال', 2, 'westN', 0], ['قيس', 0, 'westN', 1],
  ['إبراهيم', 3, 'gate', 0], ['منى', 2, 'gate', 0], ['طلال', 0, 'gate', 1],
  ['سيف', 0, 'market', 1], ['رحمة', 2, 'market', 0], ['خالد', 3, 'market', 0], ['العم صالح', 1, 'market', 0],
  ['أحلام', 2, 'east', 1], ['مازن', 3, 'east', 0], ['العم هلال', 1, 'east', 0], ['نوف', 2, 'east', 0], ['خميس', 0, 'east', 0],
  ['أسماء', 2, 'west', 1], ['عمر', 0, 'west', 0], ['العم ناصر', 1, 'west', 0], ['بشرى', 2, 'west', 0], ['سالم', 3, 'west', 0],
  ['زهرة', 2, 'eastN', 0], ['عادل', 3, 'eastN', 0], ['وضحى', 2, 'westN', 0], ['منذر', 3, 'westN', 0],
  ['فهد', 4, 'kidsE', 0], ['ريم', 4, 'kidsE', 0], ['سلطان', 4, 'kidsE', 0], ['أحمد', 4, 'kidsW', 0], ['سارة', 4, 'kidsW', 0], ['وليد', 4, 'kidsW', 0], ['يزن', 4, 'kidsC', 0], ['لمى', 4, 'kidsC', 0]
];
// واقفين: [الاسم، النوع، x، z، يطالع x، z، المنطقة، يسهر]
const STAND = [
  ['أم خالد', 2, 5.4, -19.4, 3, -18.4, 'stall', 0], ['عبدالله', 3, 5.4, -31.4, 3, -30.4, 'stall', 1], ['أم ياسر', 2, -5.4, -31.4, -3, -30.4, 'stall', 0], ['مبارك', 0, -5.4, -43.4, -3, -42.4, 'stall', 1],
  ['العم علي', 1, 68.6, 1.6, 70, 2.2, 'river', 1], ['العم خميس', 1, 71.2, 1.4, 70, 2.2, 'river', 1], ['سليمان', 0, 70, 3.6, 70, 2.2, 'river', 0],
  ['العم ربيع', 1, -68.6, 1.6, -70, 2.2, 'west', 1], ['جوخة', 2, -71.2, 1.4, -70, 2.2, 'west', 0], ['عائشة', 2, -70, 3.6, -70, 2.2, 'west', 0],
  ['محمد', 0, 4.4, 33, 5.4, 33.8, 'gate', 1], ['يوسف', 3, 6.4, 34.4, 5.4, 33.8, 'gate', 0],
  ['العم سرحان', 1, -141.6, -2, -147, -4, 'bell', 1], ['أمل', 2, -141.4, -6, -147, -4, 'bell', 0],
  ['غانم', 0, 106.4, -7.6, 107.2, -9, 'river', 0], ['لطيفة', 2, 108.2, -9.8, 107.2, -9, 'river', 0]
];
export function makeFolk() {
  const list = [], loops = {};
  for (const [k, r] of Object.entries(ROUTES)) loops[k] = { L: loopOf(r), mates: WALK.filter(w => w[2] === k).length, n: 0 };
  for (const [name, type, route, late] of WALK) { const l = loops[route], len = lengthOf(l.L), kid = type === 4, s = kid ? l.n++ * 3.1 : l.n++ * len / l.mates + 3; list.push({ name, type, route, late, area: ROUTES[route].area, loop: l.L, len, s, v: 0, speed: ROUTES[route].speed, wait: 0 }); }
  for (const [name, type, x, z, X, Z, area, late] of STAND) list.push({ name, type, x, z, area, late, home: Math.atan2(X - x, Z - z), stand: 1 });
  list.forEach((p, i) => { p.id = i; p.phase = i * 1.7; p.v = p.stride = p.wave = p.look = 0; p.on = true; if (p.loop) { const a = along(p.loop, p.s); p.x = a.x; p.z = a.z; p.yaw = a.to; } else p.yaw = p.home; });
  return list;
}
export const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
// خطوة وحدة: يمشي، ينتظر اللي قدامه، ويوقف لك إذا قربت منه
export function stepFolk(p, all, dt, T, me, talking) {
  const dx = me.x - p.x, dz = me.z - p.z, d = me.up ? 99 : Math.hypot(dx, dz), face = Math.atan2(dx, dz);
  let want = 0, yaw = p.home, wave = 0;
  if (p.loop) {
    const a = along(p.loop, p.s), ahead = Math.cos(face - a.to) > -.2; yaw = a.to; want = p.speed;
    if (p.wait > 0) { p.wait -= dt; want = 0; } else if (p.type !== 4 && Math.sin(T * .13 + p.id * 2.4) > .9995) p.wait = 2.5;
    if (d < 1.5 && ahead || d < .8) want = 0;
    for (const o of all) if (o !== p && o.on && o.route === p.route) { const gap = ((o.s - p.s) % p.len + p.len) % p.len; if (gap < (p.type === 4 ? 1.7 : 1.3)) want = Math.min(want, gap < 1 ? 0 : o.v); }
  } else { const say = Math.sin(T * .55 + p.id * 2.1); wave = say > .1 ? .28 + .14 * Math.sin(T * 3.1 + p.id) : 0; }
  if (talking) { want = 0; wave = .3 + .18 * Math.sin(T * 3.4); }
  if (d < 3 && (want === 0 || p.stand)) { yaw = face; if (!talking && d < 2.4) wave = .85; }
  p.v += (want - p.v) * Math.min(1, dt * 5); if (p.v < .02 && !want) p.v = 0;
  if (p.loop && p.v) { p.s = (p.s + p.v * dt) % p.len; const a = along(p.loop, p.s); p.x = a.x; p.z = a.z; }
  p.yaw = turn(p.yaw, yaw, dt * 5); p.phase += p.v * dt * (p.type === 4 ? 5.2 : 4.4);
  p.stride += (Math.min(1, p.v / 1.1) - p.stride) * Math.min(1, dt * 7); p.wave += (wave - p.wave) * Math.min(1, dt * 5);
  const look = d < 7 ? Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw)) : .25 * Math.sin(T * .4 + p.id * 3); p.look += ((Math.abs(look) > 1.6 ? 0 : Math.max(-.9, Math.min(.9, look))) - p.look) * Math.min(1, dt * 4);
}
// الليل: أغلبهم يروحون بيوتهم، والأطفال كلهم
export const awake = (p, t) => p.type === 4 ? t > .08 && t < .56 : p.late || t > .03 && t < .64;

const TALK = {
  market: ['السوق اليوم حركته زينة. مر على البسطات قبل لا تخلص.', 'إذا ضيّعت دربك، امش مع الفوانيس.', 'من فوق السطوح القرية غير. بس انتبه وأنت نازل!'],
  stall: ['تفضّل! الرمان وصل الصبح من المزارع.', 'ذوق أول، والسعر علينا.', 'زبون اليوم ضيف، وزبون باكر واحد من الأهل.'],
  river: ['هواء النهر يرد الروح. اجلس شوي وارتاح.', 'الطريق الجديد قرّب البلدة القديمة. كنا نلف حول النهر كله.', 'بيتنا آخر الصف. حياك على القهوة في أي وقت.'],
  west: ['الحي الغربي هادي، وهذا أحلى ما فيه.', 'امش لآخر الطريق وبتشوف مظلة الجرس.', 'زرعنا الشجر حول الجرس شجرة شجرة.'],
  gate: ['حيّاك الله في القرية. الساحة قدامك على طول.', 'البوابة ما تتسكر في وجه ضيف.', 'اقرأ اللافتات عند السور، تدلك على كل حي.'],
  bell: ['نجي هنا كل يوم نسمع الهدوء.', 'الجرس قديم، أقدم مني ومن جدي.'],
  old: ['من هنا تشوف القرية كلها. خذ نفس وتأمل.', 'البيوت القديمة لها كلام، بس تحتاج أحد يسمع.'],
  mountain: ['وصلت لين هنا؟ ما شاء الله عليك.', 'هواء الجبل بارد. لا تطوّل بدون شال.']
};
const KID = ['ما بتقدر تلحقني!', 'أنا بصير أقوى واحد في القرية!', 'أمي قالت ارجع قبل المغرب… باقي شوي.'];
const DONE = { maple: 'أنت اللي وصّلت اللفائف؟ ما قصّرت!', rain: 'من يوم ما مرّت الدورية وإحنا ننام مرتاحين.', candle: 'فوانيس الطريق رجعت تنوّر. الله ينوّر دربك.', rock: 'شفتك تركض من قاعة الصخر! ما لحقت أرمش.', white: 'يقولون أحد كان ينط فوق السطوح يجمع نجوم… أنت؟' };
const HINT = { maple: 'سمعت ناروتو يدوّر أحد يوصّل لفائف.', rain: 'ساسكي في مرصد المطر يبغى أحد يمر على نقاط الحراسة بالليل.', candle: 'فوانيس الحجر طافية. إيتاتشي في غرفة الشموع مهتم بها.', rock: 'مادارا يتحدى الناس في سباق من قاعة الصخر.', white: 'غوجو ضيّع شي فوق السطوح، ولا يعترف!' };
export function linesFor(p, t, side = { done: [], on: null }) {
  const n = p.talks = (p.talks ?? -1) + 1, night = t >= .6 && t < .97, hello = p.type === 4 ? 'هلا!' : night ? 'مساك الله بالخير.' : t < .3 || t >= .97 ? 'صباح الخير.' : 'هلا والله.';
  if (p.type === 4) return [hello, KID[(n + p.id) % KID.length]];
  const own = TALK[p.area], out = [hello, own[(n + p.id) % own.length]];
  if (n % 2) return night ? [hello, 'تأخر الوقت. الفوانيس تكفيك، بس خلك على الطريق.'] : out;
  const done = side.done, open = Object.keys(HINT).filter(k => !done.includes(k) && side.on?.id !== k);
  if (done.length && (p.id % 2 || !open.length)) out.push(DONE[done[p.id % done.length]]); else if (open.length) out.push(HINT[open[p.id % open.length]]);
  return out;
}
