// عدّاد الإطارات داخل النظارة: يشتغل فقط لو الرابط فيه ?fps، ويرسل القياس لجهازك (tools/headset.mjs) مو لأي مكان ثاني.
import * as THREE from 'three';
export const PROBE = typeof location !== 'undefined' && /[?&]fps\b/.test(location.search);

// نافذة قياس: الوسيط يعطي السرعة المعتادة، وأبطأ ٥٪ يكشف التقطيع
export function window2s(times) { const s = [...times].sort((a, b) => a - b), at = q => s[Math.min(s.length - 1, Math.floor(s.length * q))]; return { fps: +(1 / at(.5)).toFixed(1), low: +(1 / at(.95)).toFixed(1) }; }

export function initProbe({ renderer, camera, VRS, lite, place }) {
  if (!PROBE) return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(.42, .079), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); board.position.set(0, .34, -1.25); board.renderOrder = 1001; board.visible = false; camera.add(board);
  let times = [], sum = 0, rows = [], sent = 0;
  const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info'), gpu = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const send = () => { if (!rows.length) return; const body = JSON.stringify({ ua: navigator.userAgent, gpu, rate: window.__vrSession?.frameRate || 0, rows }); rows = []; fetch('/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).then(r => { sent = r.ok ? 1 : -1; }).catch(() => { sent = -1; }); };
  renderer.xr.addEventListener('sessionend', send);
  return dt => {
    board.visible = VRS.on; if (!VRS.on || dt > 1) { times = []; sum = 0; return; }
    times.push(dt); if ((sum += dt) < 2) return;
    const r = { place: place(), ...window2s(times), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, k: +lite.k.toFixed(2) }; rows.push(r); times = []; sum = 0;
    x.clearRect(0, 0, 512, 96); x.fillStyle = '#080a1cdd'; x.beginPath(); x.roundRect(2, 2, 508, 92, 22); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 44px Tahoma, Arial'; x.fillStyle = r.fps >= 68 ? '#5ff0a8' : r.fps >= 55 ? '#ffd35c' : '#ff6d6d'; x.fillText(Math.round(r.fps) + ' FPS  •  ' + Math.round(r.low) + (sent < 0 ? '  ✕' : ''), 256, 50); tex.needsUpdate = true;
    if (rows.length >= 5) send();
  };
}
