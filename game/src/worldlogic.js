// بيانات ومنطق العالم المفتوح بدون أي اعتماد على three، عشان ينفحص من tests/check.mjs
export const DAY_LEN = 16 * 60;            // ثانية لليوم الكامل
export const PHASES = [['الفجر', 0], ['النهار', .2], ['الغروب', .5], ['الليل', .66]];
// t, fog, كثافة, سماء, أرض, شدة, شمس, شدتها, اتجاهها, حافة, توهج, غروب, ليل
const KEYS = [
  [0, 0xf0bfae, .0042, 0xffd8cf, 0x6f6a90, 1.28, 0xffbf9c, 2.4, [17, 10, 13], .6, .22, .8, .12],
  [.16, 0xcfe0e8, .0028, 0xe8f2ff, 0x8a8262, 1.5, 0xfff0d2, 3.3, [9, 20, 11], .4, .15, 0, 0],
  [.38, 0xcfe0e8, .0028, 0xe8f2ff, 0x8a8262, 1.5, 0xfff0d2, 3.3, [-9, 20, 11], .4, .15, 0, 0],
  [.5, 0xf2b48c, .0036, 0xffdcc0, 0x77608c, 1.42, 0xffb066, 3.1, [-19, 13.5, 13], .62, .22, 1, 0],
  [.58, 0x5a4470, .0048, 0xb49ddc, 0x3c3462, 1, 0xd08fb0, 1.45, [-19, 9, 13], .9, .32, .75, .55],
  [.64, 0x101a38, .0062, 0x7f9bea, 0x232a50, .74, 0xa9c2ff, 1.05, [13, 17, 11], 1.1, .42, 0, 1],
  [.92, 0x101a38, .0062, 0x7f9bea, 0x232a50, .74, 0xa9c2ff, 1.05, [13, 17, 11], 1.1, .42, 0, 1]
];
const mix = (a, b, k) => a + (b - a) * k;
const hue = (a, b, k) => [16, 8, 0].reduce((n, s) => n | Math.round(mix(a >> s & 255, b >> s & 255, k)) << s, 0);
export function dayState(t) {
  t = ((t % 1) + 1) % 1; let i = KEYS.length - 1; while (KEYS[i][0] > t) i--;
  const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], end = b[0] || 1, u = (t - a[0]) / (end - a[0]), k = u * u * (3 - 2 * u), n = j => mix(a[j], b[j], k), c = j => hue(a[j], b[j], k);
  return { fog: c(1), density: n(2), sky: c(3), ground: c(4), hemi: n(5), key: c(6), power: n(7), sun: a[8].map((v, j) => mix(v, b[8][j], k)), rim: n(9), bloom: n(10), dusk: n(11), night: n(12) };
}
export const isNight = t => t >= .58 && t < .95;
export const phaseOf = t => PHASES.findLastIndex(p => t >= p[1] - (p[1] ? .06 : 0));

