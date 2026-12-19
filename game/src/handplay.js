// تحكم اليد بالكاميرا: إشارات اليد تطلق الضربات والتقنيات (الحركة تبقى على الكيبورد أو يد التحكم)
// ما نعرض صورة الكاميرا أبداً، بس اسم الإشارة
import { startHands, pose, openCamera, IOS } from './handtrack.js';

export const HAND_MOVES = [
  ['✊', 'قبضة ودزّها قدام', 'ضربة (كررها للكومبو)'],
  ['✊', 'قبضة واسحبها جنب بسرعة', 'ضربة ثقيلة'],
  ['✊', 'قبضة وارفعها فوق بسرعة', 'دوران'],
  ['🖐', 'كف مفتوح ثابت', 'صد'],
  ['🖐', 'كف مفتوح ودزّه قدام', 'كرة طاقة'],
  ['🖐', 'كف مفتوح وارفعه فوق بسرعة', 'قفز'],
  ['☝️', 'إصبع واحد ثابت', 'تقنية ١'],
  ['✌️', 'إصبعين ثابتين', 'تقنية ٢'],
  ['🤟', 'ثلاث أصابع ثابتة', 'تقنية ٣'],
  ['🤏', 'قرصة ثابتة', 'تقنية ٤'],
  ['👍', 'إبهام فوق ثابت', 'النهائية'],
];
const POSE_AR = { none: 'وريني يدك', fist: '✊ قبضة', open: '🖐 كف', v: '✌️ إصبعين', point: '☝️ إصبع', three: '🤟 ثلاث', pinch: '🤏 قرصة', thumb: '👍 إبهام' };
const HOLD = { point: [0, 0.42], v: [1, 0.42], three: [2, 0.45], pinch: [3, 0.45], thumb: ['ult', 0.6] };

