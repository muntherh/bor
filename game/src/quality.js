// جودة تلقائية: تراقب سرعة الإطارات وتخفف الدقة والتأثيرات إذا اللعبة قطّعت
// المستويات: 0 عالي، 1 متوسط، 2 منخفض. والاختيار يتحفظ في المتصفح
const LEVELS = [
  { name: 'عالي', pr: 1.5, bloom: true, shadow: 2048, vr: 1.0 },
  { name: 'متوسط', pr: 1.0, bloom: true, shadow: 1024, vr: 0.9 },
  { name: 'منخفض', pr: 0.75, bloom: false, shadow: 1024, vr: 0.8 },
];
const KEY = 'leaf.quality';

export function initQuality({ renderer, scene, composer, bloom, shadowLight, resize, toast, $ }) {
  const Q = { mode: 'auto', level: 0, times: [], winT: 0, lastDown: -1e9, goodFor: 0, downs: 0, settle: 0, vegT: 0, slowRun: 0 };
  // ظلال الأشجار والعشب (الأشياء المكررة) مكلفة: نطفيها في المتوسط والمنخفض وداخل VR
  function vegShadows(on) {
    scene.traverse(o => {
      if (!o.isInstancedMesh) return;
      if (o.userData.cs0 === undefined) o.userData.cs0 = o.castShadow;
      o.castShadow = on ? o.userData.cs0 : false;
    });
  }
  try { const s = JSON.parse(localStorage.getItem(KEY) || '{}'); if (s.mode) Q.mode = s.mode; if (s.level != null) Q.level = s.level; } catch (e) {}
  if (Q.mode !== 'auto') Q.level = { high: 0, mid: 1, low: 2 }[Q.mode] ?? 0;

  function apply(level, why) {
    Q.level = Math.max(0, Math.min(2, level));
    const L = LEVELS[Q.level], dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pr = L.pr >= 1 ? Math.min(dpr, L.pr) : Math.min(dpr, 1) * L.pr;
    renderer.setPixelRatio(pr);
    composer.setPixelRatio && composer.setPixelRatio(pr);
    if (bloom) bloom.enabled = L.bloom;
    if (shadowLight && shadowLight.shadow.mapSize.x !== L.shadow) {
      shadowLight.shadow.mapSize.set(L.shadow, L.shadow);
      if (shadowLight.shadow.map) { shadowLight.shadow.map.dispose(); shadowLight.shadow.map = null; }
    }
    resize(); Q.vegT = 0;
    Q.slowRun = Q.winT = Q.times.length = 0; Q.settle = 1.5;
    updateBtn();
    if (why) toast(why);
    try { localStorage.setItem(KEY, JSON.stringify({ mode: Q.mode, level: Q.mode === 'auto' ? Q.level : undefined })); } catch (e) {}
  }

  // زر الجودة في شريط اللعب
  const btn = $('qBtn');
  function updateBtn() { if (btn) btn.textContent = '⚙ ' + (Q.mode === 'auto' ? 'تلقائي · ' : '') + LEVELS[Q.level].name; }
  if (btn) btn.addEventListener('click', e => {
    e.stopPropagation();
    const order = ['auto', 'high', 'mid', 'low'], next = order[(order.indexOf(Q.mode) + 1) % order.length];
    Q.mode = next; Q.downs = 0; Q.goodFor = 0;
    apply(next === 'auto' ? Q.level : { high: 0, mid: 1, low: 2 }[next], 'الجودة: ' + (next === 'auto' ? 'تلقائي' : LEVELS[{ high: 0, mid: 1, low: 2 }[next]].name));
  });

  // يُستدعى كل إطار بالوقت الحقيقي بين الإطارات (بالثواني)
  Q.frame = (realDt, inVR, playing = true) => {
    Q.vegT -= realDt; if (Q.vegT <= 0) { Q.vegT = 3; vegShadows(Q.level === 0 && !inVR); }
    if (Q.mode !== 'auto' || inVR || document.hidden || !playing) {
      Q.slowRun = Q.winT = Q.goodFor = Q.times.length = 0;
      return;
    }
    if (Q.settle > 0) { Q.settle -= realDt; return; }
    if (realDt > 0.25) {
      Q.goodFor = 0;
      if (Q.level < 2 && ++Q.slowRun >= 6) {
        Q.lastDown = performance.now() / 1000;
        Q.downs++;
        apply(Q.level + 1, 'خففنا الجودة بسبب التقطّع المستمر');
      }
      return;
    }
    Q.slowRun = 0;
    Q.times.push(realDt); Q.winT += realDt;
    if (Q.winT < 2) return;
    const s = Q.times.slice().sort((a, b) => a - b), med = s[s.length >> 1], fps = 1 / med;
    Q.times.length = 0; Q.winT = 0;
    const now = performance.now() / 1000;
    if (fps < 45 && Q.level < 2) { Q.lastDown = now; Q.downs++; Q.goodFor = 0; apply(Q.level + 1, 'خففنا الجودة عشان اللعبة تصير أسلس'); }
    else if (fps > 58 && Q.level > 0 && Q.downs < 2 && now - Q.lastDown > 20) { Q.goodFor += 2; if (Q.goodFor >= 10) { Q.goodFor = 0; apply(Q.level - 1); } }
    else Q.goodFor = 0;
  };
  Q.vrScale = () => LEVELS[Q.level].vr;
  Q.levels = LEVELS;
  apply(Q.level);
  return Q;
}
