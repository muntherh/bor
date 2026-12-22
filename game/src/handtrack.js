// تتبع اليد بالكاميرا (MediaPipe) وتصنيف الإشارات


const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * 0.6);

// يحول نص base64 المضمن في الصفحة إلى بايتات
function embedded(id) {
  const el = document.getElementById(id);
  if (!el || !el.textContent.trim()) return null;
  const s = atob(el.textContent.trim()), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  el.remove();
  return u;
}

// نسخة الموقع: الملفات جنب الصفحة في مجلد mp/
const CDN = {
  'vision_wasm_internal.js': 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.js',
  'vision_wasm_internal.wasm': 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm/vision_wasm_internal.wasm',
  'hand_landmarker.task': 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
};
async function fetched(name) {
  for (const url of ['mp/' + name, CDN[name]]) {
    try { const r = await fetch(url); if (r.ok) return new Uint8Array(await r.arrayBuffer()); } catch {}
  }
  return null;
}

// آيفون وآيباد (سفاري): نستخدم المعالج بدل كرت الشاشة لتتبع اليد، لأنه أضمن هناك
export const IOS = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const CAM = { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false };

// نفتح الكاميرا أول شي (وهو داخل ضغطة الزر)، لأن سفاري يحب الطلب يكون مع اللمسة
export async function openCamera(video) {
  if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error('nocam'), { name: 'NoCamera' });
  video.setAttribute('playsinline', ''); video.setAttribute('muted', ''); video.setAttribute('autoplay', '');
  video.playsInline = true; video.muted = true;
  const stream = await navigator.mediaDevices.getUserMedia(CAM);
  video.srcObject = stream; await video.play();
  return stream;
}

export async function startHands(video, onStatus) {
  onStatus('نشغّل الكاميرا…');
  await openCamera(video);
  const {HandLandmarker}=await import('@mediapipe/tasks-vision').catch(()=>{const url='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/+esm';return import(url)})
  let wasm = embedded('mp-wasm'), loader = embedded('mp-loader'), model = embedded('mp-model');
  if (!wasm || !loader || !model) {
    onStatus('نحمّل نموذج تتبع اليد…');
    [loader, wasm, model] = await Promise.all(['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'hand_landmarker.task'].map(fetched));
  }
  if (!wasm || !loader || !model) throw new Error('nomodel');
  onStatus('نجهّز تتبع اليد…');
  const fileset = {
    wasmLoaderPath: URL.createObjectURL(new Blob([loader], { type: 'text/javascript' })),
    wasmBinaryPath: URL.createObjectURL(new Blob([wasm], { type: 'application/wasm' })),
  };
  let hl;
  for (const delegate of IOS ? ['CPU'] : ['GPU', 'CPU']) {
    try {
      hl = await HandLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetBuffer: model, delegate }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.55, minHandPresenceConfidence: 0.5, minTrackingConfidence: 0.5 });
      break;
    } catch (e) { if (delegate === 'CPU') throw e; }
  }
  return hl;
}

// ---------- تصنيف شكل اليد ----------
// النقاط: 0 الرسغ، 4 إبهام، 8 سبابة، 12 وسطى، 16 بنصر، 20 خنصر
export function pose(L) {
  const w = L[0], size = d(L[0], L[9]);
  const ext = f => { const tip = L[f * 4 + 4], pip = L[f * 4 + 2]; return d(tip, w) > d(pip, w) * 1.1; };
  const idx = ext(1), mid = ext(2), ring = ext(3), pinky = ext(4);
  const thumbOut = d(L[4], L[17]) > size * 1.05 && d(L[4], L[5]) > size * 0.42;
  const pinch = d(L[4], L[8]) < size * 0.28;
  const n = idx + mid + ring + pinky;
  let p = 'none';
  if (pinch && !ring && !pinky) p = 'pinch';
  else if (n === 0) p = thumbOut && L[4].y < L[5].y - size * 0.35 ? 'thumb' : 'fist';
  else if (n >= 4) p = 'open';
  else if (idx && mid && ring && !pinky) p = 'three';
  else if (idx && mid && !ring && !pinky) p = 'v';
  else if (idx && !mid && !ring && !pinky) p = 'point';
  else if (n >= 3) p = 'open';
  return { p, thumbOut, size };
}