export function initHandControl(api) {
  const { G, $, toast, startAttack, slotTech, startUlt, jump, canAct, onDialog } = api;
  const btn = $('handBtn'), chip = $('handChip'), help = $('handHelp');
  help.querySelector('ul').innerHTML = HAND_MOVES.map(m => `<li><span>${m[0]}</span><b>${m[2]}</b><small>${m[1]}</small></li>`).join('');
  // الفيديو لازم يكون داخل الصفحة (مخفي) عشان سفاري في الآيفون يعطينا الصور
  const video = document.createElement('video'); video.playsInline = true; video.muted = true;
  video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('aria-hidden', 'true');
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;z-index:-1';
  document.body.appendChild(video);
  const H = { on: false, busy: false, hl: null, lastT: -1, hist: [], stable: 'none', cand: 'none', candT: 0, since: 0, fired: false, cool: 0, sm: null, lost: 0 };
  const now = () => performance.now() / 1000;
  const say = (t, cls) => { chip.textContent = t; chip.className = cls || ''; };

  function stop() {
    H.on = false; G.blockHeld = false;
    const s = video.srcObject; if (s) s.getTracks().forEach(t => t.stop()); video.srcObject = null;
    btn.classList.remove('on'); btn.textContent = '✋ تحكم اليد'; chip.hidden = true; help.hidden = true;
    document.body.classList.remove('handon');
  }
  async function start() {
    if (H.busy) return; H.busy = true; chip.hidden = false; say('نجهّز الكاميرا…');
    try {
      if (!H.hl) H.hl = await startHands(video, t => say(t));
      else await openCamera(video);
      H.on = true; btn.classList.add('on'); btn.textContent = '✋ اليد شغّالة'; document.body.classList.add('handon');
      help.hidden = false; clearTimeout(H.ht); H.ht = setTimeout(() => { help.hidden = true; }, 14000);
      say(POSE_AR.none); toast('تحكم اليد شغّال: الحركة بالكيبورد أو يد التحكم، والضرب بيدك');
    } catch (e) {
      stop();
      toast(e.message === 'nomodel' ? 'ما قدرنا نحمّل نموذج تتبع اليد، تأكد من الإنترنت وجرّب مرة ثانية'
        : e.name === 'NotAllowedError' ? (IOS ? 'الكاميرا مرفوضة: افتح الإعدادات ← تطبيقات ← سفاري ← الكاميرا واختر «اسأل» أو «سماح»، وبعدها حدّث الصفحة' : 'الكاميرا مرفوضة: اسمح لها من المتصفح')
        : e.name === 'NoCamera' ? 'هذا المتصفح ما يسمح بالكاميرا. افتح الرابط في سفاري نفسه (مو من داخل تطبيق ثاني)'
        : e.name === 'NotReadableError' ? 'الكاميرا مشغولة في تطبيق ثاني، سكّره وجرّب'
        : 'ما قدرنا نشغّل الكاميرا (' + (e.name || e.message) + ')');
    }
    H.busy = false;
  }
  btn.addEventListener('click', e => { e.stopPropagation(); H.on ? stop() : start(); });
  btn.addEventListener('pointerup', e => e.stopPropagation());
  $('handHelpBtn')?.addEventListener('click', () => { help.hidden = !help.hidden; });

  // تنفيذ الحركة مرة وحدة مع فترة تهدئة قصيرة
  function fire(what, label, t = now()) { if (t < H.cool) return; H.cool = t + 0.3;
    if (onDialog()) return;
    if (!canAct()) return;
    if (what === 'punch' || what === 'kick' || what === 'flip' || what === 'blast') startAttack(what);
    else if (what === 'jump') jump();
    else if (what === 'ult') startUlt();
    else slotTech(what);
    say(label, 'hit'); clearTimeout(H.st); H.st = setTimeout(() => say(POSE_AR[H.stable] || POSE_AR.none), 650);
  }

  function frame(L, t = now()) {
    // وضع قبضة العاصفة: الإشارات تروح للقوى بدل الضرب
    const storm = api.storm?.(); if (storm?.on) { G.blockHeld = false; storm.handFrame(L, t); return; }
    // تنعيم بسيط
    if (!H.sm) H.sm = L.map(p => ({ ...p }));
    else for (let i = 0; i < 21; i++) { const a = H.sm[i], b = L[i]; a.x += (b.x - a.x) * 0.6; a.y += (b.y - a.y) * 0.6; a.z += (b.z - a.z) * 0.6; }
    const P = pose(H.sm), cx = H.sm[9].x, cy = H.sm[9].y;
    H.hist.push({ t, s: P.size, x: cx, y: cy, p: P.p }); while (H.hist.length && t - H.hist[0].t > 0.35) H.hist.shift();
    // ثبات الشكل: لازم يتكرر شوي قبل ما نعتمده
    if (P.p !== H.cand) { H.cand = P.p; H.candT = t; }
    if (H.cand !== H.stable && t - H.candT > 0.08) { H.stable = H.cand; H.since = t; H.fired = false; say(POSE_AR[H.stable] || POSE_AR.none); }
    const st = H.stable, h0 = H.hist[0];
    const grow = h0 ? P.size / h0.s : 1, dx = h0 ? cx - h0.x : 0, dy = h0 ? cy - h0.y : 0;
    const moving = Math.hypot(dx, dy) > 0.05 || grow > 1.08 || grow < 0.92;
    // حركات بالقبضة
    if (st === 'fist' || (st === 'thumb' && moving)) {
      if (grow > 1.18) { fire('punch', '✊ ضربة!', t); H.hist.length = 0; }
      else if (Math.abs(dx) > 0.17) { fire('kick', '✊ ضربة ثقيلة!', t); H.hist.length = 0; }
      else if (dy < -0.15) { fire('flip', '✊ دوران!', t); H.hist.length = 0; }
    }
    // الكف المفتوح: دفع = طاقة، رفع = قفز، ثبات = صد
    let block = false;
    if (st === 'open') {
      if (grow > 1.25) { fire('blast', '🖐 كرة طاقة!', t); H.hist.length = 0; H.since = t; }
      else if (dy < -0.16) { fire('jump', '🖐 قفز!', t); H.hist.length = 0; H.since = t; }
      else if (!moving && t - H.since > 0.25) block = true;
    }
    if (block !== !!G.blockHeld) { G.blockHeld = block; if (block) say('🖐 صد', 'hold'); }
    // إشارات الثبات: التقنيات والنهائية
    const hd = HOLD[st];
    if (hd && !H.fired && !moving && t - H.since > hd[1]) { H.fired = true; fire(hd[0], hd[0] === 'ult' ? '👍 النهائية!' : POSE_AR[st] + ' تقنية ' + '١٢٣٤'[hd[0]], t); }
  }

  function loop() {
    requestAnimationFrame(loop);
    if (!H.on || !H.hl || video.readyState < 2 || document.hidden) return;
    if (video.currentTime === H.lastT) return; H.lastT = video.currentTime;
    let r; try { r = H.hl.detectForVideo(video, performance.now()); } catch (e) { return; }
    const L = r.landmarks && r.landmarks[0];
    if (L) { H.lost = 0; frame(L); }
    else if (++H.lost > 4) { api.storm?.()?.handLost(); H.sm = null; H.hist.length = 0; if (H.stable !== 'none') { H.stable = H.cand = 'none'; say(POSE_AR.none); } G.blockHeld = false; }
  }
  requestAnimationFrame(loop);
  return { start, stop, get on() { return H.on; }, frame, H };
}
