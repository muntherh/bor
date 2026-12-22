// تجربة النظارة من جهازك بدون رفع:  node tools/headset.mjs        (واي فاي)
//                                     node tools/headset.mjs --usb  (كيبل، يحتاج وضع المطوّر في النظارة)
import https from 'node:https'; import http from 'node:http'; import fs from 'node:fs'; import { networkInterfaces } from 'node:os'; import { spawnSync } from 'node:child_process'; import { createSocket } from 'node:dgram'; import { resolve, extname, sep, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { movie } from '../video-range.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), base = resolve(root, 'dist-web'), out = resolve(root, 'out/headset'), USB = process.argv.includes('--usb'), PORT = Number(process.env.PORT || 8443), LOCAL = PORT + 1;
if (!fs.existsSync(base + '/vr.html')) { console.error('نسخة الموقع ناقصة. شغّل أول: npm run build:web'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const TYPE = { '.js': 'text/javascript', '.html': 'text/html; charset=utf-8', '.png': 'image/png', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.json': 'application/json' };
const home = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>BOR • تجربة النظارة</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:24px;text-align:center;background:#0b0a18;color:#fff;font:26px Tahoma,Arial}a{display:block;padding:32px 60px;border-radius:24px;background:#ff9a3d;color:#1a0d02;font-weight:bold;text-decoration:none}a+a{background:#26304f;color:#fff}</style><h1>تجربة النظارة</h1><a href="/vr?skip&fps">ادخل اللعبة مع عدّاد الإطارات</a><a href="/vr?skip">ادخل بدون عدّاد</a></html>`;
// الشبكة المحلية فقط
const near = a => /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$)/.test((a || '').replace('::ffff:', ''));
const all = {}, file = resolve(out, 'report-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.json'); let info = null;
export function summary(rows) { const by = {}; for (const r of rows) (by[r.place] ??= []).push(r); const mid = a => [...a].sort((x, y) => x - y)[a.length >> 1]; return Object.entries(by).map(([place, a]) => ({ place, seconds: a.length * 2, fps: mid(a.map(r => r.fps)), worst: Math.min(...a.map(r => r.low)), calls: Math.max(...a.map(r => r.calls)), tris: Math.max(...a.map(r => r.tris)), detail: Math.min(...a.map(r => r.k)) })); }
const clean = d => ({ ua: String(d.ua || '').slice(0, 300), gpu: String(d.gpu || '').slice(0, 120), rate: +d.rate || 0, rows: d.rows.slice(0, 60).map(r => ({ place: String(r.place).replace(/[^\p{L}\p{N} •]/gu, '').slice(0, 40), fps: +r.fps || 0, low: +r.low || 0, calls: +r.calls || 0, tris: +r.tris || 0, k: +r.k || 0 })) });
async function handle(req, res) {
  try {
    if (!near(req.socket.remoteAddress)) return res.destroy();
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (req.method === 'POST' && path === '/report') {
      let body = ''; for await (const b of req) { body += b; if (body.length > 20000) { res.writeHead(413); return res.end(); } }
      const d = clean(JSON.parse(body)); info = { ua: d.ua, gpu: d.gpu, rate: d.rate }; (all.rows ??= []).push(...d.rows); fs.writeFileSync(file, JSON.stringify({ ...info, summary: summary(all.rows), rows: all.rows }, null, 1));
      console.log('\n' + d.gpu + ' • ' + d.rate + 'Hz'); console.table(summary(all.rows)); res.writeHead(204); return res.end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    if (path === '/') { res.writeHead(200, { 'Content-Type': TYPE['.html'] }); return res.end(home); }
    const f = resolve(base, '.' + (path === '/vr' ? '/vr.html' : path)), st = f.startsWith(base + sep) && fs.statSync(f); if (!st || !st.isFile()) throw Error();
    if (extname(f) === '.mp4') return movie(req, res, f);
    res.writeHead(200, { 'Content-Type': TYPE[extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' }); if (req.method === 'HEAD') return res.end(); fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
}
function certificate(ip) {
  const key = resolve(out, 'key-' + ip + '.pem'), crt = resolve(out, 'cert-' + ip + '.pem');
  if (!fs.existsSync(crt) || !fs.existsSync(key) || Date.now() - fs.statSync(crt).mtimeMs > 80 * 864e5) {
    const tool = ['openssl', 'C:/Program Files/Git/usr/bin/openssl.exe', 'C:/Program Files/Git/mingw64/bin/openssl.exe'].find(t => spawnSync(t, ['version']).status === 0);
    if (!tool) { console.error('ما لقيت openssl. استخدم الكيبل: node tools/headset.mjs --usb'); process.exit(1); }
    const conf = resolve(out, 'cert.cnf'); fs.writeFileSync(conf, `[req]\ndistinguished_name=d\nx509_extensions=v\nprompt=no\n[d]\nCN=BOR local\n[v]\nsubjectAltName=IP:${ip},IP:127.0.0.1,DNS:localhost\n`);
    const r = spawnSync(tool, ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '90', '-config', conf, '-keyout', key, '-out', crt], { encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr); process.exit(1); }
  }
  return { key: fs.readFileSync(key), cert: fs.readFileSync(crt) };
}
const busy = e => { console.error(e.code === 'EADDRINUSE' ? 'المنفذ مشغول: التجربة شغالة في نافذة ثانية.' : e.message); process.exit(1); };
if (USB) {
  const adb = [process.env.ADB, 'adb', ...(fs.existsSync('C:/Program Files/Unity/Hub/Editor') ? fs.readdirSync('C:/Program Files/Unity/Hub/Editor').map(v => `C:/Program Files/Unity/Hub/Editor/${v}/Editor/Data/PlaybackEngines/AndroidPlayer/SDK/platform-tools/adb.exe`) : [])].filter(Boolean).find(t => spawnSync(t, ['version']).status === 0);
  if (!adb) { console.error('ما لقيت adb. استخدم الواي فاي: node tools/headset.mjs'); process.exit(1); }
  const list = spawnSync(adb, ['devices'], { encoding: 'utf8' }).stdout.split('\n').slice(1).map(l => l.trim().split(/\s+/)).filter(a => a[1]);
  if (!list.some(a => a[1] === 'device')) { console.error(list.some(a => a[1] === 'unauthorized') ? 'البس النظارة ووافق على «Allow USB debugging» ثم شغّل الأمر مرة ثانية.' : 'النظارة مو موصولة أو وضع المطوّر مو مفعّل.'); process.exit(1); }
  http.createServer(handle).on('error', busy).listen(LOCAL, '127.0.0.1', () => { const url = `http://localhost:${LOCAL}/`; if (spawnSync(adb, ['reverse', `tcp:${LOCAL}`, `tcp:${LOCAL}`]).status !== 0) { console.error('adb reverse فشل'); process.exit(1); } spawnSync(adb, ['shell', 'am', 'start', '-a', 'android.intent.action.VIEW', '-d', url]); console.log('افتح في متصفح النظارة:  ' + url); });
} else {
  // العنوان اللي يطلع منه جهازك للراوتر، مو الشبكات الوهمية (connect على UDP ما يرسل شي)
  const route = () => new Promise(ok => { const u = createSocket('udp4'); u.on('error', () => { u.close(); ok(null); }); u.connect(53, '1.1.1.1', () => { const a = u.address().address; u.close(); ok(a); }); });
  const ip = process.env.HOST || [await route(), ...Object.values(networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal).map(a => a.address)].find(a => a && near(a));
  if (!ip) { console.error('الجهاز مو متصل بشبكة.'); process.exit(1); }
  https.createServer(certificate(ip), handle).on('error', busy).listen(PORT, ip, () => console.log(`\nافتح في متصفح النظارة (نفس الواي فاي):\n\n   https://${ip}:${PORT}\n\nبيطلع تحذير الشهادة لأنها من جهازك: Advanced ثم Proceed.\nالقياس ينحفظ في ${file}\nللإيقاف: Ctrl+C\n`));
}