export const ROADS = [
  [[5, 16], [16, 17.6], [50, 17.6], [54.9, 12.5], [54.9, -4], [100, -4], [118, -1]],
  [[-5, 16], [-16, 17.6], [-50, 17.6], [-54.9, 12.5], [-54.9, -4], [-146, -4]],
  [[54.9, -4], [54.9, -97]],
  [[-54.9, -4], [-54.4, -83.5]]
];
export function roadDistance(x, z) {
  let best = 1e9;
  for (const r of ROADS) for (let i = 1; i < r.length; i++) {
    const [a, b] = r[i - 1], dx = r[i][0] - a, dz = r[i][1] - b, u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - a - dx * u, z - b - dz * u));
  }
  return best;
}
// x, z, زاوية الطريق, الاسم, سطر صغير
export const GATES = [
  [60.5, -4, Math.PI / 2, 'حي النهر', 'الطريق الشرقي'], [-60.5, -4, Math.PI / 2, 'الحي الغربي', 'طريق الجرس'],
  [110, -2.3, Math.PI / 2, 'البلدة القديمة', 'فوق الأسطح'], [54.9, -90, 0, 'حيّ الجبل', 'طريق الجبل'], [-54.6, -70, 0, 'درب الصخر', 'إلى قاعة الصخر']
];
export const DISTRICTS = [
  ['river', 'حي النهر', (x, z) => x > 62 && x < 112 && z > -96], ['west', 'الحي الغربي', (x, z) => x < -62 && z > -96],
  ['old', 'البلدة القديمة', x => x > 118], ['mountain', 'حيّ الجبل', (x, z) => x < 110 && z < -98], ['rock', 'درب الصخر', (x, z) => Math.abs(x + 54.5) < 6 && z < -72 && z > -96]
];
export const BELL = [-147, -4];
export const QUESTS = {
  maple: { name: 'لفائف الجيران', by: 'ناروتو', pay: 120, color: 0xffa23a, at: [[64, 6.4], [87, -16.8], [-87, 6.4]],
    offer: ['عندي ثلاث لفائف لأهل الأحياء، والطريق صار مفتوح.', 'وصّلها لبيوت حي النهر والحي الغربي. اتبع أعمدة الضوء.'], step: 'سلّمت اللفافة', thanks: 'الجيران وصلتهم اللفائف. تعبك ما يضيع!' },
  rain: { name: 'دورية الليل', by: 'ساسكي', pay: 160, color: 0x6f9bff, night: true, at: [[0, 40], [54.9, -46], [-54.9, -40], [-100, -4]],
    offer: ['البوابة هادية، بس الهدوء ما يكفي. أبغى أحد يمر على نقاط الحراسة.', 'الدورية بالليل فقط. إذا ما تحب تنتظر، غيّر الوقت من قائمة الرحلات.'], step: 'النقطة آمنة', thanks: 'مرّيت على كل النقاط. شغل نظيف.' },
  candle: { name: 'فوانيس الطريق', by: 'إيتاتشي', pay: 140, color: 0xffc56a, lamps: true, at: [[22, 14.9], [44, 14.9], [-22, 14.9], [-44, 14.9], [-100, -7]],
    offer: ['خمسة فوانيس حجرية على الطريق انطفت من زمان.', 'أشعلها وحدة وحدة. اللي يمشي بعدك بيشوف دربه.'], step: 'اشتعل الفانوس', thanks: 'شفت النور من هنا. شكرًا لك.' },
  rock: { name: 'سباق الصخر', by: 'مادارا', pay: 180, color: 0xff5a3a, time: 45, at: [[-54.4, -76], [-54.9, -40], [-54.9, -4], [-30, 17.6], [0, 14]],
    offer: ['من باب قاعتي إلى ساحة القرية. خمس وأربعون ثانية، لا أكثر.', 'الوقت يبدأ من أول علامة. إذا تأخرت، ارجع لأولها.'], step: 'علامة', thanks: 'أسرع مما توقعت. لا تتعوّد على مدحي.' },
  white: { name: 'نجوم الأسطح', by: 'غوجو', pay: 200, color: 0x8fdcff, roof: true, at: [[-15, -2], [12.82, -11], [10, -32], [-10, -44], [0, -68]],
    offer: ['نسيت خمس نجوم فوق الأسطح. لا تسأل كيف.', 'واجه المبنى واضغط زر الصعود. وإذا طحت، قول إنها خطة.'], step: 'التقطت نجمة', thanks: 'كلها رجعت! كنت أعرف مكانها طبعًا، بس حبيت أختبرك.' }
};
// الحالة: { id, got:[...], left } وتنحفظ مع المحفظة
export const startQuest = id => ({ id, got: [], left: null });
export function targets(s) {
  const q = QUESTS[s.id], all = q.at.map((_, i) => i).filter(i => !s.got.includes(i));
  return q.time ? all.slice(0, 1) : all;
}
export function reach(s, i) {               // 'done' | 'step' | null
  const q = QUESTS[s.id]; if (!targets(s).includes(i)) return null;
  s.got.push(i); if (q.time && s.got.length === 1) s.left = q.time;
  return s.got.length === q.at.length ? 'done' : 'step';
}
export function countdown(s, dt) {          // true لو خلص الوقت
  if (s.left == null) return false; s.left -= dt; if (s.left > 0) return false; s.got = []; s.left = null; return true;
}
