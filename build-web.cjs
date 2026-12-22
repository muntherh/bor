// نسخة الموقع (Vercel): ملفات منفصلة بدل ملف واحد ضخم
// dist-web/index.html  = اللعبة العادية
// dist-web/vr.html     = نسخة VR (منظور أول) → الرابط: موقعك/vr
const fs = require('fs'), path = require('path'), es = require('esbuild');
const read = f => fs.readFileSync(f, 'utf8');
const OUT = process.env.DBG ? 'dist-dbg' : 'dist-web';
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT + '/assets', { recursive: true });

// الشخصيات: من JSON (base64) إلى GLB ثنائي، أصغر بالثلث
for (const n of fs.readdirSync('game/assets')) {
  const glb = Buffer.from(JSON.parse(read('game/assets/' + n)).glb, 'base64');
  fs.writeFileSync(OUT + '/assets/' + n.replace(/\.json$/, '.glb'), glb);
}
fs.cpSync('game/leaf', OUT + '/leaf', { recursive: true });
fs.cpSync('game/lite', OUT + '/lite', { recursive: true });
fs.cpSync('game/offices', OUT + '/offices', { recursive: true });
fs.cpSync('game/three/addons/libs/draco/gltf', OUT + '/three/addons/libs/draco/gltf', { recursive: true });
fs.cpSync('game/grove', OUT + '/grove', { recursive: true });
if (fs.existsSync('game/city')) fs.cpSync('game/city', OUT + '/city', { recursive: true }); // مدينة النيون
// فك ضغط Draco لمجسم المدينة: من ملفات three نفسها، بدون ما نعتمد على موقع خارجي
fs.cpSync('node_modules/three/examples/jsm/libs/draco/gltf', OUT + '/draco', { recursive: true });
for (const n of fs.readdirSync('game')) if (/\.(png|jpg|mp4)$/.test(n)) fs.copyFileSync('game/' + n, OUT + '/' + n);

let code = read('game/src/main.js');
const rep = (a, b) => { if (!code.includes(a)) throw new Error('missing: ' + a.slice(0, 60)); code = code.replace(a, b); };
rep('await fetch(CHARS[id].file)', "await fetch(CHARS[id].file.replace(/\\.json$/, '.glb'))");
rep("const txt = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());\n  const bin = atob(JSON.parse(txt).glb), u8 = new Uint8Array(bin.length);\n  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);",
  'const u8 = new Uint8Array(await new Blob(chunks).arrayBuffer());');
if (process.env.DBG) rep('// ---------- تحكم اليد بالكاميرا ----------', 'window.__dbg = { renderer, scene, camera, composer, G, W, town, get hero() { return hero; }, enterWorld, enterArena };\n// ---------- تحكم اليد بالكاميرا ----------');
if(fs.existsSync('node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.js')){fs.mkdirSync(OUT+'/mp');for(const n of ['vision_wasm_internal.wasm','vision_wasm_internal.js'])fs.copyFileSync('node_modules/@mediapipe/tasks-vision/wasm/'+n,OUT+'/mp/'+n);fs.copyFileSync('game/hand_landmarker.task',OUT+'/mp/hand_landmarker.task')}
const js = es.buildSync({ stdin: { contents: code, resolveDir: path.resolve('game/src') }, bundle: true, format: 'esm', write: false, minify: !process.env.DBG, target: 'es2022', legalComments: 'none' }).outputFiles[0].text;
fs.writeFileSync(OUT + '/game.js', '/*' + read('THREE-LICENSE.txt').replace(/\*\//g, '* /') + '*/\n' + js);

const html = read('game/index.html').replace(/<script type="importmap">[\s\S]*?<\/script>\s*<script[^>]*><\/script>/, '<script type="module" src="game.js"></script>');
if (!html.includes('src="game.js"')) throw new Error('script tag not replaced');
fs.writeFileSync(OUT + '/index.html', html);
fs.writeFileSync(OUT + '/vr.html', html
  .replace('<head>', '<head><script>window.LEAF_VR=1</script>')
  .replace(/<title>([^<]*)<\/title>/, '<title>$1 • VR</title>')
  .replace('</body>', '<div id="vrHelp"><b>أزرار VR</b><span>العصا اليسار: مشي باتجاه نظرك • اضغطها: ركض</span><span>العصا اليمين يمين/يسار: لف</span><span>زناد يمين: ضربة • قبضة يمين: ضربة ثقيلة • A: دوران • B: كرة طاقة</span><span>زناد يسار مطوّل: صد • X: تكلّم مع اللي جنبك (أو قفز) • زر ☰ (الخطوط الثلاث) أو Y: قائمة الرحلات (مادارا وكل الأماكن)</span><span>قبضة يسار + Y: شفاء • قبضة يسار + X: تبديل البطل</span><span>داخل أي قائمة: العصا فوق/تحت • الزناد أو A: اختيار • B: رجوع</span><span>قبضة يسار + زناد يمين / قبضة يمين / A / B: التقنيات ١–٤</span><span>اضغط العصا اليمين: النهائية</span></div></body>')
  .replace('</head>', '<style>#vrHelp{position:fixed;left:14px;bottom:92px;z-index:60;display:grid;gap:2px;max-width:min(420px,90vw);background:#0b0a18e0;border:1px solid #ffffff33;border-radius:14px;padding:10px 14px;color:#fff;font:14px/1.6 Tajawal,Tahoma,sans-serif}#vrHelp b{font-size:16px;color:#8fdcff}body.invr #vrHelp{display:none}#vrBtn{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:60;min-height:56px;padding:0 28px;border-radius:16px;border:0;font:800 20px Tajawal,Tahoma,sans-serif;color:#0b0a18;background:linear-gradient(135deg,#8fdcff,#b07cff);box-shadow:0 8px 30px #0008;cursor:pointer}#vrBtn:disabled{opacity:.75;cursor:default;font-size:15px}</style></head>'));
if(fs.existsSync("game/intro.mp4"))fs.copyFileSync("game/intro.mp4",OUT+"/intro.mp4");
fs.copyFileSync('CREDITS.txt', OUT + '/CREDITS.txt');
fs.writeFileSync(OUT + '/vercel.json', JSON.stringify({
  cleanUrls: true,
  headers: [{ source: '/(.*)\\.(glb|png|jpg|mp4)', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] }],
}, null, 2));
let total = 0; const walk = d => { for (const n of fs.readdirSync(d)) { const f = d + '/' + n; fs.statSync(f).isDirectory() ? walk(f) : (total += fs.statSync(f).size); } }; walk(OUT);
console.log(OUT, (total / 1e6).toFixed(1) + 'MB');
