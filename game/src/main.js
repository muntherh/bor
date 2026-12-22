import {riverArt} from './art.js';
import {versus} from './versus.js'
// عشيرة الحجر: شاشة تخصيص البطل (أبطال أصليين من Tripo + حركات mocap + رسم أنمي)
import * as THREE from 'three';
import { initHandControl } from './handplay.js';
import { VRS, VR_MODE, LOW_VR, initVR } from './vr.js';
import { initStorm } from './storm.js';
import { initQuality } from './quality.js';
import { initLite, fuse } from './lite.js';
import { initProbe } from './probe.js';
import { initOffices, OFFICES } from './offices.js';
import { initOpenWorld } from './openworld.js';
import { initFolk } from './folk.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

{
const $ = id => document.getElementById(id);

// ---------- الأبطال ----------
// bands: مناطق لون في الخامة نقدر نغيّرها (مركز درجة اللون، العرض، أقل تشبع)
const HEROES = {
  saqr: {
    name: 'صقر', title: 'سيّاف عشيرة الحجر', file: 'assets/saqr.json', h: 1.9,
    bands: [{ key: 'lining', label: 'البطانة والحزام', c: 0.475, w: 0.06, s: 0.18, def: '#2f7f78' }],
    sw: ['#2f7f78', '#8e2b2b', '#28406e', '#5b3a7a', '#a8862e', '#2b2b2b'],
  },
  raad: {
    name: 'رعد', title: 'نينجا الرعد السريع', file: 'assets/raad.json', h: 1.8,
    bands: [
      { key: 'coat', label: 'المعطف', c: 0.94, w: 0.055, s: 0.25, def: '#7d1f2c' },
      { key: 'hair', label: 'الشعر', c: 0.65, w: 0.07, s: 0.2, def: '#232a5c' },
    ],
    sw: ['#7d1f2c', '#232a5c', '#1f5a4a', '#5a2a6e', '#b0702a', '#3a3a40'],
  },
};
// كل الشخصيات (الأبطال + الأشرار) لتحميل النماذج
HEROES.boruto={name:'بوروتو',title:'نينجا العاصفة',file:'assets/boruto.json',h:1.81,bands:[],sw:[]}
HEROES.deku={name:'ميدوريا',title:'ديكو • ون فور أول',file:'assets/raad.json',h:1.77,bands:[],sw:[]}
HEROES.gojo={name:'غوجو',title:'ساتورو • اللانهائية',file:'assets/raad.json',h:1.94,bands:[],sw:[]}
const CHARS = { ...HEROES,
 madara:{name:'مادارا',title:'سيد قمر الدم',file:'assets/madara.json',h:2.85,bands:[]},
  bandit: { name: 'ذيب', title: 'قاطع طريق', file: 'assets/bandit.json', h: 1.78, bands: [] },
  crow: { name: 'غراب', title: 'قاتل الظلال', file: 'assets/crow.json', h: 1.84, bands: [] },
  boss: { name: 'ملك الرماد', title: 'سيد الأطلال', file: 'assets/boss.json', h: 2.3, bands: [] },
};
const MOVES = [
  ['idle', 'وقوف'], ['walk', 'مشي'], ['ninja', 'ركض النينجا'],
  ['jump', 'قفز'], ['box', 'لكمات'], ['kick', 'ركلة'],
  ['flip', 'شقلبة'], ['cast', 'تجميع طاقة'], ['run', 'جري عادي'],
];
const CLIPMAP = { idle: 'idle', walk: 'walk', run: 'run', ninja: 'run', jump: 'jump', box: 'box_01', kick: 'front_kick_01', flip: 'flip', cast: 'cast_a_spell' };
const AURAS = ['#5fd4ff', '#ffb347', '#b78cff', '#6dff9e', '#ff5d6c', '#ffffff'];

// ---------- الحفظ ----------
const KEY = 'seven-hills-v1';
const fresh = () => ({ gv: 1, load: ['orbit', 'giant', 'blink', 'storm'], hero: 'gojo', move: 'idle', aura: '#5fd4ff', style: 'anime', outline: 0.5, names: {}, colors: {}, heights: {} });
let S = fresh();
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const hot = window.claude?.hot;
if (hot?.data?.S) Object.assign(S, hot.data.S);
hot?.snapshot?.(() => ({ S }));
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

// ---------- المشهد ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x3a2238, 30, 140);
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 500);
camera.position.set(2.6, 1.7, 6.2);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.05, 0);
controls.enableDamping = true; controls.enablePan = false;
controls.minDistance = 1.6; controls.maxDistance = 11;
controls.maxPolarAngle = Math.PI * 0.53;

// سماء الغروب
{
  const g = new THREE.SphereGeometry(300, 32, 16);
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {},
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){
      float y = vP.y;
      vec3 top = vec3(0.10,0.07,0.22), mid = vec3(0.62,0.24,0.30), low = vec3(1.0,0.62,0.30);
      vec3 c = mix(low, mid, smoothstep(-0.02, 0.18, y));
      c = mix(c, top, smoothstep(0.15, 0.6, y));
      // قرص الشمس خلف الجبال
      vec3 sd = normalize(vec3(-0.35, 0.06, -1.0));
      float sun = smoothstep(0.9965, 0.9985, dot(vP, sd));
      c += vec3(1.0,0.75,0.45) * (pow(max(dot(vP, sd),0.0), 40.0) * 0.6 + sun * 1.6);
      gl_FragColor = vec4(c, 1.0);
    }`,
  });
  scene.add(new THREE.Mesh(g, m));
}

// جبال الحجر بطبقات
function ridge(dist, height, color, seed) {
  const pts = [], n = 90, R = dist;
  let r = seed;
  const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI * 0.95 + (i / n) * Math.PI * 1.9;
    const h = height * (0.45 + 0.55 * Math.abs(Math.sin(i * 0.21 + seed) * Math.cos(i * 0.07 + seed * 2))) + rnd() * height * 0.15;
    pts.push([Math.sin(a) * R, Math.cos(a) * -R, h]);
  }
  const pos = [], idx = [];
  pts.forEach(([x, z, h], i) => { pos.push(x, -2, z, x, h, z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false }));
  scene.add(mesh);
}
ridge(170, 38, 0x6b3048, 3); ridge(120, 26, 0x4a2238, 7); ridge(80, 14, 0x2c1626, 11);

// أرضية التدريب: دائرة حجرية ورمل
const groundTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#7d6a58'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const v = 100 + ((x * 37 + y * 61) % 30);
    g.fillStyle = `rgb(${v + 20},${v + 6},${v - 8})`;
    g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7.5, 7.5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
})();
const sand = new THREE.Mesh(new THREE.CircleGeometry(160, 48), new THREE.MeshLambertMaterial({ color: 0x6a4a3a }));
sand.rotation.x = -Math.PI / 2; sand.position.y = -0.03; sand.receiveShadow = true; scene.add(sand);
const plat = new THREE.Mesh(new THREE.CylinderGeometry(15, 15.4, 0.3, 72), new THREE.MeshLambertMaterial({ map: groundTex }));
plat.position.y = -0.15; plat.receiveShadow = true; scene.add(plat);
// حلقة الرمز على الأرض
const ringMat = new THREE.MeshBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
const ring = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.15, 64), ringMat);
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; scene.add(ring);
// أعمدة تدريب خشبية وفوانيس
const wood = new THREE.MeshLambertMaterial({ color: 0x5a3a26 });
for (let i = 0; i < 7; i++) {
  const a = Math.PI * 0.6 + i * 0.32;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.6 + (i % 3) * 0.4, 10), wood);
  p.position.set(Math.cos(a) * 5.2, 0.8, -Math.abs(Math.sin(a)) * 5.2); p.castShadow = true; scene.add(p);
}
const OBST = []; // دوائر تصادم ثابتة {x,z,r}
for (let i = 0; i < 7; i++) { const a = Math.PI * 0.6 + i * 0.32; OBST.push({ x: Math.cos(a) * 5.2, z: -Math.abs(Math.sin(a)) * 5.2, r: 0.22 }); }
for (let i = 0; i < 28; i++) {
  const a = i / 28 * Math.PI * 2;
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.1 + (i % 2) * 0.35, 8), wood);
  p.position.set(Math.cos(a) * 15.6, 0.5, Math.sin(a) * 15.6); p.castShadow = true; scene.add(p);
}
const lanternLights = [];
for (const x of [-4.6, 4.6]) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 8), wood); post.position.set(x, 1.1, -3.2); scene.add(post); OBST.push({ x, z: -3.2, r: 0.12 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffb35a }));
  lamp.position.set(x, 2.35, -3.2); scene.add(lamp);
  const l = new THREE.PointLight(0xffa04a, 6, 8, 1.6); l.position.copy(lamp.position); scene.add(l); lanternLights.push(l);
}

// أشياء الساحة فقط (تختفي في العالم المفتوح)
const ARENA_OBJS = scene.children.slice(1).filter(o => o !== ring && !o.isLight);
// إضاءة: شمس غروب دافئة + إضاءة خلفية باردة للحواف
const hemi = new THREE.HemisphereLight(0xffc9a8, 0x3a2a40, 0.9); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffd2a0, 2.6);
key.position.set(4, 6, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; scene.add(key); scene.add(key.target);
const rimL = new THREE.DirectionalLight(0x8fb6ff, 2.2); rimL.position.set(-3, 3, -5); scene.add(rimL);

// ذرات غبار ذهبية تطفو
const motes = (() => {
  const n = 220, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 16; pos[i * 3 + 1] = Math.random() * 6; pos[i * 3 + 2] = (Math.random() - 0.5) * 16; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd9a0, size: 0.035, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(p); return p;
})();

// هالة الطاقة (جسيمات تدور وتصعد)
const aura = (() => {
  const n = 420, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed[i * 3] = Math.random() * Math.PI * 2; seed[i * 3 + 1] = Math.random(); seed[i * 3 + 2] = 0.35 + Math.random() * 0.45; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: 0x5fd4ff, size: 0.04, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const light = new THREE.PointLight(0x5fd4ff, 0, 6, 1.5); light.position.set(0, 1.1, 0.4); scene.add(light);
  return { pts, m, light, pos, seed, n, k: 0 };
})();

// خطوط السرعة للركض
const speed = (() => {
  const n = 60, pos = new Float32Array(n * 6), data = [];
  for (let i = 0; i < n; i++) data.push({ x: (Math.random() - 0.5) * 5, y: 0.2 + Math.random() * 2.4, z: (Math.random() - 0.5) * 12, l: 0.6 + Math.random() * 1.4 });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const lines = new THREE.LineSegments(g, m); lines.frustumCulled = false; scene.add(lines);
  return { lines, m, pos, data, n, k: 0 };
})();

// ---------- ما بعد المعالجة ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.45, 0.6, 0.82);
composer.addPass(bloom); composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  camera.aspect = w / h;
  // على الجوال نرفع البطل فوق لوحة التحكم
  const mobile = w < 760;
  if (window.__arena) camera.clearViewOffset();
  else camera.setViewOffset(w, h, mobile ? 0 : -Math.min(190, w * 0.14), mobile ? h * 0.2 : 0, w, h);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// ---------- رسم الأنمي ----------
const gradientMap = (() => {
  const d = new Uint8Array([70, 150, 255]);
  const t = new THREE.DataTexture(d, 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
const GLSL_HSV = `
vec3 rgb2hsv(vec3 c){ vec4 K=vec4(0.,-1./3.,2./3.,-1.); vec4 p=mix(vec4(c.bg,K.wz),vec4(c.gb,K.xy),step(c.b,c.g)); vec4 q=mix(vec4(p.xyw,c.r),vec4(c.r,p.yzx),step(p.x,c.r)); float d=q.x-min(q.w,q.y); float e=1.0e-10; return vec3(abs(q.z+(q.w-q.y)/(6.*d+e)),d/(q.x+e),q.x); }
vec3 hsv2rgb(vec3 c){ vec4 K=vec4(1.,2./3.,1./3.,3.); vec3 p=abs(fract(c.xxx+K.xyz)*6.-K.www); return c.z*mix(K.xxx,clamp(p-K.xxx,0.,1.),c.y); }
uniform vec4 uBand[2]; uniform vec3 uTgt[2]; uniform vec3 uRimColor; uniform float uRim;
`;
// يغيّر لون منطقة من الخامة: uBand = (مركز، عرض، أقل تشبع، مفعّل)، uTgt = (درجة جديدة، ضرب التشبع، ضرب الإضاءة)
const GLSL_RECOLOR = `
#include <map_fragment>
{
  vec3 hsv = rgb2hsv(diffuseColor.rgb);
  for (int i = 0; i < 2; i++) {
    vec4 b = uBand[i];
    if (b.w < 0.5) continue;
    float d = abs(fract(hsv.x - b.x + 0.5) - 0.5);
    float m = (1.0 - smoothstep(b.y * 0.55, b.y, d)) * smoothstep(b.z, b.z + 0.08, hsv.y);
    vec3 t = uTgt[i];
    vec3 nh = vec3(fract(t.x + (hsv.x - b.x)), clamp(hsv.y * t.y, 0., 1.), clamp(hsv.z * t.z, 0., 1.));
    diffuseColor.rgb = mix(diffuseColor.rgb, hsv2rgb(nh), m);
  }
}`;
function makeHeroMaterial(src, anime) {
  const params = { map: src.map, transparent: false };
  const mat = anime ? new THREE.MeshToonMaterial({ ...params, gradientMap }) : new THREE.MeshStandardMaterial({ ...params, roughness: 0.75, metalness: 0 });
  const U = mat.userData.U = {
    uBand: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uTgt: { value: [new THREE.Vector3(), new THREE.Vector3()] },
    uRimColor: { value: new THREE.Color(0xa8c8ff) },
    uRim: { value: anime ? 0.55 : 0.2 },
  };
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_HSV)
      .replace('#include <map_fragment>', GLSL_RECOLOR)
      .replace('#include <opaque_fragment>', `
        { float fr = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
          outgoingLight += uRimColor * pow(fr, 3.0) * uRim; }
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => (anime ? 'toonR' : 'stdR');
  return mat;
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x140a12, side: THREE.BackSide });
outlineMat.userData.U = { uOutline: { value: 0.004 } };
outlineMat.onBeforeCompile = sh => {
  Object.assign(sh.uniforms, outlineMat.userData.U);
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uOutline;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * uOutline;');
};

// ---------- التحميل ----------
const loader = new GLTFLoader();
async function loadHero(id, onP) {
  const r = await fetch(CHARS[id].file);
  const total = +r.headers.get('content-length') || 0;
  const rd = r.body.getReader(); const chunks = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); got += value.length; onP && onP(got, total); }
  const txt = new TextDecoder().decode(await new Blob(chunks).arrayBuffer());
  const bin = atob(JSON.parse(txt).glb), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return new Promise((res, rej) => {
    const cib = self.createImageBitmap;
    try { self.createImageBitmap = undefined; loader.parse(u8.buffer, '', res, rej); } finally { self.createImageBitmap = cib; }
  });
}
// نشيل تقدّم الورك للأمام حتى تكون الحركات في مكانها (المعاينة على دائرة التدريب)
function inPlace(clip) {
  const tr = clip.tracks.find(t => /Hips\.position$/.test(t.name)); if (!tr) return;
  const v = tr.values, n = tr.times.length, T = tr.times[n - 1] - tr.times[0] || 1;
  const x0 = v[0], x1 = v[(n - 1) * 3], z0 = v[2];
  for (let i = 0; i < n; i++) { const k = (tr.times[i] - tr.times[0]) / T; v[i * 3] -= x0 + (x1 - x0) * k; v[i * 3 + 2] = z0 + (v[i * 3 + 2] - z0) * 0.3; }
}
// متوسط التشبع والإضاءة لكل منطقة لون، حتى يطلع اللون الجديد مطابق للي تختاره
function bandStats(img, bands) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, 128, 128);
  const d = g.getImageData(0, 0, 128, 128).data;
  const lin = x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  return bands.map(b => {
    let ss = 0, vv = 0, n = 0;
    for (let i = 0; i < d.length; i += 4) {
      const col = new THREE.Color(lin(d[i]), lin(d[i + 1]), lin(d[i + 2]));
      const hsl = {}; const [h, s, v] = rgbToHsv(col.r, col.g, col.b);
      const dd = Math.abs(((h - b.c + 1.5) % 1) - 0.5);
      if (dd < b.w * 0.55 && s > b.s + 0.08) { ss += s; vv += v; n++; }
    }
    return n ? { s: ss / n, v: vv / n } : { s: 0.5, v: 0.3 };
  });
}
function rgbToHsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) { if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4; h /= 6; if (h < 0) h += 1; }
  return [h, mx ? d / mx : 0, mx];
}

const lite = initLite({ on: VR_MODE, renderer, camera, G: { get pos() { return G.pos; }, get y() { return G.y; } }, VRS, low: LOW_VR });
if (lite.dots) scene.add(lite.dots);
const probe = VR_MODE ? initProbe({ renderer, camera, VRS, lite, place: () => offices.on ? OFFICES[offices.on].label : town.on ? $('townName').textContent.split('·')[0].trim() : G.world ? 'وادي الصقور' : 'الساحة' }) : null;
const cache = {};
let hero = null; // البطل الحالي
const bootBar = $('bar').firstElementChild;
async function getHero(id, showBoot) {
  if (cache[id]) return cache[id];
  const gltf = await loadHero(id, (g, t) => { if (showBoot && t) bootBar.style.width = Math.round(g / t * 100) + '%'; if (showBoot) $('bootp').textContent = 'نحمّل ' + CHARS[id].name + '… ' + Math.round(g / 1024) + ' ك.ب'; });
  await lite.trim(id, gltf); await lite.slim(gltf, { swap: false });
  const clips = {};
  for (const c of gltf.animations) { c.name = c.name.replace(/\.\d+$/, ''); c.tracks = c.tracks.filter(t => !/\.scale$/.test(t.name)); inPlace(c); clips[c.name] = c; }
  let srcMat = null, img = null;
  gltf.scene.traverse(o => { if (o.isMesh && !srcMat) { srcMat = o.material; img = o.material.map?.image; } });
  const stats = img ? bandStats(img, CHARS[id].bands) : CHARS[id].bands.map(() => ({ s: 0.5, v: 0.3 }));
  return (cache[id] = { gltf, clips, srcMat, stats });
}

const clothFlow={value:new THREE.Vector2()};function buildHero(id, data) {
  const H = CHARS[id];
  const root = new THREE.Group();
  const model = data.gltf.scene;
  model.rotation.y = -Math.PI / 2; // واجهة النموذج على +x
  root.add(model);
  const meshes = [], outlines = [];
  model.traverse(o => {
    if (!o.isSkinnedMesh) return;
    o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
    meshes.push(o);
  });
  for (const o of meshes) {
    const src=id==='boruto'?o.material:data.srcMat
    o.userData.anime = makeHeroMaterial(src, true);
    o.userData.real = makeHeroMaterial(src, false);
    if(id==='boruto')for(const mat of [o.userData.anime,o.userData.real]){mat.side=THREE.DoubleSide;mat.color.copy(src.color);mat.vertexColors=!!o.geometry.attributes.color
      if(mat.isMeshStandardMaterial){mat.roughness=src.roughness;mat.metalness=src.metalness}
      if(o.name==='Coat'||o.name==='Body'){
        const prior=mat.onBeforeCompile, rear=true
        mat.customProgramCacheKey=()=> 'wind'+rear+mat.type
        mat.onBeforeCompile=sh=>{
          prior(sh);sh.uniforms.flow=clothFlow
          sh.vertexShader='uniform vec2 flow;\n'+sh.vertexShader.replace('#include <skinning_vertex>',`
          float hem=max(smoothstep(.124,.16,abs(position.z)),1.-smoothstep(-.052,-.035,position.x))*pow(clamp((.62-position.y)/.33,0.,1.),2.)*${rear?'1.':'smoothstep(.117,.145,abs(position.z))'};
          transformed.x-=hem*(flow.y*.2+(.012+.034*flow.y)*sin(5.*flow.x+position.z*21.+position.y*12.)+.02);
          transformed.z+=hem*.016*sin(6.*flow.x+position.y*15.);
          #include <skinning_vertex>`)
        }
      }}
    const ol = new THREE.SkinnedMesh(o.geometry, outlineMat);
    ol.bind(o.skeleton, o.bindMatrix); ol.frustumCulled = false;
    o.parent.add(ol); outlines.push(ol);
  }
  const mixer = new THREE.AnimationMixer(model);
  const acts = {};
  for (const [k, c] of Object.entries(data.clips)) { const a = mixer.clipAction(c); a.enabled = true; acts[k] = a; }
  for (const k of ['box_01', 'front_kick_01','slash']) if (data.clips[k]) { const c = data.clips[k].clone(); c.name = k + '_b'; acts[c.name] = mixer.clipAction(c); }
  const bones = {};
  model.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  return { id, H, root, model, meshes, outlines, mixer, acts, bones, data, cur: null, ninja: 0 };
}

// ---------- ركض النينجا: اليدين ورا والجسم مايل ----------
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _a = new THREE.Vector3();
function aimBone(bone, child, dirWorld, w) {
  if (!bone || !child || w <= 0) return;
  bone.getWorldPosition(_v); child.getWorldPosition(_v2);
  const cur = _v2.sub(_v).normalize();
  _q.setFromUnitVectors(cur, dirWorld);
  _q.slerp(new THREE.Quaternion(), 1 - w);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q);
  bone.parent.getWorldQuaternion(_q).invert();
  bone.quaternion.copy(_q.multiply(_q2));
  bone.updateMatrixWorld(true);
}
function rotateWorld(bone, axisWorld, ang) {
  if (!bone || !ang) return;
  _q.setFromAxisAngle(axisWorld, ang);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q);
  bone.parent.getWorldQuaternion(_q).invert();
  bone.quaternion.copy(_q.multiply(_q2));
  bone.updateMatrixWorld(true);
}
function ninjaOverlay(h, w, t) {
  if (w <= 0.001) return;
  const b = h.bones;
  h.root.updateMatrixWorld(true);
  const rq = h.root.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq), side = new THREE.Vector3(1, 0, 0).applyQuaternion(rq), up = new THREE.Vector3(0, 1, 0);
  // ميلان الجذع للأمام، والرأس يرجع يطالع قدام
  for (const n of ['Spine1', 'Spine2']) rotateWorld(b[n], side, 0.06 * w);
  rotateWorld(b.Neck, side, -0.1 * w); rotateWorld(b.Head, side, -0.08 * w);
  if(h.id==='boruto')return;
  // اليدين ورا ومستقيمة مع اهتزاز خفيف
  const sway = Math.sin(t * 9) * 0.05;
  for (const [s, sgn] of [['Left', 1], ['Right', -1]]) {
    const dir = _a.copy(fwd).multiplyScalar(-0.86).addScaledVector(up, -0.42 + sway * sgn).addScaledVector(side, 0.2 * sgn).normalize();
    aimBone(b[s + 'Arm'], b[s + 'ForeArm'], dir.clone(), w);
    const dir2 = _a.copy(fwd).multiplyScalar(-0.95).addScaledVector(up, -0.22).addScaledVector(side, 0.12 * sgn).normalize();
    aimBone(b[s + 'ForeArm'], b[s + 'Hand'], dir2.clone(), w);
  }
}

// ---------- الحالة والحركة ----------
function playMove(m, instant) {
  if (!hero) return;
  S.move = m;
  const name = isBlade()&&m==='box'?'slash':CLIPMAP[m]; const a = hero.acts[name]; if (!a) return;
  const prev = hero.cur;
  a.reset(); a.setLoop(THREE.LoopRepeat); a.setEffectiveWeight(1); a.timeScale = m === 'ninja' ? 1.28 : 1; a.play();
  if (prev && prev !== a && !instant) prev.crossFadeTo(a, 0.28, false);
  else if (prev && prev !== a) prev.stop();
  hero.cur = a;
  document.querySelectorAll('#moves .mv').forEach(b => b.classList.toggle('on', b.dataset.m === m));
}

function applyLook() {
  if (!hero) return;
  const H = hero.H, id = hero.id;
  const anime = S.style === 'anime';
  setRim(hero, 0xa8c8ff);
  hero.meshes.forEach(o => { o.material = anime ? o.userData.anime : o.userData.real; });
  hero.outlines.forEach(o => { o.visible = hero.id!=='boruto' && anime && S.outline > 0.01; });
  outlineMat.userData.U.uOutline.value = 0.0015 + S.outline * 0.006;
  const cols = S.colors[id] || {};
  H.bands.forEach((b, i) => {
    const hex = cols[b.key] || b.def;
    const c = new THREE.Color(hex); // خطي
    const [th, ts, tv] = rgbToHsv(c.r, c.g, c.b);
    const st = hero.data.stats[i];
    for (const o of hero.meshes) for (const mm of [o.userData.anime, o.userData.real]) {
      const U = mm.userData.U;
      U.uBand.value[i].set(b.c, b.w, b.s, cols[b.key] ? 1 : 0);
      U.uTgt.value[i].set(th, Math.min(3, ts / Math.max(0.05, st.s)), Math.min(4, tv / Math.max(0.03, st.v)));
    }
  });
  const ht = S.heights[id] || H.h;
  hero.root.scale.setScalar(ht);
  $('htv').textContent = ht.toFixed(2) + ' م';
  $('ht').value = ht;
  $('ol').value = S.outline;
  const nm = S.names[id] || H.name;
  $('hname').textContent = nm; $('nm').value = nm;
  $('hsub').textContent = H.title + ' • عشيرة الحجر';
  aura.m.color.set(S.aura); aura.light.color.set(S.aura); ringMat.color.set(S.aura);
  document.querySelectorAll('#style .mv').forEach(b => b.classList.toggle('on', b.dataset.s === S.style));
  document.querySelectorAll('#aura .sw').forEach(b => b.classList.toggle('on', b.dataset.c === S.aura));
  controls.target.y = ht * 0.55;
}

async function setHero(id, boot) {
  if(id!==S.hero){S.kits??={}; S.kits[S.hero]=S.load.slice(); S.load=S.kits[id]?.slice()??(id==='boruto'?['orbit','giant','blink','storm']:S.load.slice());renderLoadout();buildTechbar()}
  bladeUntil=-1; S.hero = id;renderLoadout();
  const data = await getHero(id, boot);
  if(S.hero!==id)return; if (hero) scene.remove(hero.root);
  hero = cache[id].built || (cache[id].built = buildHero(id, data));
  if(id==='gojo'&&!hero.retarget)dress(hero,'gojo',await loadL('gojo'));if(id==='deku'&&!hero.retarget)dress(hero,'deku',await loadL('deku'));scene.add(hero.root);
  hero.cur = null;
  Object.values(hero.acts).forEach(a => a.stop());
  renderUI();
  document.querySelector('[data-a=punch]').textContent=isBlade()?'سيف':'لكمة'
  document.querySelector('[data-a=kick]').textContent=stormHero()?'صاعقة':isBlade()?'علوية':'ركلة'
  document.querySelector('[data-a=flip]').textContent=isBlade()?'دوران':'شقلبة'
  if(isBlade())$('moves').querySelector('[data-m=box]').textContent='سيف';
  applyLook();
  playMove(S.move || 'idle', true);
}

// ---------- الواجهة ----------
function renderUI() {
  $('heroes').innerHTML = Object.entries(HEROES).map(([k, h]) => `<button class="hero ${k === S.hero ? 'on' : ''}" data-h="${k}"><b>${h.name}</b><i>${h.title}</i></button>`).join('');
  $('moves').innerHTML = MOVES.map(([k, n]) => `<button class="mv ${k === S.move ? 'on' : ''}" data-m="${k}">${n}</button>`).join('');
  const H = HEROES[S.hero], cols = S.colors[S.hero] || {};
  $('bands').innerHTML = H.bands.map(b => `<div class="row"><label>${b.label}</label>${H.sw.map(c => `<button class="sw ${(cols[b.key] || '') === c ? 'on' : ''}" style="background:${c}" data-b="${b.key}" data-c="${c}" aria-label="${c}"></button>`).join('')}<input type="color" data-b="${b.key}" value="${cols[b.key] || b.def}" aria-label="لون مخصص"></div>`).join('');
  $('aura').innerHTML = AURAS.map(c => `<button class="sw ${c === S.aura ? 'on' : ''}" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('');
}
$('heroes').onclick = e => { const b = e.target.closest('[data-h]'); if (b && b.dataset.h !== S.hero) { toast('نحمّل ' + HEROES[b.dataset.h].name + '…'); setHero(b.dataset.h).then(() => toast(HEROES[S.hero].name + ' جاهز')); } };
$('moves').onclick = e => { const b = e.target.closest('[data-m]'); if (b) playMove(b.dataset.m); };
$('bands').onclick = e => { const b = e.target.closest('.sw'); if (!b) return; (S.colors[S.hero] ||= {})[b.dataset.b] = b.dataset.c; renderUI(); applyLook(); };
$('bands').oninput = e => { if (e.target.type === 'color') { (S.colors[S.hero] ||= {})[e.target.dataset.b] = e.target.value; applyLook(); } };
$('aura').onclick = e => { const b = e.target.closest('.sw'); if (b) { S.aura = b.dataset.c; applyLook(); if (S.move !== 'cast') playMove('cast'); } };
$('ht').oninput = e => { S.heights[S.hero] = +e.target.value; applyLook(); };
$('ol').oninput = e => { S.outline = +e.target.value; applyLook(); };
$('nm').oninput = e => { S.names[S.hero] = e.target.value.trim() || HEROES[S.hero].name; $('hname').textContent = S.names[S.hero]; };
$('style').onclick = e => { const b = e.target.closest('[data-s]'); if (b) { S.style = b.dataset.s; applyLook(); } };
$('save').onclick = () => { persist(); toast('انحفظ البطل في هذا الجهاز'); };
$('rnd').onclick = () => {
  const H = HEROES[S.hero], pick = a => a[Math.floor(Math.random() * a.length)];
  S.colors[S.hero] = Object.fromEntries(H.bands.map(b => [b.key, pick(H.sw)]));
  S.aura = pick(AURAS); S.heights[S.hero] = +(1.74 + Math.random() * 0.22).toFixed(2);
  renderUI();
  document.querySelector('[data-a=punch]').textContent=isBlade()?'سيف':'لكمة'
  document.querySelector('[data-a=kick]').textContent=stormHero()?'صاعقة':isBlade()?'علوية':'ركلة'
  document.querySelector('[data-a=flip]').textContent=isBlade()?'دوران':'شقلبة'
  if(isBlade())$('moves').querySelector('[data-m=box]').textContent='سيف'; applyLook(); playMove(pick(['box', 'kick', 'flip', 'cast', 'ninja']));
};
$('reset').onclick = () => { delete S.colors[S.hero]; delete S.heights[S.hero]; delete S.names[S.hero]; S.outline = 0.5; S.style = 'anime'; renderUI(); applyLook(); };
let tt = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2200); }
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || G.on) return;
  if (e.key === 'Enter') { enterArena(); return; }
  if (e.code === 'KeyO') { enterWorld(); return; }
  const i = +e.key; if (i >= 1 && i <= MOVES.length) playMove(MOVES[i - 1][0]);
});

// ---------- ساحة التدريب ----------
const G = {
  on: false, pos: new THREE.Vector3(0, 0, 3), heading: Math.PI, vel: new THREE.Vector3(), y: 0, vy: 0, air: false,
  atk: null, queue: null, loco: '', stop: 0, shake: 0, combo: 0, comboT: 0, maxCombo: 0, score: 0,
  chal: false, timeLeft: 0, lastCam: new THREE.Vector3(), sprintHeld: false, joy: { x: 0, y: 0 },
  bound: 14.4, bc: new THREE.Vector3(), str: '', spin: 0, lock: 0, world: false, hp: 100, max: 100,
};
// حدود الحركة (الساحة، أو منطقة القتال في العالم)
function clampB(p) { const dx = p.x - G.bc.x, dz = p.z - G.bc.z, r = Math.hypot(dx, dz); if (r > G.bound) { p.x = G.bc.x + dx / r * G.bound; p.z = G.bc.z + dz / r * G.bound; } }
const keys = {};
const ATK = {
  punch: { clip: 'box_01', alt: 'box_01_b', from: 0.22, to: 1.6, ts: 1.7, hit: 0.62, ideal: 0.62, arc: 0.95, dmg: 12, kb: 1.0, limb: 'LeftHand', lw: [0.3, 0.7], chain: 0.9, name: 'لكمة' },
  kick: { clip: 'front_kick_01', alt: 'front_kick_01_b', from: 0.3, to: 2.0, ts: 1.75, hit: 0.98, ideal: 0.36, arc: 0.85, dmg: 18, kb: 1.7, limb: 'RightFoot', lw: [0.45, 0.9], chain: 1.45, name: 'ركلة' },
  flip: { clip: 'flip', from: 0.9, to: 3.3, ts: 1.75, hit: 2.18, ideal: 0.68, arc: 1.1, dmg: 28, kb: 2.6, limb: 'LeftFoot', lw: [1.1, 2.3], chain: 2.9, name: 'شقلبة' },
  blast: { clip: 'cast_a_spell', from: 0.5, to: 4.2, ts: 1.7, orb: 2.52, chain: 3.6, name: 'طاقة' },
  // ---- كومبوات (أسلوب أصلي): □ لكمة، △ ركلة، ○ شقلبة ----
  punch2: { clip: 'box_01_b', from: 0.22, to: 1.6, ts: 1.85, hit: 0.62, ideal: 0.62, arc: 1.0, dmg: 13, kb: 1.0, limb: 'LeftHand', lw: [0.3, 0.7], chain: 0.88, name: 'لكمة ٢' },
  rush: { clip: 'box_02', from: 0.5, to: 2.62, ts: 1.9, hits: [0.96, 2.3], ideal: 0.5, arc: 1.15, dmg: 10, kb: 0.9, limb: 'RightHand', lw: [0.6, 1.0], chain: 2.32, name: 'رشق الحجر', call: 'رشق الحجر' },
  meteor: { clip: 'flip', from: 0.9, to: 3.3, ts: 1.8, hit: 2.18, ideal: 0.68, arc: 3.2, aoe: 2.9, dmg: 26, kb: 3.2, limb: 'LeftFoot', lw: [1.1, 2.3], chain: 9, name: 'سقوط النيزك', call: 'سقوط النيزك', ender: true, slam: true },
  launch: { clip: 'front_kick_01_b', from: 0.3, to: 2.0, ts: 1.8, hit: 0.98, ideal: 0.4, arc: 0.95, dmg: 14, kb: 0.5, limb: 'RightFoot', lw: [0.45, 0.9], chain: 1.3, name: 'الركلة الصاعدة', call: 'الركلة الصاعدة', launch: true, ender: true },
  spin: { clip: 'slash', from: 0.95, to: 3.0, ts: 1.85, hits: [1.75, 2.12], ideal: 0.5, arc: 3.2, aoe: 3.1, dmg: 15, kb: 2.2, limb: 'RightHand', lw: [1.3, 1.9], chain: 9, spin: [1.45, 2.35], name: 'دوامة الحجر', call: 'دوامة الحجر', ender: true },
  dash: { clip: 'box_01', from: 0.22, to: 1.45, ts: 1.6, hit: 0.75, ideal: 0.6, dmg: 16, kb: 2.0, limb: 'LeftHand', lw: [0.26, 0.74], chain: 1.0, dashLen: 6, name: 'اندفاع البرق', call: 'اندفاع البرق', ender: true },
};
// سلاسل الأزرار: P = □ ، K = △ ، F = ○
const COMBO = { P: 'punch', PP: 'punch2', PPP: 'rush', PPPP: 'meteor', PK: 'launch', PPK: 'launch', PPPK: 'launch', PF: 'spin', PPF: 'spin', PPPF: 'spin', K: 'kick', F: 'flip' };
// Animated saber and buffered chain for Saqr
const stormHero=()=>hero?.id==='boruto'
const isBlade=()=>hero?.id==='saqr'||stormHero()
const forms=[
 ['شقّ اليمين',1.45,.08,-1.35,.12,13,2.32],
 ['ردّ اليسار',-1.42,.35,1.51,-.29,14,2.48],
 ['فالق السماء',.12,1.63,-.08,-1.18,24,1.85],
 ['صعود الهلال',-1.14,-.98,.87,1,16,2.38],
 ['طعنة البرق',.08,.04,0,.03,18,2.6],
 ['دوّامة النصل',1.56,.17,-1.6,.02,20,2.1],
 ['حُكم الصقر',-.33,1.73,.25,-1.35,39,1.52]
]
const swordMap={K:'edge2',F:'edge5',PK:'edge3',PPK:'edge3',PF:'edge5',PPF:'edge5',PPPF:'edge5'}
forms.forEach(([name,,,,,dmg,ts],i)=>{
 const key='edge'+i;swordMap['P'.repeat(i+1)]=key
 ATK[key]={clip:'slash',alt:'slash_b',from:1.27,to:2.79,ts,hit:1.93,ideal:.82,arc:1.39,dmg,kb:i===6?3.1:.52,limb:'RightHand',lw:[1.29,1.92],chain:i===6?9:2.135,call:name,name,edge:i,ender:i===6, ...([5,6].includes(i)?{aoe:i===6?3.65:3.15}:{}),...(i===5?{spin:[1.46,2.38]}:{})}
})
const stormForms=[
 ['سحب البرق',1.68,-.33,-1.42,.31,14,2.0],
 ['القطع المعاكس',-1.37,.8,1.59,-.49,14,2.8],
 ['صدع السماء',-.15,1.65,.19,-1.34,21,2.2],
 ['نصل صاعد',-1.1,-1.28,.64,1.18,14,2.7],
 ['ومضة مزدوجة',-.34,.12,.51,-.14,11,2.55],
 ['مدار الرعد',1.67,.11,-1.74,.29,18,2.05],
 ['خسوف البرق',1.02,1.55,-1.15,-1.24,38,1.7]
]
let bladeUntil=-1, unsheatheAt=-5
const stormKeys={K:'volt2',F:'volt5',PK:'volt3',PPK:'volt3',PF:'volt5',PPF:'volt5',PPPF:'volt5'}
let buffered=[]
stormForms.forEach(([name,,,,,dmg,ts],i)=>{
 stormKeys['P'.repeat(i+1)]='volt'+i
 ATK['volt'+i]={...ATK['edge'+i],dmg,ts,call:name,name,kb:i===6?4:.54,
 ...(i===4?{hits:[1.72,2.06],chain:2.21}:{}),
 ...(i===6?{aoe:4.25}:{}),...(i===0?{from:1.01}:{}),storm:true}
})
ATK.thunderCut={...ATK.volt2,shock:true,dmg:26,kb:.66,ender:true,name:'صاعقة النصل',call:'صاعقة النصل'}
stormKeys.K='thunderCut'
function drawKatana(){
 if(bladeUntil-T<.53){unsheatheAt=T-Math.max(0,bladeUntil-T);sfx('block',.54)}
 bladeUntil=T+3.4
}
const saber=new THREE.Group(),steel=new THREE.MeshStandardMaterial({color:0xa3eaff,emissive:0x16547b,roughness:.2,metalness:.58}),brass=new THREE.MeshStandardMaterial({color:0xfacc79,emissive:0x563406})
function bladePart(g,m,y){const o=new THREE.Mesh(g,m);o.position.y=y;saber.add(o);return o}
bladePart(new THREE.CylinderGeometry(.028,.03,.37,10),new THREE.MeshStandardMaterial({color:0x071322}),-.02)
for(let j=0;j<6;j++)bladePart(new THREE.CylinderGeometry(.033,.033,.013,10),brass,-.18+j*.055)
bladePart(new THREE.CylinderGeometry(.125,.112,.038,12),brass,.174).scale.z=.62
bladePart(new THREE.BoxGeometry(.085,1.13,.032),steel,.75)
bladePart(new THREE.ConeGeometry(.052,.19,4),steel,1.41).scale.z=.52
bladePart(new THREE.BoxGeometry(.016,1.12,.037),new THREE.MeshBasicMaterial({color:0xceffff}),.75).position.x=.036
scene.add(saber);saber.visible=false
let ribbon=[],rg=new THREE.BufferGeometry(),rv=new Float32Array(12*6),ri=[]
for(let i=0;i<22;i+=2)ri.push(i,i+1,i+2,i+1,i+3,i+2)
rg.setIndex(ri);rg.setAttribute('position',new THREE.BufferAttribute(rv,3))
const stroke=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:0x7cefff,transparent:true,opacity:.54,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}))
stroke.frustumCulled=false;stroke.visible=false;scene.add(stroke)
// Two-link solver. All goals are in world space; pole chooses a natural elbow/knee plane.
const xyz=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), wp=b=>b.getWorldPosition(xyz()),sat=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b)
function joint(a,b,c,goal,pole,w=1){
 if(w<.001)return
 const p=wp(a),q=wp(b),e=wp(c),l=p.distanceTo(q),r=q.distanceTo(e),v=goal.clone().sub(p)
 const d=THREE.MathUtils.clamp(v.length(),Math.abs(l-r)+.0001,l+r-.0002)
 v.normalize();const h=(l*l-r*r+d*d)/(2*d)
 const k=pole.clone().addScaledVector(v,-pole.dot(v)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-h*h))).addScaledVector(v,h)
 aimBone(a,b,k.normalize(),w);aimBone(b,c,goal.clone().sub(wp(b)).normalize(),w)
}
function rigSword(h){
 const grip=h.meshes.find(m=>m.name==='Grip'),caseM=h.meshes.find(m=>m.name==='Sheath')
 const kat=new THREE.Group(),scab=new THREE.Group(),axis=xyz(0,1,0)
 const rigid=(src,parent,pivot,down,scale)=>{
  const g=src.geometry.clone()
  g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight')
  g.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI/2))
  g.translate(...pivot.map(n=>-n));g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(down.normalize(),axis))
  g.scale(1,scale,1)
  const obj=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:src.material.map,side:THREE.DoubleSide,metalness:.23,roughness:.49}))
  obj.castShadow=true;parent.add(obj);src.visible=false
 }
 rigid(grip,kat,[.089,.565,.076],xyz(.054,-1,.01),1.39)
 rigid(caseM,scab,[.089,.553,.076],xyz(.205,-1,-.262),1.59)
 const blade=new THREE.Group();kat.add(blade)
 for(let j=0;j<3;j++){
  const pts=[],idx=[]
  for(let k=0;k<=30;k++){
   let f=k/30,z=.021*f*f,w=.021*(1-.18*f)*(1-sat(f,.91,1))
   for(let p of [-1,1])pts.push(j===0?p*w:j===1?p*.0028+w*.82:p*.003,f*.464,z+(j===2?.004:j===1?.002:p*.004))
   if(k){let m=2*k;idx.push(m-2,m-1,m,m,m-1,m+1)}
  }
  let geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals()
  let part=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:[0xa7c3db,0xffffff,0x57718b][j],emissive:j===1?0xaee5ff:0x355678,roughness:.25,metalness:.39,side:THREE.DoubleSide}))
  blade.add(part)
 }
 h.root.add(kat,scab)
 return {kat,scab,blade,grip,caseM,axis}
}
function swordPose(h,drawn){
 const rig=h.katana??=rigSword(h),{kat,scab,blade,caseM,grip,axis}=rig
 caseM.visible=grip.visible=false
 const b=h.bones,root=h.root,s=root.scale.x,yaw=root.rotation.y,F=xyz(Math.sin(yaw),0,Math.cos(yaw)),R=xyz(F.z,0,-F.x),U=xyz(0,1,0)
 const D=(x,y,z)=>R.clone().multiplyScalar(x).addScaledVector(U,y).addScaledVector(F,z),P=(x,y,z)=>root.position.clone().addScaledVector(D(x,y,z),s)
 const k=h.netSlash??(G.on?G.atk:null), edge=k?.A.edge??(k?.kind==='dash'?4:!G.on&&S.move==='box'?0:-1)
 const a=k?.a.time??h.cur?.time??0,hit=k?.A.hit??1.93,wind=k?.A.from??1.22
 const show=drawn&&!G.ko&&!vortex,attack=show&&edge>=0
 const t=G.on?Math.min(T-unsheatheAt,bladeUntil-T):9
 const draw=show?sat(t,.12,.53):0,grab=show?sat(t,0,.125):0
 const f=edge===4?.5+.5*Math.sin((a-1.89)*9):sat(a,hit-.49,hit+.49)
 const w=attack?sat(a,wind,wind+.29)*(1-sat(a,2.38,2.775)):0
 const vertical=edge===2||edge===6,sign=edge===1||edge===3?1:-1
 let twist=vertical?.29-.62*f:sign*(1-2*f)*.94
 const equip=grab*(1-draw)
 root.updateMatrixWorld(true)
 if(!vortex&&!town.sitting&&!G.air&&(attack||equip||(!G.atk&&G.on&&G.vel.length()<.24&&!G.lock&&!G.ko&&G.stun<=0))){
  const blend=Math.max(w,equip),plant=attack||equip?blend:Math.min(1,(h.standBlend||0))
  if(plant>0){
   let load=w*(.78+.22*Math.sin(Math.PI*f))
   b.Hips.position.y-=.087*load+.024*equip+.009*plant
   root.updateMatrixWorld(true)
   for(const n of ['Hips','Spine','Spine1','Spine2','Neck','Head','RightShoulder','LeftShoulder','RightArm','LeftArm','RightForeArm','LeftForeArm']){
    const tr=h.data.clips.idle.tracks.find(x=>x.name.endsWith(n+'.quaternion'))
    if(tr)b[n].quaternion.slerp(new THREE.Quaternion().fromArray(tr.values),blend)
   }
   root.updateMatrixWorld(true)
   for(let n of ['Spine','Spine1','Spine2']){
    rotateWorld(b[n],U,(twist*w*draw+.65*equip)/3)
    rotateWorld(b[n],R,(.22*load+.13*equip)/3)
   }
   rotateWorld(b.Neck,U,-.63*(twist*w*draw+.65*equip))
   for(let [n,sg] of [['Left',1],['Right',-1]]){
    const p=P(sg*(.083+.049*load),.069,-sg*(.033+.084*load))
    joint(b[n+'UpLeg'],b[n+'Leg'],b[n+'Foot'],p,D(.42*sg,0,1),plant)
    const foot=b[n+'Foot'], inv=caseM.skeleton.boneInverses[sg>0?2:7]
    const desired=new THREE.Quaternion().setFromAxisAngle(U,yaw-Math.PI/2+sg*.16).multiply(new THREE.Quaternion().setFromRotationMatrix(inv).invert())
    foot.quaternion.slerp(foot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired),plant)
    foot.updateMatrixWorld(true)
   }
  }
 }
 const bind=b.Hips.matrixWorld.clone().multiply(caseM.skeleton.boneInverses[64])
 const socket=xyz(.097,.556,-.107).applyMatrix4(bind)
 const dir=D(.07,-.65,-.76).normalize()
 const local=v=>root.worldToLocal(v.clone())
 const orient=(o,v)=>o.quaternion.setFromUnitVectors(axis,v.clone().applyAxisAngle(U,-yaw).normalize())
 scab.position.copy(local(socket));orient(scab,dir)
 let hand=socket.clone().addScaledVector(dir,-.051*s),bladeDir=dir.clone()
 if(show){
  let az=sign*(1.54-3.08*f),el=.69-1.24*f
  if(vertical){az=.16-.33*f;el=1.98-3.07*f}
  if(edge===3)el=-1.03+2.29*f
  if(edge===4){az=.08;el=-.09}
  if(edge===5)el=.06
  const slash=D(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
  const base=G.dive?D(0,-1,.1):G.block?D(.73,.76,.28):G.vel.length()>4?D(-.6,-.46,-.9):D(-.78,-.34,.76)
  const ready=base.normalize().lerp(slash,w).normalize()
  const rest=G.block?P(-.06,.69,.21):P(-.201,.554,.127)
  const strike=vertical?P(-.024,1.025-.468*f,.094+.153*Math.sin(f*Math.PI)):edge===4?P(-.066,.669,.13+.24*f):P(-.037+.241*Math.sin(az),.662+.157*Math.sin(el),.134+.198*Math.cos(az))
  const goal=rest.lerp(strike,w)
  const pull=sat(draw,0,.61),sweep=sat(draw,.38,1)
  hand.addScaledVector(D(-.106,.053,.165),pull*s).lerp(goal,sweep)
  bladeDir.lerp(D(-.12,-.34,-1).normalize(),pull).lerp(ready,sweep).normalize()
  const two=vertical?w*draw:0
  joint(b.RightArm,b.RightForeArm,b.RightHand,hand.clone().addScaledVector(F,-.031*s),D(-1,-1,-.38),grab)
  const palm=xyz(.05,.474,.181).applyMatrix4(caseM.skeleton.boneInverses[57]).applyMatrix4(b.RightHand.matrixWorld)
  hand.lerp(palm,draw)
  let off=socket.clone().addScaledVector(dir,.028*s).lerp(P(.264,.635,-.06-.073*w),draw).lerp(hand.clone().addScaledVector(bladeDir,-.056*s),two)
  joint(b.LeftArm,b.LeftForeArm,b.LeftHand,off,D(.94,-1,-.54),Math.max(equip,w))
  for(const side of ['Right','Left']){
   for(const name of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){
    const finger=b[side+'Hand'+name+i];if(finger)finger.rotateZ((side==='Left'?-1:1)*.47*(side==='Left'?Math.max(equip,two):grab))
   }
  }
 }
 kat.position.copy(local(hand.clone().addScaledVector(bladeDir,.051*s)));orient(kat,bladeDir)
 blade.scale.y=Math.max(.001,draw);blade.visible=draw>.002
 const tip=hand.clone().addScaledVector(bladeDir,.51*s)
 saber.position.copy(hand);saber.quaternion.setFromUnitVectors(axis,bladeDir)
 if(k?.A.shock)zap(hand,tip,0x6eeaff,.09,.07)
 if(POW.blade>0&&G.on){BL.g.position.copy(hand);BL.g.quaternion.copy(saber.quaternion);BL.tip.copy(tip)}
 if(attack&&Math.abs(a-hit)<.49&&draw>.58){
  ribbon.unshift([hand,tip]);ribbon.length=Math.min(ribbon.length,10)
  ribbon.forEach(([p,q],j)=>{p.clone().lerp(q,.54+.44*j/ribbon.length).toArray(rv,j*6);q.toArray(rv,j*6+3)})
  rg.attributes.position.needsUpdate=true;rg.setDrawRange(0,6*(ribbon.length-1));stroke.visible=true
 }else ribbon=[]
}

function bladeStep(){
 let storm=stormHero();clothFlow.value.set(T,hero.ninja)
 let current=storm&&G.on&&G.atk?.A.storm?G.atk.A:null
 $('cutName').hidden=!current
 if(current)$('cutName').textContent=current.name
 if(storm&&G.on&&!vortex&&!G.lock&&(G.block||POW.blade>0))drawKatana()
 let drawn=storm&&(G.on?(T<bladeUntil||G.dive||!!G.atk?.A.storm):S.move==='box')
 if(storm){
  hero.fittings??=hero.meshes.map((m,j)=>/^(Grip|Guard)/.test(m.name)?j:-1).filter(j=>j>=0)
  for(let j of hero.fittings){hero.meshes[j].visible=!drawn;hero.outlines[j].visible=false}
 }
 saber.visible=isBlade()&&!G.ko&&(!storm||drawn)
 stroke.material.color.setHex(storm?0x72cdff:0x7cefff)
 steel.emissive.setHex(storm?0x2859db:0x16547b)
 saber.children[0].material.color.setHex(storm?0xffecd0:0x071322)
 stroke.visible=false
 if(storm){saber.visible=false;swordPose(hero,drawn);return}
 if(!saber.visible){ribbon=[];return}
 let k=G.on?G.atk:null,i=k?.A.edge??(k?.kind==='dash'?4:-1),b=hero.bones
 const heading=hero.root.rotation.y,dir=(a,h)=>new THREE.Vector3(Math.sin(heading+a)*Math.cos(h),Math.sin(h),Math.cos(heading+a)*Math.cos(h))
 let v=dir(-.65,-.46)
 if(i>=0){
 let [,a,h,c,l]=(storm?stormForms:forms)[i],f=THREE.MathUtils.smoothstep(k.a.time,k.A.hit-.44,k.A.hit+.44)
 if(storm&&i===4)f=.5+.5*Math.sin((k.a.time-1.89)*10)
 v=dir(a+(c-a)*f,h+(l-h)*f)
 const w=Math.min(1,(k.a.time-k.A.from)*7,Math.max(0,(k.A.to-k.a.time)*4))
 const reach=dir(i===4?0:(a+(c-a)*f)*.52,i===4?-.13:Math.min(1.18,(h+(l-h)*f)*.74)-.12)
 hero.root.updateMatrixWorld(true)
 aimBone(b.RightArm,b.RightForeArm,reach,w*.94)
 aimBone(b.RightForeArm,b.RightHand,reach,w)
 }else if(G.dive)v=dir(0,-1.46);else if(G.block)v=dir(1.1,.83)
 else if(G.on&&G.vel.length()>5)v=dir(-2.66,-.38)
 let draw=storm&&G.on?THREE.MathUtils.smoothstep(T-unsheatheAt,0,.245):1
 if(storm&&G.on&&!k&&!G.dive)draw=Math.min(draw,THREE.MathUtils.smoothstep(bladeUntil-T,0,.31));if(draw<1){
   let towardsHip=dir(1.29,-.78)
   aimBone(b.RightArm,b.RightForeArm,towardsHip,.9*(1-draw))
   aimBone(b.RightForeArm,b.RightHand,dir(1.22,-.25),1-draw)
   v.lerp(dir(2.7,-1.12),1-draw).normalize()
 }
 const hand=b.RightHand.getWorldPosition(new THREE.Vector3())
 if(storm)hand.addScaledVector(hand.clone().sub(b.RightForeArm.getWorldPosition(new THREE.Vector3())).normalize(),.063)
 
 if(draw<1){
   const sheath=hero.meshes[hero.fittings[0]]
   const socket=new THREE.Vector3(.078,.596,-.089).applyMatrix4(sheath.skeleton.boneInverses[64]).applyMatrix4(b.Hips.matrixWorld)
   hand.lerp(socket,1-draw)
 }
 saber.scale.set(1,storm?.92:1,1)
 for(let j=8;j<saber.children.length;j++){
   let obj=saber.children[j];obj.userData.rest??=obj.position.y
   obj.scale.y=draw;obj.position.y=.174+(obj.userData.rest-.174)*draw
 }
 saber.position.copy(hand);saber.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v)
 if(current?.shock)zap(hand,hand.clone().addScaledVector(v,1.35),0x92eaff,.096,.095);if(POW.blade>0&&G.on){BL.g.position.copy(hand);BL.g.quaternion.copy(saber.quaternion);BL.tip.copy(hand).addScaledVector(v,1.58)}
 if(i>=0&&Math.abs(k.a.time-k.A.hit)<.55){
 ribbon.unshift([hand,v]);ribbon.length=Math.min(12,ribbon.length)
 ribbon.forEach(([p,d],j)=>{let t=j/ribbon.length;p.clone().addScaledVector(d,.36+t).toArray(rv,6*j);p.clone().addScaledVector(d,1.52).toArray(rv,6*j+3)})
 rg.attributes.position.needsUpdate=true;rg.setDrawRange(0,6*(ribbon.length-1));stroke.visible=true
 }else ribbon=[]
}

const BTN = { punch: 'P', kick: 'K', flip: 'F' };
const HEAVY = new Set(['flip', 'blast', 'bolt', 'sandboom', 'meteor', 'spin', 'dive', 'dash', 'orbit', 'ghost', 'blink', 'ult', 'giant']);

// المواد الأنمي للأشياء الثابتة
const toon = c => new THREE.MeshToonMaterial({ color: c, gradientMap });
const olMesh = (() => {
  const m = new THREE.MeshBasicMaterial({ color: 0x140a12, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * 0.014;'); };
  return m;
})();
function withOutline(mesh) { const o = new THREE.Mesh(mesh.geometry, olMesh); mesh.add(o); mesh.castShadow = true; return mesh; }

// ---------- الدمى ----------
const DUMMY_SPOTS = [[2.4, -3.2], [6.2, -5.6], [0.2, -8.6], [8.2, 1.4], [-8.6, -6.4], [-3.4, 6.2]];
const dummies = [];
function makeDummy(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, 3 - z);
  const strawM = toon(0xcaa35c), sackM = toon(0xdcc79e), woodM = toon(0x4a3020), ropeM = toon(0x6b2c22);
  const base = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.18, 16), woodM)); base.position.y = 0.09; g.add(base);
  const pivot = new THREE.Group(); pivot.position.y = 0.18; g.add(pivot);
  const post = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.0, 10), woodM)); post.position.y = 0.5; pivot.add(post);
  const body = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 0.78, 16), strawM)); body.position.y = 1.05; pivot.add(body);
  for (const y of [0.82, 1.28]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.028, 6, 24), ropeM); r.rotation.x = Math.PI / 2; r.position.y = y; pivot.add(r); }
  // دائرة هدف حمراء على الصدر
  const tgt = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.13, 24), new THREE.MeshBasicMaterial({ color: 0xc8322b }));
  tgt.position.set(0, 1.08, 0.315); pivot.add(tgt);
  const arm = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 8), woodM)); arm.rotation.z = Math.PI / 2; arm.position.y = 1.28; pivot.add(arm);
  const head = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), sackM)); head.position.y = 1.66; pivot.add(head);
  // قطع الدمية ندمجها: الجسم رسمة وحدة والحد الأسود رسمة ثانية
  const strawParts = [...pivot.children], allM = toon(0xffffff); allM.vertexColors = true; pivot.clear();
  const one = withOutline(new THREE.Mesh(fuse(strawParts), allM)); one.children[0].geometry = fuse(strawParts.filter(o => o.children.length)); pivot.add(one);
  if (VR_MODE) { one.children[0].visible = false; base.children[0].visible = false; }
  // شريط الصحة
  const bar = new THREE.Group(); bar.position.y = 2.15;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.09), new THREE.MeshBasicMaterial({ color: 0x1a0f14, transparent: true, opacity: 0.8, depthWrite: false }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.055), new THREE.MeshBasicMaterial({ color: 0xf2b84b, depthWrite: false }));
  fill.position.z = 0.001; bar.add(bg, fill); g.add(bar);
  g.visible = false; scene.add(g);
  const d = { g, pivot, bar, fill, mats: [allM], hp: 100, max: 100, tx: 0, tz: 0, vx: 0, vz: 0, flash: 0, dead: 0, pop: 1, r: 0.34, x, z };
  dummies.push(d); return d;
}
DUMMY_SPOTS.forEach(([x, z]) => makeDummy(x, z));
function hitDummy(d, dir, dmg, kb, at) {
  d.hp -= dmg; d.flash = 1;
  d.vx += dir.z * kb * 5; d.vz += -dir.x * kb * 5;
  if (d.hp <= 0) breakDummy(d, dir);
}
function breakDummy(d, dir) {
  d.dead = 3.2; d.pivot.visible = false; d.bar.visible = false;
  const top = new THREE.Vector3(d.x, 1.1, d.z);
  for (let i = 0; i < 9; i++) spawnDebris(top, dir, i);
  burst(top, 60, 0xffd27a, 5.5, 0.9);
  ringFx(top, 0xffffff, 1.6);
  G.score += 50; floatText(top.clone().setY(2.3), '+٥٠ تحطيم', 'big');
  G.shake = Math.min(1, G.shake + 0.55); sfx('break');
}

// ---------- مؤثرات: شرر، حلقات ضربة، شظايا ----------
const SP = (() => {
  const n = 600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ size: 0.09, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false; scene.add(pts);
  const P = Array.from({ length: n }, () => ({ life: 0, max: 1, x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, c: new THREE.Color() }));
  return { n, pos, col, g, P, i: 0 };
})();
const _c = new THREE.Color();
function burst(at, count, color, spd, life, grav = 9) {
  _c.set(color);
  for (let k = 0; k < count; k++) {
    const p = SP.P[SP.i = (SP.i + 1) % SP.n];
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u), s = spd * (0.35 + Math.random() * 0.65);
    Object.assign(p, { life: life * (0.5 + Math.random() * 0.5), x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * r * s, vy: u * s + spd * 0.3, vz: Math.sin(a) * r * s, g: grav });
    p.max = p.life; p.c.copy(_c);
  }
}
function updSparks(dt) {
  for (let k = 0; k < SP.n; k++) {
    const p = SP.P[k];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.g * dt; p.vx *= 0.97; p.vz *= 0.97;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.3; }
      const f = Math.max(0, p.life / p.max);
      SP.col[k * 3] = p.c.r * f; SP.col[k * 3 + 1] = p.c.g * f; SP.col[k * 3 + 2] = p.c.b * f;
    } else { p.y = -99; SP.col[k * 3] = SP.col[k * 3 + 1] = SP.col[k * 3 + 2] = 0; }
    SP.pos[k * 3] = p.x; SP.pos[k * 3 + 1] = p.y; SP.pos[k * 3 + 2] = p.z;
  }
  SP.g.attributes.position.needsUpdate = true; SP.g.attributes.color.needsUpdate = true;
}
const rings = Array.from({ length: 8 }, () => {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.7, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.visible = false; scene.add(m); return { m, t: 0, s: 1 };
});
let ringI = 0;
function ringFx(at, color, s = 1) {
  const r = rings[ringI = (ringI + 1) % rings.length];
  r.m.position.copy(at); r.m.material.color.set(color); r.t = 1; r.s = s; r.m.visible = true;
}
function updRings(dt) {
  for (const r of rings) {
    if (!r.m.visible) continue;
    r.t -= dt * 3.2; if (r.t <= 0) { r.m.visible = false; continue; }
    r.m.lookAt(camera.position); r.m.scale.setScalar(r.s * (0.25 + (1 - r.t) * 1.2)); r.m.material.opacity = r.t;
  }
}
const debris = Array.from({ length: 27 }, (_, i) => {
  const m = withOutline(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34 + (i % 3) * 0.12, 0.08), toon(i % 2 ? 0xcaa35c : 0x4a3020)));
  m.visible = false; scene.add(m); return { m, t: 0, v: new THREE.Vector3(), w: new THREE.Vector3() };
});
let debI = 0;
function spawnDebris(at, dir, i) {
  const d = debris[debI = (debI + 1) % debris.length];
  d.m.position.copy(at).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4));
  d.v.set(dir.x * 4 + (Math.random() - 0.5) * 5, 3 + Math.random() * 4, dir.z * 4 + (Math.random() - 0.5) * 5);
  d.w.set(Math.random() * 14, Math.random() * 14, Math.random() * 14); d.t = 2.4; d.m.visible = true; d.m.scale.setScalar(1);
}
function updDebris(dt) {
  for (const d of debris) {
    if (!d.m.visible) continue;
    d.t -= dt; if (d.t <= 0) { d.m.visible = false; continue; }
    d.v.y -= 14 * dt; d.m.position.addScaledVector(d.v, dt);
    if (d.m.position.y < 0.05) { d.m.position.y = 0.05; d.v.y *= -0.35; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.6); }
    d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
    if (d.t < 0.5) d.m.scale.setScalar(d.t / 0.5);
  }
}

// ---------- كرة الطاقة ----------
const orbs = [];
function spawnOrb() {
  const hand = hero.bones.RightHand.getWorldPosition(new THREE.Vector3());
  const fwd = new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading));
  spawnOrbAt(hand, fwd, S.aura, 'p', 15);
}
function spawnOrbAt(hand, fwd, color, owner, speed, dmg) {
  const col = new THREE.Color(color);
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.16, 20, 14), new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(2.2) }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 14), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  core.add(glow);
  fxLight(hand, col, 6, 1.4, core);
  core.position.copy(hand).addScaledVector(fwd, 0.25); core.position.y = Math.max(0.9, hand.y);
  scene.add(core);
  orbs.push({ m: core, v: fwd.clone().multiplyScalar(speed), life: 1.3, col, owner, dmg });
  burst(core.position, 26, col, 3, 0.4, 0);
  sfx('blast'); G.shake = Math.min(1, G.shake + 0.2);
}
function updOrbs(dt) {
  for (let i = orbs.length - 1; i >= 0; i--) {
    const o = orbs[i];
    o.life -= dt; o.m.position.addScaledVector(o.v, dt);
    o.m.rotation.y += dt * 8; o.m.children[0].scale.setScalar(1 + Math.sin(T * 30) * 0.12);
    if (Math.random() < 0.9) burst(o.m.position, 2, o.col, 0.8, 0.35, 0);
    let hit = null, hitP = false;
    if (o.owner !== 'p') { if (!G.ko && G.y < 1 && Math.hypot(G.pos.x - o.m.position.x, G.pos.z - o.m.position.z) < 0.6) hitP = true; }
    else for (const d of targets()) if (!d.dead && Math.hypot(d.x - o.m.position.x, d.z - o.m.position.z) < d.r + 0.3) { hit = d; break; }
    const out = Math.hypot(o.m.position.x - G.bc.x, o.m.position.z - G.bc.z) > G.bound + 0.8;
    if (hit || hitP || o.life <= 0 || out) {
      const dir = o.v.clone().setY(0).normalize();
      burst(o.m.position, 70, o.col, 6, 0.8, 4); ringFx(o.m.position, o.col, 2.2);
      if (hitP) playerHit(dir, o.dmg || 14, true, o.m.position.clone(), R);
      else if (hit) hitTarget(hit, dir, o.dmg||(hit.isRival ? 30 : 35), 3.2, o.m.position.clone(), 'blast');
      else sfx('poof');
      scene.remove(o.m); o.m.traverse(c => { c.geometry?.dispose(); c.material?.dispose?.(); }); orbs.splice(i, 1);
    }
  }
}

// ---------- أرقام الضرر ----------
const fx = [];
const _p = new THREE.Vector3();
function floatText(at, txt, cls = '') {
  const el = document.createElement('div'); el.className = 'dmg ' + cls; el.textContent = txt;
  $('hud').appendChild(el); fx.push({ el, at: at.clone(), t: 0, L: cls.includes('tech') ? 1.7 : 0.95 });
}
function updFloat(dt) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i]; f.t += dt; f.at.y += dt * 0.9;
    _p.copy(f.at).project(camera);
    const x = (_p.x * 0.5 + 0.5) * innerWidth, y = (-_p.y * 0.5 + 0.5) * innerHeight;
    f.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(${f.t < 0.12 ? 0.6 + f.t * 4 : 1})`;
    f.el.style.opacity = f.t > f.L - 0.35 ? Math.max(0, (f.L - f.t) / 0.35) : 1;
    if (f.t > f.L || _p.z > 1) { f.el.remove(); fx.splice(i, 1); }
  }
}
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);

// ---------- الصوت ----------
let AC = null, muted = false;
function ac() {
  if (!AC) { try { AC = new AudioContext(); } catch (e) { return null; } }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
let NB = null;
function noise(a) {
  if (!NB) { NB = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate); const d = NB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = a.createBufferSource(); s.buffer = NB; return s;
}
function env(a, g, t, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function tone(a, t, f0, f1, dur, peak, type = 'sine') {
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(a, g, t, peak, dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function nz(a, t, type, f0, f1, dur, peak, q = 1) {
  const s = noise(a), f = a.createBiquadFilter(), g = a.createGain(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(a, g, t, peak, dur); s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + 0.02);
}
function sfx(k, v = 1) {
  if (muted) return; const a = ac(); if (!a) return; const t = a.currentTime;
  if (k === 'hit') { tone(a, t, 160, 45, 0.16, 0.55 * v); nz(a, t, 'lowpass', 2400, 400, 0.09, 0.35 * v); }
  else if (k === 'heavy') { tone(a, t, 120, 35, 0.28, 0.7); nz(a, t, 'lowpass', 3000, 300, 0.16, 0.45); }
  else if (k === 'whoosh') nz(a, t, 'bandpass', 700, 2600, 0.2, 0.16, 1.4);
  else if (k === 'blast') { tone(a, t, 240, 900, 0.25, 0.12, 'sawtooth'); nz(a, t, 'bandpass', 900, 3000, 0.3, 0.14, 2); }
  else if (k === 'charge') tone(a, t, 180, 520, 0.7, 0.08, 'triangle');
  else if (k === 'break') { tone(a, t, 90, 30, 0.45, 0.7); nz(a, t, 'lowpass', 1800, 200, 0.45, 0.6); }
  else if (k === 'poof') nz(a, t, 'lowpass', 1500, 200, 0.3, 0.3);
  else if (k === 'jump') tone(a, t, 260, 520, 0.12, 0.07, 'triangle');
  else if (k === 'land') nz(a, t, 'lowpass', 700, 120, 0.12, 0.25);
  else if (k === 'block') { tone(a, t, 1300, 700, 0.12, 0.12, 'square'); nz(a, t, 'highpass', 3000, 5000, 0.08, 0.2); }
  else if (k === 'fire') { nz(a, t, 'lowpass', 300, 2200, 0.45, 0.35 * v); tone(a, t, 90, 50, 0.35, 0.3 * v); }
  else if (k === 'thunder') { nz(a, t, 'highpass', 2000, 6000, 0.08, 0.6); nz(a, t + 0.03, 'lowpass', 3500, 120, 1.1, 0.8); tone(a, t, 70, 30, 0.9, 0.6); }
  else if (k === 'wind') { nz(a, t, 'bandpass', 350, 1100, 2.8, 0.28, 0.8); nz(a, t, 'bandpass', 900, 2500, 2.6, 0.12, 2); }
  else if (k === 'clone') { tone(a, t, 500, 1300, 0.3, 0.1, 'triangle'); nz(a, t, 'lowpass', 1200, 200, 0.4, 0.25); }
  else if (k === 'tick') tone(a, t, 900, 900, 0.06, 0.06, 'square');
}

// ---------- الضربات ----------
function registerHit(d, dir, dmg, kb, at, label) {
  G.combo++; G.comboT = 2.2; G.maxCombo = Math.max(G.maxCombo, G.combo);
  const mult = 1 + Math.floor(G.combo / 5) * 0.5;
  const pts = Math.round(dmg * mult);
  G.score += pts;
  hitDummy(d, dir, dmg, kb, at); G.en = Math.min(100, G.en + 3); rumble(0.2, 0.35, 60);
  const heavy = dmg >= 25;
  burst(at, heavy ? 40 : 22, heavy ? S.aura : 0xfff1c2, heavy ? 5 : 3.6, 0.45);
  ringFx(at, heavy ? S.aura : 0xffffff, heavy ? 1.4 : 0.9);
  floatText(at.clone().setY(at.y + 0.3), AR(pts), heavy ? 'big' : '');
  G.stop = heavy ? 0.11 : 0.065; G.shake = Math.min(1, G.shake + (heavy ? 0.45 : 0.25));
  sfx(heavy ? 'heavy' : 'hit');
  updHud(true);
}
function nearestTarget(dirHint, maxD = 4.4) {
  let best = null, bs = 1e9;
  for (const d of targets()) {
    if (d.dead) continue;
    const dx = d.x - G.pos.x, dz = d.z - G.pos.z, dist = Math.hypot(dx, dz);
    if (dist > maxD) continue;
    const ang = Math.acos(Math.max(-1, Math.min(1, (dx * dirHint.x + dz * dirHint.z) / (dist || 1))));
    if (ang > 1.3) continue;
    const sc = dist + ang * 1.5; if (sc < bs) { bs = sc; best = d; }
  }
  return best;
}
const _f = new THREE.Vector3();
function startAttack(kind) {if(hero?.id==='gojo'&&kind==='punch'&&!G.air)return castV(5);
  if (!hero || G.stun > 0 || G.ko || G.block || G.cd > 0 || G.lock || (G.duel && R.ko)) return;
  // في الهوا + □ = هبوط الصقر
  if (G.air) { if (kind === 'punch' && !G.dive && G.y > 0.35) startDive(); return; }
  if (G.atk) {
    // نخزن الضغطة ونربطها بعد لحظة الضربة (كومبو)
    // نخزن آخر ضغطة طول الحركة (تخزين مدخلات مريح للكومبو)
    if(G.atk.A.edge!=null&&G.atk.A.edge!==6){if(!G.queue)G.queue=kind;else if(buffered.length<5)buffered.push(kind)}
    else if (G.atk.A.chain < 9 || G.atk.kind === 'tech') G.queue = kind;
    return;
  }
  // نحدد الحركة من سلسلة الأزرار
  if (kind === 'punch' && Math.hypot(G.vel.x, G.vel.z) > 6.2 && !G.str) kind = 'dash';
  else if (BTN[kind]) {
    const c = BTN[kind]; let st = (G.str || '') + c;
    const map=stormHero()?stormKeys:isBlade()?swordMap:COMBO;
    if (!map[st]) st = c;
    G.str = st; kind = map[st];
  }
  if(stormHero()&&kind!=='blast')drawKatana()
  const A = ATK[kind];
  if (A.ender || A.edge===3 && G.str.endsWith("K") || A.edge===5 && G.str.endsWith("F")) G.str = '';
  if (A.call&&!A.storm) { hitText(new THREE.Vector3(G.pos.x, 2.5, G.pos.z), A.call, 'tech'); }
  const inDir = moveInput();
  const hint = inDir.lengthSq() > 0.01 ? inDir.normalize() : _f.set(Math.sin(G.heading), 0, Math.cos(G.heading)).clone();
  const tgt = kind === 'blast' ? nearestTarget(hint, 14) : nearestTarget(hint);
  let lunge = 0, face = Math.atan2(hint.x, hint.z);
  const s = hero.root.scale.x;
  if (tgt) {
    face = Math.atan2(tgt.x - G.pos.x, tgt.z - G.pos.z);
    if (A.ideal != null) lunge = Math.max(-0.3, Math.min(kind === 'flip' || kind === 'meteor' ? 3 : 2.3, Math.hypot(tgt.x - G.pos.x, tgt.z - G.pos.z) - (A.ideal * s + tgt.r)));
  } else if (A.ideal != null) lunge = kind === 'flip' || kind === 'meteor' ? 1.6 : 0.35;
  if (A.aoe) lunge = Math.min(lunge, 1.2);
  if (A.dashLen) { lunge = A.dashLen; if (!tgt) face = G.heading; rumble(0.3, 0.6, 160); }
  // التبديل بين نسختين من نفس الحركة يخلي الكومبو سلس
  let clip = A.clip;
  if (A.alt && G.lastClip === A.clip) clip = A.alt;
  G.lastClip = clip;
  const a = hero.acts[clip];
  a.reset(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.time = A.storm&&T-unsheatheAt<.03?.66:A.from; a.timeScale = A.ts; a.setEffectiveWeight(1); a.play();
  if (hero.cur && hero.cur !== a) hero.cur.crossFadeTo(a, 0.12, false);
  hero.cur = a; G.loco = '';
  G.atk = { A, kind, a, face, lunge, done: false, moved: 0, tgt, hi: 0, from: G.pos.clone() };
  G.queue = null;
  if (G.duel) rivalNotice(kind);
  if (G.world) foesNotice(kind);
  sfx(kind === 'blast' ? 'charge' : 'whoosh');
}
function updAttack(dt) {if(G.atk?.limit!=null)return vStrike(G.atk,dt);if(G.atk?.ofa!=null)return smashTick(G.atk,dt);
  const k = G.atk; if (!k) return;
  const A = k.A, t = k.a.time, s = hero.root.scale.x;
  // يلتف بسرعة نحو الهدف
  G.heading = turnTo(G.heading, k.face, dt * 16);
  // اندفاع للأمام في نافذة الحركة
  if (A.lw && k.lunge) {
    const f = Math.max(0, Math.min(1, (t - A.lw[0]) / (A.lw[1] - A.lw[0])));
    const want = k.lunge * (f * f * (3 - 2 * f));
    const step = want - k.moved; k.moved = want;
    G.pos.x += Math.sin(G.heading) * step; G.pos.z += Math.cos(G.heading) * step;
  }
  // دوران الجسم في دوامة الحجر
  if (A.spin) { const f = Math.max(0, Math.min(1, (t - A.spin[0]) / (A.spin[1] - A.spin[0]))); G.spin = -f * f * (3 - 2 * f) * Math.PI * 2; if (f > 0 && f < 1 && Math.random() < 0.6) burst(new THREE.Vector3(G.pos.x, 0.9, G.pos.z), 3, S.aura, 4, 0.35, 0); }
  if (A.dashLen && t > A.lw[0] && t < A.lw[1]) burst(new THREE.Vector3(G.pos.x, 1, G.pos.z), 4, S.aura, 0.6, 0.45, 0);
  const hits = A.hits || (A.hit != null ? [A.hit] : null);
  if (hits && k.hi < hits.length && t >= hits[k.hi]) {
    if(A.storm){
      const center=G.pos.clone().setY(1), tip=saber.position.clone().addScaledVector(new THREE.Vector3(0,1.3,0).applyQuaternion(saber.quaternion),1)
      if(A.edge===6){
       for(let j=0;j<6;j++){let p=G.pos.clone().add(new THREE.Vector3(3*Math.sin(j*1.047),.08,3*Math.cos(j*1.047)));zap(center.clone().setY(5),p,0x81ceff,.31,.31)}
       ringFx(G.pos.clone().setY(.08),0x4dbaff,4.25);sfx('thunder')
      }else zap(saber.position.clone(),tip,0x78d4ff,.14,.11)
      burst(tip,10,0x65caff,2,.23)
    }
    k.hi++; if (k.hi >= hits.length) k.done = true;
    const fwd = _f.set(Math.sin(G.heading), 0, Math.cos(G.heading));
    const limb = hero.bones[A.limb]?.getWorldPosition(new THREE.Vector3());
    let n = 0;
    for (const d of targets()) {
      if (d.dead) continue;
      let dx = d.x - G.pos.x, dz = d.z - G.pos.z, dist = Math.hypot(dx, dz);
      if (A.dashLen) {
        // كل اللي في طريق الاندفاع
        const ax = k.from.x, az = k.from.z, bx = G.pos.x - ax, bz = G.pos.z - az, L2 = bx * bx + bz * bz || 1;
        const u = Math.max(0, Math.min(1, ((d.x - ax) * bx + (d.z - az) * bz) / L2));
        if (Math.hypot(d.x - ax - bx * u, d.z - az - bz * u) > d.r + 1.1 && dist > A.ideal * s + d.r + 0.55) continue;
        if (dist < 0.05) { dx = fwd.x; dz = fwd.z; dist = 1; }
      } else if (A.aoe) { if (dist > A.aoe + d.r) continue; }
      else {
        if (dist > A.ideal * s + d.r + 0.55 + (POW.blade > 0 ? 0.75 : 0)) continue;
        const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fwd.x + dz * fwd.z) / (dist || 1))));
        if (ang > A.arc) continue;
      }
      const dir = new THREE.Vector3(dx, 0, dz).normalize();
      const at = new THREE.Vector3(d.x - dir.x * d.r, limb ? Math.min(1.75, Math.max(0.7, limb.y)) : 1.1, d.z - dir.z * d.r);
      const bl = POW.blade > 0 && !A.orbit;
      const hpBefore=d.hp;hitTarget(d, dir, bl ? Math.round(A.dmg * 1.5) : A.dmg, A.kb, at, A.storm&&A.edge===3?'launch':A.storm&&A.edge===6?'meteor':k.kind); n++;
      if((A.shock||A.storm&&A.edge===6)&&d.hp<hpBefore)discharge(d,at);if (bl) bladeArc(d, at);
    }
    if (A.orbit) orbitImpact();
    if (A.slam || A.aoe) { const c = new THREE.Vector3(G.pos.x, 0.1, G.pos.z); ringFx(c, S.aura, A.aoe * 1.1); burst(c, 40, 0xe8c890, 5, 0.7, 6); G.shake = Math.max(G.shake, 0.5); rumble(0.6, 0.8, 180); }
    multiHit(n);
    if (!n) sfx('whoosh', 0.6);
  }
  if (A.tech && !k.done) {
    aura.k = Math.min(1, aura.k + dt * 3.5);
    if (t >= A.rel) { k.done = true; releaseTech(A.tech, 'p'); if (G.atk !== k) return; }
  }
  if (!k.done && A.orb != null) {
    // تجميع الطاقة قبل الإطلاق
    aura.k = Math.min(1, aura.k + dt * 3);
    if (t >= A.orb) { k.done = true; spawnOrb(); }
  }
  if (G.queue && t >= A.chain) { const q = G.queue; G.atk = null; G.spin=0;startAttack(q);if(G.atk?.A.edge!=null&&G.atk.A.edge<6)G.queue=buffered.shift()||null;else buffered=[];return; }
  if (t >= A.to - 0.02 || !k.a.isRunning()) { G.atk = null; G.lastClip = null; G.str = ''; G.spin = 0; }
}
// ضربة جماعية: ٣ أعداء أو أكثر بحركة وحدة
function multiHit(n) {
  if (n < 3) return;
  hitText(new THREE.Vector3(G.pos.x, 2.9, G.pos.z), 'ضربة جماعية ×' + AR(n), 'tech');
  G.stop = Math.max(G.stop, 0.12); rumble(0.8, 0.9, 200);
  if (G.world) questEvent('multi', n);
}
// هبوط الصقر: في الهوا + □
function startDive() {
  if(stormHero())drawKatana()
  G.dive = true; G.vy = Math.min(G.vy, -15); G.str = '';
  hitText(new THREE.Vector3(G.pos.x, G.y + 2.2, G.pos.z), 'هبوط الصقر', 'tech');
  const a = playOn(hero, G, 'flip', { once: true, from: 1.7, ts: 1.4, fade: 0.06 }); sfx('whoosh');
  if (G.world) foesNotice('dive');
}
function diveImpact() {
  const c = new THREE.Vector3(G.pos.x, 0.1, G.pos.z);
  let n = 0;
  for (const d of targets()) {
    if (d.dead) continue;
    const dx = d.x - G.pos.x, dz = d.z - G.pos.z, dist = Math.hypot(dx, dz);
    if (dist > 2.9 + d.r) continue;
    const dir = (dist > 0.05 ? new THREE.Vector3(dx, 0, dz) : new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading))).normalize();
    hitTarget(d, dir, 22, 2.8, new THREE.Vector3(d.x, 1, d.z), 'dive'); n++;
  }
  ringFx(c, S.aura, 3.2); ringFx(c.clone().setY(0.4), 0xffffff, 2); burst(c, 70, 0xe8c890, 6.5, 0.9, 7); burst(c, 30, S.aura, 4, 0.6, 2);
  fxLight(c.clone().setY(1), S.aura, 10, 0.5);
  G.shake = Math.max(G.shake, 0.65); G.stop = Math.max(G.stop, 0.1); sfx('heavy'); rumble(1, 1, 240);
  multiHit(n);
  G.stun = 0.25; G.loco = '';
}

// ---------- الإدخال ----------
function moveInput() {
  let f = 0, r = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1; if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) r += 1; if (keys.KeyA || keys.ArrowLeft) r -= 1;
  f += -G.joy.y; r += G.joy.x;
  if (PAD.on) { f += -PAD.ly; r += PAD.lx; }
  const cf = VRS.on ? VRS.fwd.clone() : new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
  const cr = new THREE.Vector3(-cf.z, 0, cf.x);
  const v = cf.multiplyScalar(f).addScaledVector(cr, r);
  if (v.lengthSq() > 1) v.normalize();
  return v;
}
function turnTo(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * Math.min(1, k); }
function jump() {
 if(town.on&&town.sitting){town.stand=true;return}
 if(town.on&&G.air&&!town.airStep&&!G.dive&&!G.lock){G.vy=9.6;town.airStep=1;sfx('jump');burst(G.pos.clone().setY(G.y),18,0xb9eaff,3,.4);return}
  if (!hero || G.air || G.atk || G.stun > 0 || G.ko || G.cd > 0 || G.block || G.lock) return;
  G.air = true; G.vy = town.on?9.9:6.4; G.str = ''; G.dive = false; sfx('jump');
  const a = hero.acts.jump;
  a.reset(); a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.time = 0.5; a.timeScale = 0; a.setEffectiveWeight(1); a.play();
  if (hero.cur && hero.cur !== a) hero.cur.crossFadeTo(a, 0.1, false);
  hero.cur = a; G.loco = '';
}
document.addEventListener('keydown', e => {
  if (!G.on || e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if(town.on&&town.sitting&&['Space','Enter','KeyE','KeyJ'].includes(e.code)){town.stand=true;e.preventDefault();return}
  if(town.on&&e.code==='KeyE'&&!W.dlg){climb();return}
  if(town.on&&e.code==='KeyB'&&!G.lock&&!G.atk){enterTown();return}
  if (e.repeat) return;
  if (W.dlg && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); nextDlg(); return; }
  if (e.code === 'Space') { e.preventDefault(); jump(); }
  else if (e.code === 'KeyE' && G.world) interact();
  else if (e.code === 'KeyJ') startAttack('punch');
  else if (e.code === 'KeyK') startAttack('kick');
  else if (e.code === 'KeyL') startAttack('flip');
  else if (e.code === 'KeyH') useHeal();
  else if (e.code === 'KeyI' || e.code === 'KeyE') startAttack('blast');
  else if (e.code === 'Escape') exitArena();
});
document.addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; G.joy.x = G.joy.y = 0; G.sprintHeld = false; });
// نقرة سريعة على الشاشة = لكمة، الزر اليمين = ركلة
let pd = null;
canvas.addEventListener('pointerdown', e => { pd = { x: e.clientX, y: e.clientY, t: performance.now(), b: e.button }; });
canvas.addEventListener('pointerup', e => {
  if (!G.on || !pd) return;
  if (Math.hypot(e.clientX - pd.x, e.clientY - pd.y) < 7 && performance.now() - pd.t < 300) { if (W.dlg) nextDlg(); else startAttack(pd.b === 2 ? 'kick' : 'punch'); }
  pd = null;
});
canvas.addEventListener('contextmenu', e => { if (G.on) e.preventDefault(); });
// عصا التحكم للجوال
{
  const joy = $('joy'), knob = joy.firstElementChild; let id = null, cx = 0, cy = 0;
  joy.addEventListener('pointerdown', e => { id = e.pointerId; joy.setPointerCapture(id); const r = joy.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; mv(e); });
  const mv = e => {
    if (e.pointerId !== id) return;
    let x = (e.clientX - cx) / 50, y = (e.clientY - cy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    G.joy.x = x; G.joy.y = y; knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
  };
  joy.addEventListener('pointermove', mv);
  const up = e => { if (e.pointerId !== id) return; id = null; G.joy.x = G.joy.y = 0; knob.style.transform = ''; };
  joy.addEventListener('pointerup', up); joy.addEventListener('pointercancel', up);
  const bb = $('pads').querySelector('[data-a=block]');
  bb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); G.blockHeld = true; bb.classList.add('on'); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) bb.addEventListener(ev, () => { G.blockHeld = false; bb.classList.remove('on'); });
  $('pads').addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-a]'); if (!b) return; e.preventDefault();
    const a = b.dataset.a;
    if (a === 'jump') jump(); else if (a === 'sprint') { G.sprintHeld = !G.sprintHeld; b.classList.toggle('on', G.sprintHeld); } else startAttack(a);
  });
}

// ---------- الدخول والخروج ----------
function camBehind() {
  const back = new THREE.Vector3(-Math.sin(G.heading), 0, -Math.cos(G.heading));
  controls.target.set(G.pos.x, G.y + 1.25, G.pos.z);
  camera.position.copy(controls.target).addScaledVector(back, 5.6).add(new THREE.Vector3(0, 1.5, 0));
  G.lastCam.copy(G.pos);
}
function enterArena() {clearLeafFX();quitTown();
  bladeUntil=-1;
  if (!hero) return;
  ac();
  if (G.world) leaveWorld();
  if (G.duel) endDuel();
  G.vel.set(0,0,0);G.lock=0;G.str='';G.ko=false;G.stun=0;G.cd=0;G.spin=0;G.dive=false;G.block=false;clearTech(); G.en = 60;
  G.on = true; window.__arena = true; document.body.classList.add('arena');
  G.pos.set(0, 0, 3); G.heading = Math.PI; G.y = 0; G.vy = 0; G.air = false; G.atk = null; G.queue = null; G.loco = '';
  G.combo = 0; G.comboT = 0; G.score = 0; G.maxCombo = 0; G.chal = false;
  dummies.forEach((d, i) => { placeDummy(d, DUMMY_SPOTS[i][0], DUMMY_SPOTS[i][1], 0, 3); resetDummy(d); d.g.visible = true; });
  G.bound = 14.4; G.bc.set(0, 0, 0); G.hp = G.max = 100; G.heals = 5;
  Object.values(hero.acts).forEach(a => a.stop()); hero.cur = null;
  groundTex.offset.set(0, 0);
  controls.minDistance = 2.5; controls.maxDistance = 12; controls.maxPolarAngle = Math.PI * 0.605;
  camera.fov = 50; resize(); camBehind();
  setLoco('idle', 0);
  updHud(); $('res').hidden = true;
  toast(stormHero()?'السيف J أو □  •  الصاعقة K أو △  •  الدوّامة 5 أو L1 + R1':isBlade()?'اضرب بالسيف  □ أو J  •  علوية △ أو K  •  دوران ○ أو L':'اضرب الدمى! J لكمة • K ركلة • L شقلبة • I طاقة');
}
function exitArena() {clearLeafFX();stopVortex();quitTown();
  if (G.world) leaveWorld();
  if (G.duel) endDuel();
  clearTech();
  G.on = false; window.__arena = false; document.body.classList.remove('arena');
  dummies.forEach(d => (d.g.visible = false));
  orbs.splice(0).forEach(o => scene.remove(o.m));
  G.y=0;G.vel.set(0,0,0);G.atk=null;G.air=false;hero.root.position.set(0, 0, 0); hero.root.rotation.y = 0;
  aura.pts.position.set(0, 0, 0); aura.light.position.set(0, 1.1, 0.4); ring.position.set(0, 0.02, 0);
  speed.lines.position.set(0, 0, 0); speed.lines.rotation.y = 0;
  key.position.set(4, 6, 5); key.target.position.set(0, 0, 0);
  controls.minDistance = 1.6; controls.maxDistance = 11; controls.maxPolarAngle = Math.PI * 0.53;
  camera.fov = 32; resize();
  camera.position.set(2.6, 1.7, 6.2); controls.target.set(0, hero.root.scale.x * 0.55, 0);
  hero.cur = null; Object.values(hero.acts).forEach(a => a.stop()); playMove(S.move || 'idle', true);
  $('res').hidden = true;
}
function resetDummy(d) { d.hp = d.max; d.dead = 0; d.tx = d.tz = d.vx = d.vz = 0; d.flash = 0; d.pivot.visible = true; d.bar.visible = true; d.pop = 1; }
function startChallenge() {if(vortex)return;
  if (G.duel) endDuel();
  enterArena(); G.chal = true; G.timeLeft = 60; updHud();
  toast('تحدي الدقيقة: حطّم أكبر عدد واجمع نقاط!');
}
function endChallenge() {
  G.chal = false;
  const best = Math.max(S.best || 0, G.score); const rec = G.score > (S.best || 0);
  S.best = best; persist();
  $('resScore').textContent = AR(G.score); $('resCombo').textContent = AR(G.maxCombo); $('resBest').textContent = AR(best);
  $('resRec').hidden = !rec; $('res').hidden = false;
}
$('enter').onclick = enterArena;
$('back').onclick = exitArena;
$('chal').onclick = startChallenge;
$('again').onclick = startChallenge;
$('resClose').onclick = () => { $('res').hidden = true; };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? '🔇' : '🔊'; };

let lastSec = -1;
function updHud(pulse) {
  $('score').textContent = AR(G.score);
  const c = $('combo');
  if (G.combo >= 2) { c.hidden = false; $('comboN').textContent = AR(G.combo); const mu = 1 + Math.floor(G.combo / 5) * 0.5; $('comboM').textContent = mu > 1 ? 'نقاط ×' + AR(mu) : ''; if (pulse) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  else c.hidden = true;
  $('timer').hidden = !G.chal;
  if (G.chal) { const s = Math.ceil(G.timeLeft); $('timer').textContent = AR(s); if (s !== lastSec && s <= 5) sfx('tick'); lastSec = s; }
}

// ---------- النزال: خصم يقاتل ويدافع ----------
// الخصم هو البطل الثاني من العشيرة (إذا لعبت بصقر يطلع لك رعد، والعكس)
const DIFF = {
  easy: { name: 'سهل', react: 0.25, guard: 0.3, aggro: 0.45, cool: [1.2, 2.0], dmg: 0.75 },
  mid: { name: 'متوسط', react: 0.45, guard: 0.45, aggro: 0.65, cool: [0.7, 1.4], dmg: 1 },
  hard: { name: 'صعب', react: 0.7, guard: 0.6, aggro: 0.85, cool: [0.35, 0.9], dmg: 1.25 },
};
const RATK = {
  punch: { clip: 'box_01', from: 0.22, to: 1.6, ts: 1.45, hits: [0.62], ideal: 0.62, dmg: 8, name: 'لكمة' },
  combo: { clip: 'box_02', from: 0.5, to: 2.62, ts: 1.5, hits: [0.96, 2.3], ideal: 0.42, dmg: 7, name: 'كومبو' },
  kick: { clip: 'front_kick_01', from: 0.3, to: 2.0, ts: 1.6, hits: [0.98], ideal: 0.36, dmg: 11, name: 'ركلة' },
  chop: { clip: 'slash', from: 0.9, to: 3.3, ts: 1.55, hits: [2.08], ideal: 0.45, dmg: 15, heavy: true, name: 'ضربة قاطعة' },
  blast: { clip: 'cast_a_spell', from: 0.5, to: 4.2, ts: 1.6, orb: 2.52, name: 'طاقة' },
};
const R = { on: false, h: null, id: '', x: 0, z: 0, r: 0.36, isRival: true, pos: new THREE.Vector3(), vel: new THREE.Vector3(), heading: 0,
  hp: 160, max: 160, state: 'idle', st: 0, atk: null, cool: 1, guard: 0, guardW: 0, stun: 0, ko: false, down: 0, inv: 0, loco: '', hitsRecent: 0, hitT: 0, back: 0 };
let diffKey = S.diff && DIFF[S.diff] ? S.diff : 'mid';
let dragging = 0;
canvas.addEventListener('pointerdown', () => { dragging = 99; });
canvas.addEventListener('pointerup', () => { dragging = 1.2; });

function targets() {
  if(town.on&&G.y>2.4)return [];
  if (!G.world) return G.duel ? (R.on && !R.ko && R.down <= 0 ? [R] : []) : dummies;
  const t = [];
  if (G.duel && R.on && !R.ko && R.down <= 0) t.push(R);
  for (const f of foes) if (f.active && !f.dead) t.push(f);
  for (const d of dummies) if (d.g.visible && !d.dead) t.push(d);
  return t;
}
// تشغيل مقطع على أي بطل
function playOn(h, st, name, o = {}) {
  const a = h.acts[name]; if (!a) return null;
  a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = !!o.once;
  a.time = o.from || 0; a.timeScale = o.ts ?? 1; a.setEffectiveWeight(1); a.play();
  if (h.cur && h.cur !== a) h.cur.crossFadeTo(a, o.fade ?? 0.15, false);
  h.cur = a; st.loco = o.loco || ''; return a;
}
// وضعية الصد: الساعدين قدام الوجه
function guardOverlay(h, w) {
  if (w <= 0.001) return;
  const b = h.bones;
  h.root.updateMatrixWorld(true);
  const rq = h.root.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(rq), side = new THREE.Vector3(1, 0, 0).applyQuaternion(rq), up = new THREE.Vector3(0, 1, 0);
  rotateWorld(b.Spine1, side, 0.1 * w); rotateWorld(b.Neck, side, -0.06 * w);
  for (const [s, sgn] of [['Left', 1], ['Right', -1]]) {
    const d1 = fwd.clone().multiplyScalar(0.62).addScaledVector(up, -0.42).addScaledVector(side, 0.42 * sgn).normalize();
    aimBone(b[s + 'Arm'], b[s + 'ForeArm'], d1, w);
    const d2 = up.clone().multiplyScalar(0.82).addScaledVector(fwd, 0.32).addScaledVector(side, -0.42 * sgn).normalize();
    aimBone(b[s + 'ForeArm'], b[s + 'Hand'], d2, w);
  }
}
function setRim(h, hex) { for (const o of h.meshes) for (const mm of [o.userData.anime, o.userData.real]) mm.userData.U.uRimColor.value.set(hex); }
function styleHero(h, colorsFor) {
  const anime = S.style === 'anime';
  h.meshes.forEach(o => { o.material = anime ? o.userData.anime : o.userData.real; });
  h.outlines.forEach(o => { o.visible = h.id!=='boruto' && anime && S.outline > 0.01; });
  const cols = S.colors[colorsFor] || {};
  h.H.bands.forEach((b, i) => {
    const c = new THREE.Color(cols[b.key] || b.def); const [th, ts, tv] = rgbToHsv(c.r, c.g, c.b); const st = h.data.stats[i];
    for (const o of h.meshes) for (const mm of [o.userData.anime, o.userData.real]) {
      mm.userData.U.uBand.value[i].set(b.c, b.w, b.s, cols[b.key] ? 1 : 0);
      mm.userData.U.uTgt.value[i].set(th, Math.min(3, ts / Math.max(0.05, st.s)), Math.min(4, tv / Math.max(0.03, st.v)));
    }
  });
}
// حلقة حمراء تحت الخصم
const rRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 48), new THREE.MeshBasicMaterial({ color: 0xff4a3d, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
rRing.rotation.x = -Math.PI / 2; rRing.position.y = 0.03; rRing.visible = false; scene.add(rRing);

async function startDuel() {if(vortex)return;if(town.on)enterArena();
  if (!hero) return;
  const rid = Object.keys(HEROES).find(k => k !== hero.id);
  if (!G.on) enterArena();
  $('res').hidden = true; $('dres').hidden = true;
  if(!lf.busy)toast('نحمّل ' + (S.names[rid] || HEROES[rid].name) + '…');
  const data = await getHero(rid);
  const h = cache[rid].built || (cache[rid].built = buildHero(rid, data));
  Object.values(h.acts).forEach(a => a.stop()); h.cur = null; h.ninja = 0;
  styleHero(h, rid); setRim(h, 0xff6a4a);
  h.root.scale.setScalar(S.heights[rid] || HEROES[rid].h);
  scene.add(h.root);
  Object.assign(R, { on: true, h, id: rid, hp: 160, max: 160, state: 'idle', st: 0.4, atk: null, cool: 1.2, guard: 0, guardW: 0, stun: 0, ko: false, down: 0, inv: 0, loco: '', hitsRecent: 0, hitT: 0, back: 0 });
  R.pos.set(0, 0, -3.2); R.vel.set(0, 0, 0); R.heading = 0; R.x = R.pos.x; R.z = R.pos.z;
  clearTech(); G.en = 60; R.en = 40;
  G.duel = true; G.chal = false; G.hp = 100; G.max = 100; G.heals = 5; G.stun = 0; G.ko = false; G.block = false; G.guardW = 0;
  G.pos.set(0, 0, 3); G.heading = Math.PI; G.vel.set(0, 0, 0); G.y = 0; G.air = false; G.atk = null; G.queue = null; G.combo = 0;
  Object.values(hero.acts).forEach(a => a.stop()); hero.cur = null; G.loco = ''; setLoco('idle', 0);
  playOn(h, R, 'idle', { loco: 'idle', fade: 0 });
  dummies.forEach(d => (d.g.visible = false));
  document.body.classList.add('duel');
  $('pn').textContent = S.names[hero.id] || hero.H.name; $('rn').textContent = S.names[rid] || HEROES[rid].name;
  $('diff').textContent = 'الصعوبة: ' + DIFF[diffKey].name;
  camBehind(); updBars();
  // عد تنازلي
  G.cd = 2.6; cdShown = -1;
}
let cdShown = -1;
function endDuel() {dropStage();
  clearTech();
  G.duel = false; R.on = false; document.body.classList.remove('duel');
  if (R.h) scene.remove(R.h.root);
  rRing.visible = false; $('dres').hidden = true; $('cdown').hidden = true;
  G.hp = 100; G.heals = 5; G.stun = 0; G.ko = false; G.block = false;
  if (G.on && !G.world) { dummies.forEach(resetDummy); dummies.forEach(d => (d.g.visible = true)); }
}
function updBars() {
  $('pbar').style.width = Math.max(0, G.hp / G.max * 100) + '%';
  $('rbar').style.width = Math.max(0, R.hp / R.max * 100) + '%';
}
function hitText(at, t, cls) { floatText(at, t, cls); }

// اللاعب يضرب الخصم
function hitRival(dir, dmg, kb, at, kind) {
  if (R.inv > 0 || R.ko) return;
  const heavy = HEAVY.has(kind) || kind === 'launch';
  const tech = kind === 'fire' || kind === 'sand' || kind === 'bolt' || kind === 'sandboom';
  const tick = kind === 'sand'; // ضربات الإعصار المتكررة: خفيفة وما تطيّح
  // الخصم يصد إذا كان مواجه للضربة
  const face = Math.cos(R.heading) * -dir.z + Math.sin(R.heading) * -dir.x;
  if (R.guard > 0 && face > 0.2 && R.stun <= 0 && !tick && kind !== 'giant') {
    const chip = heavy || tech ? Math.round(dmg * 0.4) : 0;
    R.hp -= chip; updBars();if(R.hp<=0){rivalKO(dir);return}
    burst(at, 20, 0x8fd0ff, 3, 0.35); ringFx(at, 0x8fd0ff, 1);
    hitText(at.clone().setY(at.y + 0.3), 'صد!', 'blk');
    G.stop = 0.05; sfx('block');
    G.pos.addScaledVector(dir, -0.25); R.guard = Math.max(R.guard, 0.25);
    R.blocks = (R.blocks || 0) + 1;
    // ثلاث ضربات على الصد تكسره
    if (R.blocks >= 3) { R.blocks = 0; hitText(at.clone().setY(at.y + 0.7), 'كسرت صده!', 'big'); sfx('heavy'); rivalStagger(dir, 'hit_to_stomach', 0.9); return; }
    if (heavy) rivalStagger(dir, 'hit_to_stomach', 0.5);
    else if (Math.random() < DIFF[diffKey].react * 0.6) { R.guard = 0; R.cool = 0; } // يرد بهجمة بعد الصد
    return;
  }
  R.hp -= dmg; updBars(); G.en = Math.min(100, G.en + 3); rumble(0.25, 0.4, 70);
  G.combo++; G.comboT = 2.2; G.maxCombo = Math.max(G.maxCombo, G.combo);
  burst(at, heavy ? 40 : 22, heavy ? S.aura : 0xfff1c2, heavy ? 5 : 3.6, 0.45);
  ringFx(at, heavy ? S.aura : 0xffffff, heavy ? 1.4 : 0.9);
  hitText(at.clone().setY(at.y + 0.3), AR(dmg), heavy ? 'big' : '');
  G.stop = heavy ? 0.12 : tick ? 0.025 : 0.07; G.shake = Math.min(1, G.shake + (heavy ? 0.45 : tick ? 0.08 : 0.25));
  sfx(heavy ? 'heavy' : 'hit', tick ? 0.5 : 1); updHud(true);
  if (tick) { R.pos.addScaledVector(dir, kb * 0.18); if (R.hp <= 0) { rivalKO(dir); return; } rivalStagger(dir, 'hit_to_stomach', 0.34); return; }
  R.hitsRecent++; R.hitT = 1.6;
  R.pos.addScaledVector(dir, kb * 0.18);
  if (R.hp <= 0) { rivalKO(dir); return; }
  if(voidState.time>0){if(R.boss)bossHit();R.down=0;R.inv=0;R.h.root.position.copy(R.pos);R.x=R.pos.x;R.z=R.pos.z;return}
  if (R.boss) { bossHit(); if ((heavy && Math.random() < 0.3) || R.hitsRecent >= 7) knockDown(dir); else if (!R.atk || heavy) rivalStagger(dir, 'hit_to_stomach', 0.3); return; }
  if (heavy || R.hitsRecent >= 4) knockDown(dir);
  else rivalStagger(dir, kind === 'kick' || (at.y > 1.35) ? 'hit_to_head' : 'hit_to_stomach', 0.62);
}
function rivalStagger(dir, clip, t) {
  R.atk = null; R.stun = t; R.guard = 0;
  playOn(R.h, R, clip, { once: true, ts: 1.35, fade: 0.06 });
}
function knockDown(dir) {if(voidState.time>0)return;
  R.atk = null; R.guard = 0; R.stun = 0; R.down = 2.4; R.hitsRecent = 0; R.inv = 0;
  R.vel.copy(dir).multiplyScalar(4.2);
  playOn(R.h, R, 'fall', { once: true, from: 1.0, ts: 1.5, fade: 0.08 });
  hitText(new THREE.Vector3(R.pos.x, 2.2, R.pos.z), 'طاح!', 'big');
  G.combo++;
}
function rivalKO(dir) {if(!R.ko)prize();
  R.ko = true; R.atk = null; R.guard = 0; R.vel.copy(dir).multiplyScalar(4.5);
  playOn(R.h, R, 'fall', { once: true, from: 0.9, ts: 1.2, fade: 0.08 });
  G.stop = 0.25; G.shake = 1; sfx('break');
  burst(new THREE.Vector3(R.pos.x, 1.2, R.pos.z), 80, S.aura, 6, 1);
  setTimeout(() => {
    if (!G.duel||!R.ko) return;
    G.atk = null; G.loco = ''; playOn(hero, G, 'victory_celebration', { once: true, from: 0.4, fade: 0.3 }); G.win = 2.6;
  }, 900);
  const rewardEpoch=lf.epoch;setTimeout(() => rewardEpoch===lf.epoch&&R.ko&&(G.world ? worldDuelWon() : showDuelResult(true)), 3200);
}
// الخصم يضرب اللاعب
function playerHit(dir, dmg, heavy, at, from) {if(WATCH.on)dmg=Math.round(dmg*.4);if(voidState.time>0||voidState.shield>0){ringFx(at,0x58edff,.9);sfx('block');return}
  if (G.ko || !(G.duel || G.world) || G.lock) return;
  if (POW.shield > 0) { hitText(at.clone().setY(at.y + 0.3), 'محمي', 'blk'); burst(at, 16, 0x9fe8ff, 3, 0.3); sfx('block'); return; }
  dmg = Math.round(dmg * DIFF[diffKey].dmg * (POW.storm > 0 ? 0.4 : 1));
  const facing = Math.sin(G.heading) * -dir.x + Math.cos(G.heading) * -dir.z;
  if (G.block && facing > 0.15) {
    const chip = heavy ? Math.round(dmg * 0.25) : 0;
    G.hp -= chip; updBars();
    burst(at, 20, 0x8fd0ff, 3, 0.35); ringFx(at, 0x8fd0ff, 1);
    hitText(at.clone().setY(at.y + 0.3), 'صد!', 'blk'); sfx('block');
    G.pos.addScaledVector(dir, 0.3); G.stop = 0.05;
    if (G.hp <= 0) playerKO(dir);
    return;
  }
  G.hp -= dmg; updBars(); rumble(heavy ? 1 : 0.7, 0.8, heavy ? 260 : 150);
  G.combo = 0; updHud();
  burst(at, 26, 0xff6a4a, 4, 0.45); ringFx(at, 0xff6a4a, heavy ? 1.4 : 1);
  hitText(at.clone().setY(at.y + 0.3), '-' + AR(dmg), 'hurt');
  G.stop = heavy ? 0.12 : 0.07; G.shake = Math.min(1, G.shake + (heavy ? 0.6 : 0.35));
  sfx(heavy ? 'heavy' : 'hit');
  $('hurt').classList.remove('on'); void $('hurt').offsetWidth; $('hurt').classList.add('on');
  G.pos.addScaledVector(dir, heavy ? 0.7 : 0.35);
  if (G.hp <= 0) { playerKO(dir); return; }
  if (POW.storm > 0) return; // درع العاصفة: ما تنهز
  G.atk = null; G.queue = null; G.stun = heavy ? 0.75 : 0.5; G.spin = 0; G.str = ''; G.dive = false;
  playOn(hero, G, at.y > 1.35 ? 'hit_to_head' : 'hit_to_stomach', { once: true, ts: 1.4, fade: 0.06 });
}
function playerKO(dir) {
  G.ko = true; G.atk = null; G.block = false; G.vel.copy(dir).multiplyScalar(3);
  playOn(hero, G, 'fall', { once: true, from: 0.9, ts: 1.2, fade: 0.08 });
  G.stop = 0.25; G.shake = 1; sfx('break');
  setTimeout(() => { if (G.ko && G.duel && R.h && !R.ko) { R.atk = null; R.state = 'win'; playOn(R.h, R, 'victory_celebration', { once: true, from: 0.4, fade: 0.3 }); } }, 900);
  const lossEpoch=lf.epoch;setTimeout(() => lossEpoch===lf.epoch&&G.ko&&(G.world ? worldDefeat() : showDuelResult(false)), 3200);
}
function showDuelResult(won) {
  if (!G.duel) return;
  $('dresT').textContent = won ? 'فزت بالنزال!' : 'خسرت هالمرة';
  $('dresS').textContent = won ? `هزمت ${$('rn').textContent} وصحتك ${AR(Math.max(0, Math.round(G.hp)))}٪` : `${$('rn').textContent} غلبك. جرّب ${matchMedia('(pointer:coarse)').matches ? 'زر الصد' : 'الصد بزر F'} وارجع هاجم`;
  if (won) { S.wins = (S.wins || 0) + 1; persist(); }
  $('dresW').textContent = AR(S.wins || 0);
  if(lf.battle&&won)$('dresS').textContent+='  •  +'+AR(lf.last)+' ريو';
  $('dTrain').textContent=lf.battle?'العودة للقرية':'التدريب';$('dres').hidden = false;
}
// الخصم يلاحظ هجوم اللاعب ويقرر يصد أو يتفادى
function rivalNotice(kind) {
  if (!R.on || R.ko || R.down > 0 || R.stun > 0 || R.atk || R.state === 'win') return;
  const d = Math.hypot(G.pos.x - R.pos.x, G.pos.z - R.pos.z);
  if (d > (kind === 'blast' ? 14 : 3.2)) return;
  const D = DIFF[diffKey];
  const roll = Math.random();
  if (roll < D.guard) { R.guard = kind === 'blast' ? 1.4 : 0.75 + Math.random() * 0.4; R.state = 'guard'; }
  else if (roll < D.guard + D.react * 0.25 && kind !== 'blast') { R.back = 0.55; R.state = 'back'; }
}
function rivalAttack(kind) {
  const A = RATK[kind];
  R.blocks = 0;
  R.atk = { A, kind, a: playOn(R.h, R, A.clip, { once: true, from: A.from, ts: A.ts, fade: 0.12 }), hi: 0, done: false };
  R.guard = 0; R.state = 'attack';
  if (A.heavy || A.orb) { setRim(R.h, 0xffd040); R.flashRim = 0.9; }
  sfx(A.orb ? 'charge' : 'whoosh', 0.8);
}
function rivalOrb() {
  const h = R.h;
  const hand = h.bones.RightHand.getWorldPosition(new THREE.Vector3());
  const dir = new THREE.Vector3(G.pos.x - R.pos.x, 0, G.pos.z - R.pos.z).normalize();
  spawnOrbAt(hand, dir, lf.battle==='deku'?0x21ff97:0xff5a3c, 'r', 12);
}
function rivalUpdate(dt) {
 if(lf.battle==='kurama'){
 R.pos.clampLength(0,7);R.stun=R.inv=R.down=0;R.atk=null;R.guard=0;R.x=R.pos.x;R.z=R.pos.z;R.h.root.position.copy(R.pos);R.h.mixer.update(dt);rRing.position.copy(R.pos);rRing.visible=false;return
 }
  if (!R.on || !R.h) return;
  const h = R.h, s = h.root.scale.x, D = DIFF[diffKey];
  // الخصم ينخدع بنسخ السراب ويهاجم الأقرب
  let tgx = G.pos.x, tgz = G.pos.z, tgClone = null;
  { let best = Math.hypot(G.pos.x - R.pos.x, G.pos.z - R.pos.z); for (const c of clones) { const d = Math.hypot(c.pos.x - R.pos.x, c.pos.z - R.pos.z); if (d < best - 0.4) { best = d; tgx = c.pos.x; tgz = c.pos.z; tgClone = c; } } }
  const dx = tgx - R.pos.x, dz = tgz - R.pos.z, dist = Math.hypot(dx, dz) || 0.001;
  const toP = Math.atan2(dx, dz);
  R.cool -= dt; R.st -= dt; R.inv = Math.max(0, R.inv - dt); R.guard = Math.max(0, R.guard - dt); R.back = Math.max(0, R.back - dt);
  if (R.hitT > 0) { R.hitT -= dt; if (R.hitT <= 0) R.hitsRecent = 0; }
  if (R.flashRim > 0) { R.flashRim -= dt; if (R.flashRim <= 0) setRim(h, 0xff6a4a); }
  let want = new THREE.Vector3(), sp = 0, run = false;
  const busy = R.ko || R.state === 'win' || G.cd > 0 || G.lock;
  if (R.down > 0) {
    R.down -= dt;
    // يقوم بعد ما يطيح (نشغل مقطع الطيحة بالعكس)
    if (R.down < 0.9 && !R.rising) { R.rising = true; const a = playOn(h, R, 'fall', { once: true, from: 2.2, ts: -1.6, fade: 0.1 }); a.clampWhenFinished = true; }
    if (R.down <= 0) { R.rising = false; R.inv = 0.6; R.loco = ''; R.cool = 0.5; R.state = 'idle'; }
  } else if (R.stun > 0) {
    R.stun -= dt; if (R.stun <= 0) R.loco = '';
  } else if (busy) {
    // واقف
  } else if (R.atk) {
    const k = R.atk, A = k.A, t = k.a.time;
    R.heading = turnTo(R.heading, toP, dt * (t < (A.hits?.[0] ?? A.orb ?? A.rel) - 0.25 ? 8 : 1.5));
    // يتقدم شوي مع الضربة
    if (A.ideal != null && dist > A.ideal * s + 0.75 && t < (A.hits[0] - 0.1)) { want.set(Math.sin(R.heading), 0, Math.cos(R.heading)); sp = 2.4; }
    if (A.hits && k.hi < A.hits.length && t >= A.hits[k.hi]) {
      k.hi++;
      const fwd = new THREE.Vector3(Math.sin(R.heading), 0, Math.cos(R.heading));
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fwd.x + dz * fwd.z) / dist)));
      if (tgClone) { if (dist < A.ideal * s + 0.9 && ang < 1.1) poofClone(tgClone); else sfx('whoosh', 0.5); }
      else if (!G.ko && dist < A.ideal * s + 0.36 + 0.55 && ang < 1.0 && G.y < 0.6) {
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        const limbY = kind => (kind === 'kick' ? 1.45 : kind === 'chop' ? 1.5 : 1.25);
        playerHit(dir, A.dmg, !!A.heavy, new THREE.Vector3(G.pos.x - dir.x * 0.3, limbY(k.kind), G.pos.z - dir.z * 0.3), R);
      } else sfx('whoosh', 0.5);
    }
    if (A.orb != null && !k.done && t >= A.orb) { k.done = true; rivalOrb(); }
    if (A.techR && !k.done && t >= A.rel) { k.done = true; releaseTech(A.techR, 'r'); }
    if (t >= A.to - 0.02 || !k.a.isRunning()) { R.atk = null; R.loco = ''; R.state = 'idle'; R.cool = D.cool[0] + Math.random() * (D.cool[1] - D.cool[0]); }
  } else {
    R.heading = turnTo(R.heading, toP, dt * 9);
    const reach = 0.62 * s + 0.75;
    if (R.back > 0) { want.set(-dx / dist, 0, -dz / dist); sp = 2.2; }
    else if (R.guard > 0) { sp = 0; }
    else if (dist > 3 && dist < 11 && R.cool <= 0 && R.en >= 35 && Math.random() < dt * 0.8 * D.aggro * (R.boss ? 1.6 : 1)) rivalTech();
    else if (R.blinkOK && dist > 2.6 && dist < 12 && R.cool <= 0 && Math.random() < dt * 0.45) rivalBlink();
    else if (dist > 7 && R.cool <= 0 && Math.random() < dt * 0.5 * D.aggro) rivalAttack('blast');
    else if (dist > reach + 0.2) { want.set(dx / dist, 0, dz / dist); sp = dist > 5 ? 6.5 : 2.2; run = dist > 5; }
    else if (R.cool <= 0 && !G.ko) {
      const r = Math.random();
      if (r < D.aggro) rivalAttack(r < 0.3 ? 'punch' : r < 0.5 ? 'combo' : r < 0.7 ? 'kick' : 'chop');
      else if (r < D.aggro + 0.15) { R.back = 0.5; }
      else { R.guard = 0.6; R.cool = 0.4; }
      if (!R.atk && R.cool <= 0) R.cool = 0.4;
    }
  }
  // حركة وتصادم
  if (R.down > 0 || R.ko) { R.vel.multiplyScalar(Math.max(0, 1 - dt * 3)); }
  else R.vel.lerp(want.multiplyScalar(sp), Math.min(1, dt * 8));
  R.pos.addScaledVector(R.vel, dt);
  solid(R.pos, R.r || 0.32);
  if (!R.ko && R.down <= 0 && !G.ko) {
    // اللاعب والخصم ما يتداخلون
    const ddx = R.pos.x - G.pos.x, ddz = R.pos.z - G.pos.z, dd = Math.hypot(ddx, ddz), min = 0.72;
    if (dd < min && dd > 1e-4) { const push = (min - dd) / 2; R.pos.x += ddx / dd * push; R.pos.z += ddz / dd * push; G.pos.x -= ddx / dd * push; G.pos.z -= ddz / dd * push; }
  }
  clampB(R.pos);
  R.x = R.pos.x; R.z = R.pos.z;
  // الحركة
  const spd = Math.hypot(R.vel.x, R.vel.z);
  if (!R.atk && R.stun <= 0 && R.down <= 0 && !busy) {
    const backing = R.back > 0;
    if (spd < 0.35) { if (R.loco !== 'idle') playOn(h, R, 'idle', { loco: 'idle', fade: 0.25 }); }
    else if (spd < 3 || backing) { if (R.loco !== 'walk') playOn(h, R, 'walk', { loco: 'walk', fade: 0.2 }); h.acts.walk.timeScale = (backing ? -1 : 1) * Math.max(0.6, spd / (0.648 * s)); }
    else { if (R.loco !== 'run') playOn(h, R, 'run', { loco: 'run', fade: 0.2 }); h.acts.run.timeScale = Math.max(0.8, spd / (2.37 * s)) * 0.85; }
  }
  h.root.position.set(R.pos.x, 0, R.pos.z); h.root.rotation.y = R.heading;
  h.mixer.update(dt);
  const gOn = R.guard > 0 && !R.atk && R.stun <= 0 && R.down <= 0 && !R.ko ? 1 : 0;
  R.guardW += (gOn - R.guardW) * Math.min(1, dt * 14);
  guardOverlay(h, R.guardW);
  h.ninja += ((run && spd > 5 ? 1 : 0) - h.ninja) * Math.min(1, dt * 7);
  ninjaOverlay(h, h.ninja, T + 1.3);
  rRing.visible = !R.ko; rRing.position.set(R.pos.x, 0.03, R.pos.z); rRing.scale.setScalar(1 + Math.sin(T * 5) * 0.04);
}
function pushR(x, z, r) { const dx = R.pos.x - x, dz = R.pos.z - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { R.pos.x = x + dx / d * r; R.pos.z = z + dz / d * r; } }
$('duel').onclick = startDuel;
$('dAgain').onclick = ()=>lf.battle==='neon'?enterNeon(NEON.opp):lf.battle?challenge(lf.battle):startDuel();
$('dTrain').onclick = () => {if(lf.battle)return enterTown(); endDuel(); enterArena(); };
$('diff').onclick = () => {
  const ks = Object.keys(DIFF); diffKey = ks[(ks.indexOf(diffKey) + 1) % ks.length]; S.diff = diffKey; persist();
  $('diff').textContent = 'الصعوبة: ' + DIFF[diffKey].name;
};

// ---------- تقنيات عشيرة الحجر (أصلية) ----------
// كل تقنية تكلف من شريط الطاقة، وشريط الطاقة يتعبى مع الوقت ومع كل ضربة توصل
const TECH = {
  fire: { name: 'أعمدة اللهب', el: 'نار', cost: 30, color: 0xff7a2a, icon: '🔥', key: '1', pad: 'L1 + □' },
  bolt: { name: 'الصاعقة', el: 'برق', cost: 40, color: 0x9fd8ff, icon: '⚡', key: '2', pad: 'L1 + △' },
  sand: { name: 'إعصار الصحراء', el: 'رمل', cost: 35, color: 0xe0b070, icon: '🌪️', key: '3', pad: 'L1 + ○' },
  clone: { name: 'نسخ السراب', el: 'سراب', cost: 30, cd: 20, color: 0x8fd0ff, icon: '👥', key: '4', pad: 'L1 + ✕' },
  // ---- أسلوب البرق (تقنيات أصلية) ----
  orbit: { name: 'كرة المدار', el: 'ريح', cost: 15, cd: 8, color: 0x58c8ff, icon: '🌀', cast: [1.25, 1.95, 2.3, 2.0], desc: 'كرة تدور في يدك وتندفع فيها على الخصم' },
  ghost: { name: 'الشهاب الخفي', el: 'شبح', cost: 20, cd: 12, color: 0xa8d8ff, icon: '☄️', cast: [1.25, 2.15, 2.9, 2.2], desc: 'كرة تختفي وهي طايرة وتنفجر على أقرب عدو' },
  blink: { name: 'خطوة البرق', el: 'برق', cost: 25, cd: 15, color: 0xe2f4ff, icon: '💠', cast: [1.45, 1.8, 2.0, 2.4], desc: 'تنتقل ورا الخصم في لمحة وتضربه' },
  blade: { name: 'نصل الرعد', el: 'برق', cost: 35, cd: 20, color: 0x7fc8ff, icon: '🗡️', dur: 8, desc: 'نصل برق ٨ ثواني: ضرباتك أقوى وأطول ويقفز البرق لعدو ثاني' },
  giant: { name: 'الكرة العظمى', el: 'ريح', cost: 50, cd: 18, color: 0x2f8fff, icon: '🔵', cast: [0.95, 2.6, 3.4, 1.45], desc: 'كرة زرقا كبيرة: ضرر ١٥٠ وانفجار يضرب اللي حولها، وما تنصد' },
  storm: { name: 'وضع العاصفة', el: 'عاصفة', cost: 60, cd: 30, color: 0x49b8ff, icon: '🌩️', cast: [0.95, 1.9, 2.95, 2.0], dur: 12, desc: '١٢ ثانية: سرعة +٣٥٪، ضرر أكثر، ودرع يخفف الضرب' },
};
const ULT = { name: 'إعصار المدار', el: 'نهائية', color: 0x7fe0ff, icon: '🌌', desc: 'تحتاج عداد النهائية كامل: موجة دوّارة تضرب كل اللي حولك وتحميك ٦ ثواني' };
G.en = 60; R.en = 40;

// إضاءات مؤثرات جاهزة مسبقاً (إضافة أضواء جديدة وقت اللعب تسبب تقطيع)
const LP = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffffff, 0, 8, 1.6); scene.add(l); return { l, t: 0, max: 1, I: 0, follow: null, flick: 0 }; });
function fxLight(pos, color, I, life, follow = null, flick = 0) {
  const s = LP.find(x => x.t <= 0) || LP.reduce((a, b) => (a.t < b.t ? a : b));
  s.l.position.copy(pos); s.l.color.set(color); s.I = I; s.t = s.max = life; s.follow = follow; s.flick = flick; return s;
}
function updLights(dt) {
  for (const s of LP) {
    if (s.t > 0) {
      s.t -= dt; if (s.follow) s.l.position.copy(s.follow.position);
      s.l.intensity = s.I * Math.max(0, s.t / s.max) * (s.flick ? 0.6 + Math.random() * 0.8 : 1);
    } else s.l.intensity = 0;
  }
}

// دائرة الختم: نقش هندسي (نجمة ثمانية) يطلع تحت البطل وقت التجميع
const sigilTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.translate(256, 256); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 6;
  g.beginPath(); g.arc(0, 0, 240, 0, 7); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 214, 0, 7); g.stroke();
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 227, Math.sin(a) * 227, 3.5, 0, 7); g.fill(); }
  g.lineWidth = 5;
  for (const r of [0, Math.PI / 4]) { g.save(); g.rotate(r); g.strokeRect(-140, -140, 280, 280); g.restore(); }
  g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; g.beginPath(); g.arc(Math.cos(a) * 178, Math.sin(a) * 178, 14, 0, 7); g.stroke(); }
  g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
function makeSigil() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: sigilTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.04; m.visible = false; scene.add(m); return { m, k: 0, on: false };
}
const sigP = makeSigil(), sigR = makeSigil();
function updSigil(sg, pos, dt) {
  sg.k += ((sg.on ? 1 : 0) - sg.k) * Math.min(1, dt * (sg.on ? 6 : 3));
  sg.m.visible = sg.k > 0.01; if (!sg.m.visible) return;
  sg.m.position.set(pos.x, 0.04, pos.z); sg.m.rotation.z += dt * 1.6;
  sg.m.material.opacity = sg.k * 0.9; sg.m.scale.setScalar(0.4 + sg.k * 0.8);
}

// شيدر اللهب: ضوضاء متحركة لفوق
const NOISE = `
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++){ v += a*vn(p); p *= 2.03; a *= .5; } return v; }`;
function flameMaterial(c2, c1 = 0xfff2c0) {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: Math.random() * 10 }, uK: { value: 0 }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.xz *= 1.0 - uv.y * 0.7; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT, uK; uniform vec3 uC1, uC2; varying vec2 vUv;${NOISE}
      void main(){
        float y = vUv.y;
        float f = fbm(vec2(vUv.x * 7.0, y * 2.2 - uT * 2.8));
        float m = f * 1.3 - y * 1.05 + 0.3;
        m = smoothstep(0.12, 0.6, m) * uK * smoothstep(0.0, 0.08, y);
        float h = smoothstep(0.25, 0.95, m + (1.0 - y) * 0.2);
        vec3 c = mix(uC2 * 0.7, uC1, h) * (0.9 + h * 0.6);
        gl_FragColor = vec4(c, min(1.0, m * 1.6));
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
}
const pillarGeo = new THREE.CylinderGeometry(0.42, 0.5, 2.6, 24, 1, true); pillarGeo.translate(0, 1.3, 0);
const pillars = [], pillarQ = [];
// عمود لهب يطلع من الأرض
function spawnPillar(x, z, owner, dmg, big) {
  const m = new THREE.Mesh(pillarGeo, flameMaterial(0xd81e00, 0xff8a1a));
  m.position.set(x, 0, z); m.scale.set(big ? 1.5 : 1, 0.01, big ? 1.5 : 1); scene.add(m);
  const inner = new THREE.Mesh(pillarGeo, flameMaterial(0xff6a00, 0xffe08a)); inner.scale.set(0.5, 0.92, 0.5); inner.renderOrder = 1; m.add(inner);
  pillars.push({ m, inner, t: 0, life: 1.0, owner, dmg, big, hit: new Set() });
  burst(new THREE.Vector3(x, 0.2, z), big ? 30 : 16, 0xffa040, big ? 5 : 3.2, 0.7, 4);
  ringFx(new THREE.Vector3(x, 0.08, z), 0xff7a2a, big ? 1.5 : 0.9);
  fxDamage(owner, x, z, big ? 1.3 : 1.0, dmg, big, 1.2, 'fire', null, new THREE.Vector3(x, 1.0, z));
  if (big) fxLight(new THREE.Vector3(x, 1.2, z), 0xff7a2a, 14, 0.9, null, 1);
  sfx('fire', big ? 1 : 0.6); rumble(0.3, 0.5, 90);
}
function updPillars(dt) {
  for (let i = pillarQ.length - 1; i >= 0; i--) { const q = pillarQ[i]; q.d -= dt; if (q.d <= 0) { spawnPillar(q.x, q.z, q.owner, q.dmg, q.big); pillarQ.splice(i, 1); } }
  for (let i = pillars.length - 1; i >= 0; i--) {
    const p = pillars[i]; p.t += dt;
    const k = p.t / p.life;
    const grow = Math.min(1, p.t / 0.12);
    p.m.scale.y = (p.big ? 1.45 : 1) * (1 - Math.pow(1 - grow, 3)) * (k > 0.7 ? 1 - (k - 0.7) / 0.3 * 0.4 : 1);
    const K = k < 0.6 ? 1 : Math.max(0, 1 - (k - 0.6) / 0.4);
    for (const mm of [p.m.material, p.inner.material]) { mm.uniforms.uT.value += dt * (p.big ? 1.4 : 1); mm.uniforms.uK.value = K; }
    if (Math.random() < 0.5) burst(new THREE.Vector3(p.m.position.x + (Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 1.6, p.m.position.z + (Math.random() - 0.5) * 0.6), 1, 0xffb050, 1.2, 0.9, -1.5);
    if (p.t >= p.life) { scene.remove(p.m); p.m.material.dispose(); p.inner.material.dispose(); pillars.splice(i, 1); }
  }
}

// الصاعقة: علامة تحذير على الأرض ثم برق من السما
const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
const boltCore = new THREE.MeshBasicMaterial({ color: 0xffffff });
const bolts = [];
function jag(a, b, disp, levels) {
  let pts = [a.clone(), b.clone()];
  for (let l = 0; l < levels; l++) {
    const np = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p = pts[i], q = pts[i + 1], m = p.clone().add(q).multiplyScalar(0.5);
      m.x += (Math.random() - 0.5) * disp; m.z += (Math.random() - 0.5) * disp; m.y += (Math.random() - 0.5) * disp * 0.25;
      np.push(p, m);
    }
    np.push(pts[pts.length - 1]); pts = np; disp *= 0.55;
  }
  return pts;
}
const _up = new THREE.Vector3(0, 1, 0);
function addSegs(g, pts, rc, rg, glowMat) {
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], len = p.distanceTo(q); if (len < 1e-3) continue;
    const mid = p.clone().add(q).multiplyScalar(0.5), qu = new THREE.Quaternion().setFromUnitVectors(_up, q.clone().sub(p).normalize());
    const c = new THREE.Mesh(unitCyl, boltCore); c.scale.set(rc, len, rc); c.position.copy(mid); c.quaternion.copy(qu); g.add(c);
    const w = new THREE.Mesh(unitCyl, glowMat); w.scale.set(rg, len, rg); w.position.copy(mid); w.quaternion.copy(qu); g.add(w);
  }
}
function boltGroup(at, col, glowMat) {
  const g = new THREE.Group();
  const top = new THREE.Vector3(at.x + (Math.random() - 0.5) * 3, 16, at.z + (Math.random() - 0.5) * 3);
  const pts = jag(top, at.clone().setY(0.05), 3.2, 5);
  addSegs(g, pts, 0.045, 0.2, glowMat);
  for (let k = 0; k < 4; k++) {
    const i = 4 + Math.floor(Math.random() * (pts.length - 10));
    const s = pts[i], e = s.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, -1.5 - Math.random() * 2.5, (Math.random() - 0.5) * 4));
    addSegs(g, jag(s, e, 1.2, 3), 0.025, 0.11, glowMat);
  }
  return g;
}
function castBolt(owner, getTarget) {
  const col = TECH.bolt.color;
  const warn = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 48), new THREE.MeshBasicMaterial({ color: owner === 'p' ? col : 0xff5a3c, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  warn.rotation.x = -Math.PI / 2; scene.add(warn);
  const glowMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending });
  const at = getTarget().clone(); warn.position.set(at.x, 0.05, at.z);
  bolts.push({ warn, glowMat, owner, getTarget, at, t: 0, delay: owner === 'p' ? 0.38 : 0.8, lock: owner === 'p' ? 0.2 : 0.45, g: null, struck: false });
  sfx('charge');
}
function updBolts(dt) {
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; b.t += dt;
    if (!b.struck) {
      if (b.t < b.lock) b.at.copy(b.getTarget());
      b.warn.position.set(b.at.x, 0.05, b.at.z);
      const k = b.t / b.delay; b.warn.scale.setScalar(1.4 - k * 0.6); b.warn.material.opacity = 0.4 + Math.sin(b.t * 40) * 0.3 + k * 0.3;
      if (b.t >= b.delay) {
        b.struck = true; b.st = 0;
        b.g = boltGroup(b.at, TECH.bolt.color, b.glowMat); scene.add(b.g);
        fxLight(b.at.clone().setY(2), 0xcfe8ff, 60, 0.45, null, 1);
        burst(b.at.clone().setY(0.3), 70, 0xcfe8ff, 6.5, 0.7, 6);
        ringFx(b.at.clone().setY(0.1), 0xcfe8ff, 2.4);
        flash(); sfx('thunder'); rumble(1, 1, 260);
        G.shake = Math.min(1, G.shake + 0.6);
        fxDamage(b.owner, b.at.x, b.at.z, 1.4, 30, true, 3, 'bolt', null, b.at.clone().setY(1.2));
      }
    } else {
      b.st += dt;
      if (b.st > 0.1 && !b.re) { b.re = true; scene.remove(b.g); b.g = boltGroup(b.at, TECH.bolt.color, b.glowMat); scene.add(b.g); }
      b.glowMat.opacity = Math.max(0, 0.5 * (1 - b.st / 0.35));
      b.g.visible = Math.random() > 0.15;
      b.warn.material.opacity = Math.max(0, 1 - b.st * 3);
      if (b.st > 0.35) { scene.remove(b.g); scene.remove(b.warn); b.warn.geometry.dispose(); b.warn.material.dispose(); b.glowMat.dispose(); bolts.splice(i, 1); }
    }
  }
}

// إعصار الصحراء: يلف حول البطل ويدفع الأعداء
const tornadoGeo = new THREE.CylinderGeometry(1.0, 0.45, 3.2, 32, 8, true); tornadoGeo.translate(0, 1.6, 0);
function tornadoMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uK: { value: 0 }, uC: { value: new THREE.Color(0xe0b070) } },
    vertexShader: `uniform float uT; varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; float a = uv.y * 2.4 + uT * 3.0; p.x += sin(a) * 0.15 * uv.y; p.z += cos(a) * 0.15 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vUv;${NOISE}
      void main(){
        float s = fbm(vec2(vUv.x * 10.0 + vUv.y * 4.0 - uT * 5.0, vUv.y * 3.0 - uT * 1.2));
        float band = smoothstep(0.35, 0.75, s);
        float edge = smoothstep(0.0, 0.15, vUv.y) * smoothstep(1.0, 0.7, vUv.y);
        float a = band * edge * uK * 0.75;
        gl_FragColor = vec4(uC * (0.6 + s) * a, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}
let tornado = null;
function castTornado() {
  if (tornado) { tornado.t = 0; return; }
  const g = new THREE.Group();
  const outer = new THREE.Mesh(tornadoGeo, tornadoMaterial()); outer.scale.set(1.6, 1, 1.6);
  const inner = new THREE.Mesh(tornadoGeo, tornadoMaterial()); inner.scale.set(1.0, 0.8, 1.0); inner.material.uniforms.uC.value.set(0xfff0c8);
  g.add(outer, inner);
  // ذرات رمل تدور
  const n = 260, pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) seed.push([Math.random() * 6.28, Math.random(), 0.6 + Math.random() * 1.4]);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xf0c890, size: 0.06, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; g.add(pts);
  scene.add(g);
  tornado = { g, outer, inner, pts, pos, seed, n, t: 0, life: 3.0, tick: 0 };
  sfx('wind'); rumble(0.4, 0.6, 400);
}
function updTornado(dt) {
  const T0 = tornado; if (!T0) return;
  T0.t += dt;
  const k = Math.min(1, T0.t / 0.25) * (T0.t > T0.life - 0.5 ? Math.max(0, (T0.life - T0.t) / 0.5) : 1);
  T0.g.position.set(G.pos.x, 0, G.pos.z);
  for (const m of [T0.outer, T0.inner]) { m.material.uniforms.uT.value += dt; m.material.uniforms.uK.value = k; }
  T0.outer.rotation.y -= dt * 4; T0.inner.rotation.y -= dt * 7;
  for (let i = 0; i < T0.n; i++) {
    const [a0, h, r] = T0.seed[i]; const a = a0 + T0.t * (5 + h * 4); const y = ((h + T0.t * 0.6) % 1) * 3.2;
    const rr = r * (0.5 + y / 3.2 * 0.9) * k;
    T0.pos.set([Math.cos(a) * rr, y, Math.sin(a) * rr], i * 3);
  }
  T0.pts.geometry.attributes.position.needsUpdate = true; T0.pts.material.opacity = 0.9 * k;
  T0.tick -= dt;
  // الإعصار يسحب الخصم لداخله، وفي النهاية ينفجر ويرميه بعيد
  if (G.duel && !R.ko && k > 0.5) {
    const dx = G.pos.x - R.pos.x, dz = G.pos.z - R.pos.z, d = Math.hypot(dx, dz);
    if (d < 3.6 && d > 1.15) { R.pos.x += dx / d * dt * 3.2; R.pos.z += dz / d * dt * 3.2; }
  }
  if (G.world && k > 0.5) for (const f of foes) {
    if (f.dead) continue;
    const dx = G.pos.x - f.pos.x, dz = G.pos.z - f.pos.z, d = Math.hypot(dx, dz);
    if (d < 4.2 && d > 1.1) { f.pos.x += dx / d * dt * 3.6; f.pos.z += dz / d * dt * 3.6; }
  }
  if (T0.tick <= 0 && k > 0.5) {
    T0.tick = 0.3;
    fxDamage('p', G.pos.x, G.pos.z, 2.2, 3, false, 0.3, 'sand', null, null, true);
  }
  if (!T0.boom && T0.t >= T0.life - 0.5) {
    T0.boom = true;
    fxDamage('p', G.pos.x, G.pos.z, 2.8, 12, true, 3.2, 'sandboom', null, null, true);
    burst(new THREE.Vector3(G.pos.x, 0.6, G.pos.z), 50, 0xe8c890, 7, 0.9, 3); ringFx(new THREE.Vector3(G.pos.x, 0.1, G.pos.z), 0xe8c890, 2.6);
    G.shake = Math.max(G.shake || 0, 0.35); sfx('wind', 1); rumble(0.7, 0.8, 220);
  }
  if (T0.t >= T0.life) { scene.remove(T0.g); T0.outer.material.dispose(); T0.inner.material.dispose(); T0.pts.geometry.dispose(); T0.pts.material.dispose(); tornado = null; }
}

// نسخ السراب: نسختين شفافة من بطلك تقاتل معك
const clones = [];
function castClones() {
  clones.slice().forEach(c => poofClone(c, true));
  const data = cache[hero.id];
  // نشيل المواد من userData مؤقتاً عشان النسخ يكون خفيف
  const saved = hero.meshes.map(o => [o.userData.anime, o.userData.real]);
  hero.meshes.forEach(o => { delete o.userData.anime; delete o.userData.real; });
  for (const side of [-1, 1]) {
    const model = SkeletonUtils.clone(hero.model);
    const root = new THREE.Group(); root.add(model); root.scale.copy(hero.root.scale);
    const mats = [];
    model.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.frustumCulled = false; o.castShadow = false;
      if (o.material === outlineMat) { o.visible = false; return; }
      const m = makeHeroMaterial(hero.id==='boruto'?o.material:data.srcMat,true);
      m.vertexColors=!!o.geometry.attributes.color;m.transparent = true; m.opacity = 0; m.depthWrite = true;
      m.emissive = new THREE.Color(S.aura).multiplyScalar(0.3);
      m.userData.U.uRim.value = 1.6; m.userData.U.uRimColor.value.set(S.aura);
      o.material = m; mats.push(m);
    });
    const mixer = new THREE.AnimationMixer(model), acts = {};
    for (const [k, c] of Object.entries(data.clips)) acts[k] = mixer.clipAction(c);
    const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
    const h = { root, model, mixer, acts, bones, cur: null, ninja: 0 };
    const off = new THREE.Vector3(Math.cos(G.heading) * side * 1.2, 0, -Math.sin(G.heading) * side * 1.2);
    const c = { h, mats, side, pos: G.pos.clone().add(off), heading: G.heading, life: 9, atk: null, cool: 0.3 + Math.random() * 0.3, fade: 0, loco: '', x: 0, z: 0 };
    root.position.copy(c.pos); scene.add(root);
    playOn(h, c, 'idle', { loco: 'idle', fade: 0 });
    clones.push(c);
    burst(c.pos.clone().setY(1), 40, 0xe8d0a8, 3, 0.7, 2); ringFx(c.pos.clone().setY(0.2), S.aura, 1.2);
  }
  hero.meshes.forEach((o, i) => { o.userData.anime = saved[i][0]; o.userData.real = saved[i][1]; });
  sfx('clone'); rumble(0.2, 0.5, 200);
}
function poofClone(c, silent) {
  const i = clones.indexOf(c); if (i < 0) return;
  clones.splice(i, 1);
  if (!silent) { burst(c.pos.clone().setY(1), 50, 0xe8d0a8, 3.5, 0.8, 2); ringFx(c.pos.clone().setY(1), S.aura, 1.3); sfx('poof'); }
  scene.remove(c.h.root); c.mats.forEach(m => m.dispose()); c.h.mixer.stopAllAction();
}
const CATK = { punch: ATK.punch, kick: ATK.kick };
function updClones(dt) {
  for (const c of clones.slice()) {
    c.life -= dt; c.fade = Math.min(1, c.fade + dt * 3);
    const op = (c.life < 0.6 ? c.life / 0.6 : c.fade) * (0.62 + Math.sin(T * 9 + c.side) * 0.08);
    for (const m of c.mats) m.opacity = op;
    if (c.life <= 0) { poofClone(c); continue; }
    const s = c.h.root.scale.x;
    // أقرب هدف
    let tg = null, td = 1e9;
    for (const d of targets()) { const dd = Math.hypot(d.x - c.pos.x, d.z - c.pos.z); if (dd < td && dd < 14) { td = dd; tg = d; } }
    let want = new THREE.Vector3(), sp = 0;
    if (c.atk) {
      const A = c.atk.A, t = c.atk.a.time;
      if (tg) c.heading = turnTo(c.heading, Math.atan2(tg.x - c.pos.x, tg.z - c.pos.z), dt * 10);
      if (!c.atk.done && t >= A.hit) {
        c.atk.done = true;
        if (tg && td < A.ideal * s + tg.r + 0.6) {
          const dir = new THREE.Vector3(tg.x - c.pos.x, 0, tg.z - c.pos.z).normalize();
          hitTarget(tg, dir, 6, 0.8, new THREE.Vector3(tg.x - dir.x * tg.r, 1.2, tg.z - dir.z * tg.r), 'clone');
        }
      }
      if (t >= A.to - 0.05 || !c.atk.a.isRunning()) { c.atk = null; c.loco = ''; c.cool = 0.25 + Math.random() * 0.35; }
    } else if (tg) {
      c.heading = turnTo(c.heading, Math.atan2(tg.x - c.pos.x, tg.z - c.pos.z), dt * 10);
      const reach = 0.5 * s + tg.r + 0.25;
      if (td > reach) { want.set(tg.x - c.pos.x, 0, tg.z - c.pos.z).normalize(); sp = td > 3 ? 7 : 3.5; }
      else if ((c.cool -= dt) <= 0) {
        const kind = Math.random() < 0.55 ? 'punch' : 'kick', A = CATK[kind];
        c.atk = { A, a: playOn(c.h, c, A.clip, { once: true, from: A.from, ts: A.ts * 1.05, fade: 0.1 }), done: false };
      }
    } else {
      // يمشي جنبك
      const goal = new THREE.Vector3(G.pos.x + Math.cos(G.heading) * c.side * 1.3, 0, G.pos.z - Math.sin(G.heading) * c.side * 1.3);
      const d = goal.distanceTo(c.pos);
      if (d > 0.5) { want.subVectors(goal, c.pos).normalize(); sp = Math.min(8, d * 3); c.heading = turnTo(c.heading, Math.atan2(want.x, want.z), dt * 10); }
      else c.heading = turnTo(c.heading, G.heading, dt * 6);
    }
    c.pos.addScaledVector(want, sp * dt);
    clampB(c.pos); solid(c.pos, 0.3);
    c.x = c.pos.x; c.z = c.pos.z;
    if (!c.atk) {
      if (sp < 0.4) { if (c.loco !== 'idle') playOn(c.h, c, 'idle', { loco: 'idle', fade: 0.2 }); }
      else { if (c.loco !== 'run') playOn(c.h, c, 'run', { loco: 'run', fade: 0.15 }); c.h.acts.run.timeScale = Math.max(0.8, sp / (2.37 * s)) * (sp > 6 ? 0.8 : 1); }
    }
    c.h.root.position.copy(c.pos); c.h.root.rotation.y = c.heading;
    c.h.mixer.update(dt);
    c.h.ninja += ((sp > 6 && !c.atk ? 1 : 0) - c.h.ninja) * Math.min(1, dt * 7);
    ninjaOverlay(c.h, c.h.ninja, T + c.side);
  }
}

// ضرر المؤثرات على الأهداف
function hitTarget(d, dir, dmg, kb, at, kind) {if(hero?.id==='deku'&&apex.power>0)dmg=Math.round(dmg*1.65);if(hero?.katana&&G.atk&&kind!=='ult')dmg=Math.round(dmg*(1+.15*wallet().blade));
  if (POW.storm > 0) dmg = Math.round(dmg * 1.35);
  if (kind !== 'ult') G.ult = Math.min(100, G.ult + (kind === 'sand' ? 0.4 : 2.5));
  if (d.isRival) hitRival(dir, dmg, kb, at, kind); else if (d.isFoe) hitFoe(d, dir, dmg, kb, at, kind); else registerHit(d, dir, dmg, kb, at, kind);
}
function fxDamage(owner, x, z, radius, dmg, heavy, kb, kind, set, at, outward) {
  if (owner === 'p') {
    let n = 0;
    for (const d of targets()) {
      if (d.dead) continue;
      const dx = d.x - x, dz = d.z - z, dist = Math.hypot(dx, dz);
      if (dist > radius + d.r) continue;
      if (set) { if (set.has(d)) continue; set.add(d); }
      const dir = (outward || dist > 0.05 ? new THREE.Vector3(dx, 0, dz) : new THREE.Vector3(d.x - G.pos.x, 0, d.z - G.pos.z)).normalize();
      hitTarget(d, dir, dmg, kb, at ? at.clone() : new THREE.Vector3(d.x - dir.x * d.r, 1.1, d.z - dir.z * d.r), kind); n++;
    }
    if (kind !== 'sand') multiHit(n);
  } else {
    if (!G.ko && Math.hypot(G.pos.x - x, G.pos.z - z) < radius + 0.35 && G.y < 1.2) {
      const dir = new THREE.Vector3(G.pos.x - R.pos.x, 0, G.pos.z - R.pos.z).normalize();
      playerHit(dir, Math.round(dmg * 0.6), heavy, new THREE.Vector3(G.pos.x, 1.2, G.pos.z), R);
    }
    for (const c of clones.slice()) if (Math.hypot(c.pos.x - x, c.pos.z - z) < radius + 0.35) poofClone(c);
  }
}
function flash() { const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }

// إطلاق التقنية
function releaseTech(kind, owner) {
  const isP = owner === 'p';
  const pos = isP ? G.pos : R.pos, heading = isP ? G.heading : R.heading;
  const fwd = new THREE.Vector3(Math.sin(heading), 0, Math.cos(heading));
  if (kind === 'fire') {
    for (let i = 0; i < 8; i++) {
      const d = 1.3 + i * 1.05, side = Math.sin(i * 1.7) * 0.25;
      pillarQ.push({ d: i * 0.075, x: pos.x + fwd.x * d + fwd.z * side, z: pos.z + fwd.z * d - fwd.x * side, owner, dmg: i === 7 ? 12 : 8, big: i === 7 });
    }
  } else if (kind === 'bolt') {
    if (isP) {
      const tg = nearestTarget(fwd, 16) || nearestTarget(fwd.clone().negate(), 16);
      const fixed = pos.clone().addScaledVector(fwd, 6);
      castBolt('p', tg ? () => new THREE.Vector3(tg.x, 0, tg.z) : () => fixed);
    } else castBolt('r', () => G.pos);
  } else if (kind === 'sand') castTornado();
  else if (kind === 'clone') castClones();
  else if (isP && kind === 'orbit') orbitDash();
  else if (isP && kind === 'ghost') castGhost();
  else if (isP && kind === 'blink') castBlink();
  else if (isP && kind === 'blade') drawBlade();
  else if (isP && kind === 'storm') startStorm();
  else if (isP && kind === 'giant') throwGiant();
  else if (kind === 'bolt3') {
    for (let i = 0; i < 3; i++) { const off = i ? new THREE.Vector3((Math.random() - 0.5) * 4.5, 0, (Math.random() - 0.5) * 4.5) : new THREE.Vector3(); castBolt('r', () => G.pos.clone().add(off)); }
  } else if (kind === 'firering') {
    for (const [rad, n, d0] of [[3.2, 12, 0], [6.2, 18, 0.55]]) for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + d0; pillarQ.push({ d: d0 + i * 0.04, x: pos.x + Math.cos(a) * rad, z: pos.z + Math.sin(a) * rad, owner, dmg: 10, big: i % 6 === 0 }); }
  }
}
// بدء التقنية (حركة التجميع ثم الإطلاق)
function startTech(kind) {
  if (!hero || !G.on || G.atk || G.air || G.stun > 0 || G.ko || G.block || G.cd > 0 || G.lock || (G.duel && R.ko)) return;
  const TT = TECH[kind]; if (!TT) return;
  if (G.tcd[kind] > 0) { toast(TT.name + ' تبرد: ' + AR(Math.ceil(G.tcd[kind])) + ' ث'); sfx('tick'); techFlash(kind); return; }
  if ((kind === 'blade' && POW.blade > 0) || (kind === 'storm' && POW.storm > 0)) { toast(TT.name + ' شغال'); return; }
  if (G.en < TT.cost) { toast('الطاقة ما تكفي لـ' + TT.name); sfx('tick'); techFlash(kind); return; }
  G.en -= TT.cost; if (TT.cd) G.tcd[kind] = TT.cd;
  const sh = kind === 'sand' || kind === 'clone' || kind === 'blade', c = TT.cast || [0.95, sh ? 1.55 : 2.45, sh ? 2.95 : 3.25, 2.1];
  const A = { clip: 'cast_a_spell', from: c[0], to: c[2], ts: c[3], tech: kind, rel: c[1], chain: 99 };
  if (kind === 'orbit') { HS.on = true; HS.k = 0; }
  if (kind === 'giant') { BG.mode = 1; BG.k = 0; }
  const fwd = new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading));
  const tg = nearestTarget(fwd, kind === 'fire' ? 10 : 16) || (kind === 'ghost' || kind === 'blink' ? nearestAny(18) : null);
  const face = tg ? Math.atan2(tg.x - G.pos.x, tg.z - G.pos.z) : G.heading;
  const a = playOn(hero, G, A.clip, { once: true, from: A.from, ts: A.ts, fade: 0.12 });
  G.atk = { A, kind: 'tech', a, face, lunge: 0, done: false, moved: 0 };
  G.loco = '';
  aura.m.color.set(TT.color); aura.light.color.set(TT.color); ringMat.color.set(TT.color);
  sigP.m.material.color.set(TT.color); sigP.on = true;
  hitText(new THREE.Vector3(G.pos.x, 2.4, G.pos.z), TT.el + ': ' + TT.name, 'tech');
  sfx('charge'); rumble(0.1, 0.4, 250);
  if (G.duel) rivalNotice('blast');
  techFlash(kind, true);
}
function techFlash(kind, ok) { techFlash2(kind, ok); }
// الخصم يستخدم تقنيته: رعد صاعقة، صقر لهب
const RTNAME = { bolt3: ['رماد', 'مطر الصواعق'], firering: ['رماد', 'حلقة الجحيم'] };
function rivalTech() {if(lf.battle==='deku'){R.cool=1.8;apex.timer=0;return}
  const kind = R.forceTech || (R.techs ? R.techs[Math.floor(Math.random() * R.techs.length)] : (R.id === 'raad' ? 'bolt' : 'fire')); R.forceTech = null;
  R.en -= TECH[kind] ? TECH[kind].cost : 40;
  const A = { clip: 'cast_a_spell', from: 0.95, to: 3.25, ts: 1.7, techR: kind, rel: 2.45 };
  R.atk = { A, kind: 'tech', a: playOn(R.h, R, A.clip, { once: true, from: A.from, ts: A.ts, fade: 0.12 }), hi: 0, done: false };
  R.guard = 0; R.state = 'attack'; setRim(R.h, 0xffd040); R.flashRim = 1.2;
  sigR.m.material.color.set(kind === 'bolt' ? 0xff5a3c : kind === 'bolt3' ? 0xb06cff : 0xff7a2a); sigR.on = true;
  const nm = TECH[kind] ? [TECH[kind].el, TECH[kind].name] : RTNAME[kind];
  hitText(new THREE.Vector3(R.pos.x, 2.4 + (R.boss ? 0.6 : 0), R.pos.z), nm[0] + ': ' + nm[1], 'tech r');
  sfx('charge');
}
function updTech(dt) {
  updPillars(dt); updBolts(dt); updTornado(dt); updClones(dt); updLights(dt);
  updSigil(sigP, G.pos, dt); updSigil(sigR, R.pos, dt);
  if (!(G.atk && G.atk.A.tech && !G.atk.done)) sigP.on = false;
  if (!(R.atk && R.atk.A.techR && !R.atk.done)) sigR.on = false;
  // الطاقة تتعبى
  G.en = Math.min(100, G.en + dt * 7); R.en = Math.min(100, R.en + dt * 5.5);
  $('enbar').style.width = G.en + '%';
  updSlots(dt);
}
function clearTech() {
  stopVortex();
  clones.slice().forEach(c => poofClone(c, true));
  clearPowers();
  pillarQ.length = 0; pillars.splice(0).forEach(p => scene.remove(p.m));
  bolts.splice(0).forEach(b => { if (b.g) scene.remove(b.g); scene.remove(b.warn); });
  if (tornado) { scene.remove(tornado.g); tornado = null; }
  sigP.on = sigR.on = false;
}
// ---------- أسلوب البرق: تقنيات أصلية إضافية + النهائية ----------
// POW: مؤقتات الحالات (بالوقت الحقيقي)
const POW = { blade: 0, storm: 0, shield: 0 };
G.tcd = {}; G.ult = 0; G.slow = 1;
const SLOTPAD = ['L1 + □', 'L1 + △', 'L1 + ○', 'L1 + ✕'];
const addM = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending });
const hex = c => new THREE.Color(c).getHexString();
const _qv1 = new THREE.Vector3(), _qv2 = new THREE.Vector3(), _qv3 = new THREE.Vector3(), _qUP = new THREE.Vector3(0, 1, 0);
function spark(x, y, z, vx, vy, vz, life, color, g = 0) {
  const p = SP.P[SP.i = (SP.i + 1) % SP.n];
  Object.assign(p, { life, max: life, x, y, z, vx, vy, vz, g }); p.c.set(color);
}
function nearestAny(maxD) {
  let tg = null, best = maxD;
  for (const d of targets()) { if (d.dead) continue; const dd = Math.hypot(d.x - G.pos.x, d.z - G.pos.z); if (dd < best) { best = dd; tg = d; } }
  return tg;
}
function heroFwd() { return new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading)); }
// يبدأ حركة هجوم جاهزة (للاندفاع والضربة بعد الانتقال)
function beginAtk(A, kind, tgt, lunge) {
  const face = tgt ? Math.atan2(tgt.x - G.pos.x, tgt.z - G.pos.z) : G.heading;
  const a = playOn(hero, G, A.clip, { once: true, from: A.from, ts: A.ts, fade: 0.08 });
  G.atk = { A, kind, a, face, lunge, done: false, moved: 0, tgt, hi: 0, from: G.pos.clone() };
  G.loco = ''; G.queue = null; G.str = '';
  if (G.duel) rivalNotice('flip');
  if (G.world) foesNotice('flip');
}

// ---- خطوط البرق (مخزّنة مسبقاً) ----
const ARCS = Array.from({ length: 10 }, () => {
  const n = 14, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new THREE.LineBasicMaterial({ color: 0xcff2ff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const l = new THREE.Line(g, m); l.frustumCulled = false; l.visible = false; scene.add(l);
  return { l, m, n, t: 0, L: 1, a: new THREE.Vector3(), b: new THREE.Vector3(), jag: 0.3 };
});
let arcI = 0;
function fillArc(z) {
  const p = z.l.geometry.attributes.position.array;
  for (let i = 0; i < z.n; i++) {
    const f = i / (z.n - 1), j = i && i < z.n - 1 ? z.jag * Math.sin(f * Math.PI) * 2 : 0;
    p[i * 3] = z.a.x + (z.b.x - z.a.x) * f + (Math.random() - 0.5) * j;
    p[i * 3 + 1] = z.a.y + (z.b.y - z.a.y) * f + (Math.random() - 0.5) * j;
    p[i * 3 + 2] = z.a.z + (z.b.z - z.a.z) * f + (Math.random() - 0.5) * j;
  }
  z.l.geometry.attributes.position.needsUpdate = true;
}
function zap(a, b, color = 0xcff2ff, life = 0.22, jag = 0.35) {
  const z = ARCS[arcI = (arcI + 1) % ARCS.length];
  z.a.copy(a); z.b.copy(b); z.t = z.L = life; z.jag = jag; z.m.color.set(color); z.m.opacity = 1; z.l.visible = true; fillArc(z);
}
function updArcs(dt) {
  for (const z of ARCS) {
    if (!z.l.visible) continue;
    z.t -= dt; if (z.t <= 0) { z.l.visible = false; continue; }
    z.m.opacity = z.t / z.L; if (Math.random() < 0.6) fillArc(z);
  }
}

// ---- ١) كرة المدار: كرة تدور في اليد ثم اندفاع ----
const HS = (() => {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc8f6ff).multiplyScalar(2.2) }));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), addM(0x2fa8ff, 0.42));
  const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.016, 6, 40), addM(0xd8f8ff, 0.95));
  const r2 = new THREE.Mesh(r1.geometry, r1.material); r2.rotation.x = 1.25;
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.011, 6, 44), addM(0x6fd0ff, 0.7)); r3.rotation.y = 0.8;
  g.add(core, shell, r1, r2, r3); g.visible = false; scene.add(g);
  return { g, core, shell, r1, r2, r3, k: 0, on: false, lt: 0 };
})();
ATK.orbdash = { clip: 'box_02', from: 0.5, to: 1.85, ts: 1.75, hit: 1.0, ideal: 0.5, arc: 1.4, dmg: 30, kb: 3.6, limb: 'RightHand', lw: [0.5, 0.98], chain: 9, name: 'كرة المدار', ender: true, orbit: true };
function orbitDash() {
  const tg = nearestTarget(heroFwd(), 11) || nearestAny(8);
  const s = hero.root.scale.x;
  const lunge = tg ? Math.max(0, Math.min(9, Math.hypot(tg.x - G.pos.x, tg.z - G.pos.z) - (ATK.orbdash.ideal * s + tg.r))) : 4.5;
  beginAtk(ATK.orbdash, 'orbit', tg, lunge);
  HS.on = true; HS.k = Math.max(HS.k, 0.8);
  sfx('blast'); rumble(0.4, 0.7, 200);
}
function orbitImpact() {
  const p = HS.g.position.clone();
  HS.on = false; HS.k = 0; HS.g.visible = false;
  burst(p, 90, 0x7fd8ff, 6.5, 0.7, 2); burst(p, 30, 0xffffff, 3, 0.4, 0);
  ringFx(p, 0x9fe4ff, 2.6); ringFx(_qv1.set(p.x, 0.15, p.z), 0x58c8ff, 3.2);
  for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28; zap(p, _qv2.set(p.x + Math.cos(a) * 1.6, p.y + (Math.random() - 0.3), p.z + Math.sin(a) * 1.6), 0xbfeeff, 0.18, 0.3); }
  fxLight(p, 0x7fd8ff, 24, 0.45);
  G.shake = Math.max(G.shake, 0.55); G.stop = Math.max(G.stop, 0.09); sfx('heavy'); rumble(0.9, 0.9, 260);
}
function updHandSphere(dt, dtReal) {
  const act = G.atk && (G.atk.A.orbit || G.atk.A.tech === 'orbit');
  if (HS.on && !act) HS.on = false;
  HS.k += ((HS.on ? 1 : 0) - HS.k) * Math.min(1, dtReal * (HS.on ? 5 : 12));
  HS.g.visible = HS.k > 0.02;
  if (!HS.g.visible) return;
  const hand = hero.bones.RightHand.getWorldPosition(_qv1);
  HS.g.position.copy(hand).addScaledVector(heroFwd(), 0.2); HS.g.position.y += 0.04;
  const pulse = 1 + Math.sin(T * 40) * 0.06;
  HS.g.scale.setScalar(HS.k * pulse);
  HS.r1.rotation.x += dtReal * 11; HS.r1.rotation.y += dtReal * 4; HS.r2.rotation.z += dtReal * 13; HS.r3.rotation.x -= dtReal * 7;
  HS.shell.rotation.y += dtReal * 20;
  // ذرات تلف وتنسحب للمركز (دوامة)
  for (let i = 0; i < 3; i++) {
    const a = Math.random() * 6.28, r = 0.55, c = HS.g.position;
    spark(c.x + Math.cos(a) * r, c.y + (Math.random() - 0.5) * 0.4, c.z + Math.sin(a) * r, -Math.sin(a) * 3 - Math.cos(a) * 1.4, 0, Math.cos(a) * 3 - Math.sin(a) * 1.4, 0.2, i ? 0x7fd8ff : 0xffffff);
  }
  if ((HS.lt -= dtReal) <= 0) { HS.lt = 0.4; fxLight(HS.g.position, 0x58c8ff, 7, 0.45, HS.g); }
  if (G.atk && G.atk.A.orbit) burst(_qv2.set(G.pos.x, 1, G.pos.z), 3, 0x7fd8ff, 0.8, 0.4, 0);
}

// ---- ٢) الشهاب الخفي: يختفي وهو طاير ويرجع يبان وقت الانفجار ----
const GH = Array.from({ length: 3 }, () => {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe0f6ff).multiplyScalar(2.2) })),
    new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), addM(0x8fd0ff, 0.45)),
    new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.014, 6, 36), addM(0xffffff, 0.85)));
  g.visible = false; scene.add(g);
  return { g, on: false, t: 0, life: 0, boom: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), tg: null, end: new THREE.Vector3() };
});
function castGhost() {
  const o = GH.find(x => !x.on && x.boom <= 0) || GH[0];
  const hand = hero.bones.RightHand.getWorldPosition(new THREE.Vector3());
  const tg = nearestAny(24), fwd = heroFwd();
  o.on = true; o.t = 0; o.life = 2.4; o.boom = 0; o.tg = tg;
  o.pos.copy(hand).addScaledVector(fwd, 0.3); o.pos.y = Math.max(1, o.pos.y);
  o.end.copy(G.pos).addScaledVector(fwd, 20).setY(1);
  const aim = tg ? _qv1.set(tg.x, 1.1, tg.z) : o.end;
  o.vel.subVectors(aim, o.pos).normalize().multiplyScalar(19);
  o.g.visible = true; o.g.scale.setScalar(1); o.g.position.copy(o.pos);
  burst(o.pos, 30, 0xbfe8ff, 3, 0.35, 0); ringFx(o.pos, 0xbfe8ff, 1.1); sfx('blast'); rumble(0.3, 0.5, 120);
}
function ghostBoom(o) {
  o.on = false; o.boom = 0.3; o.g.visible = true; o.g.position.copy(o.pos);
  const p = o.pos;
  burst(p, 110, 0xbfe8ff, 7, 0.75, 3); burst(p, 40, 0xffffff, 4, 0.4, 0);
  ringFx(p, 0x9fd8ff, 2.8); ringFx(_qv1.set(p.x, 0.15, p.z), 0xffffff, 3.4);
  for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28; zap(p, _qv2.set(p.x + Math.cos(a) * 2.2, Math.max(0.1, p.y + (Math.random() - 0.5) * 1.5), p.z + Math.sin(a) * 2.2), 0xdff6ff, 0.25, 0.35); }
  fxLight(p, 0x9fd8ff, 30, 0.5);
  G.shake = Math.max(G.shake, 0.55); G.stop = Math.max(G.stop, 0.08); sfx('thunder'); rumble(0.9, 1, 300);
  fxDamage('p', p.x, p.z, 2.3, 32, true, 3.2, 'ghost', null, null, true);
}
function updGhosts(dt) {
  for (const o of GH) {
    if (o.boom > 0) { o.boom -= dt; const f = 1 - o.boom / 0.3; o.g.scale.setScalar(1 + f * 5); o.g.children.forEach(m => m.material.opacity = Math.max(0, 1 - f)); if (o.boom <= 0) { o.g.visible = false; o.g.children.forEach((m, i) => m.material.opacity = [1, 0.45, 0.85][i]); } continue; }
    if (!o.on) continue;
    o.t += dt; o.life -= dt;
    // يلاحق الهدف بلطف
    if (o.tg && !o.tg.dead) { _qv1.set(o.tg.x, 1.1, o.tg.z).sub(o.pos).normalize().multiplyScalar(19); o.vel.lerp(_qv1, Math.min(1, dt * 5)); }
    o.pos.addScaledVector(o.vel, dt);
    // يختفي بعد لحظة: يبقى بس تشوّه خفيف
    const vis = Math.max(0, 1 - Math.max(0, o.t - 0.1) / 0.08);
    o.g.position.copy(o.pos); o.g.scale.setScalar(Math.max(0.001, vis)); o.g.visible = vis > 0.01;
    if (vis < 1 && Math.random() < 0.7) spark(o.pos.x + (Math.random() - 0.5) * 0.3, o.pos.y + (Math.random() - 0.5) * 0.3, o.pos.z + (Math.random() - 0.5) * 0.3, 0, 0, 0, 0.25, 0x2a4a66);
    let hit = false;
    for (const d of targets()) if (!d.dead && Math.hypot(d.x - o.pos.x, d.z - o.pos.z) < d.r + 0.45) { hit = true; break; }
    const out = Math.hypot(o.pos.x - G.bc.x, o.pos.z - G.bc.z) > G.bound + 1;
    if (hit || o.life <= 0 || out || (!o.tg && o.pos.distanceTo(o.end) < 0.6) || o.pos.y < 0.2) ghostBoom(o);
  }
}

// ---- ٣) خطوة البرق: انتقال آمن ورا الخصم + صور متبقية ----
const AI_MAT = addM(0x8fdcff, 0.5);
let aiPool = null, aiFor = null;
function afterImages() {
  if (aiFor === hero && aiPool) return aiPool;
  if (aiPool) aiPool.forEach(a => { scene.remove(a.root); a.mat.dispose(); });
  const saved = hero.meshes.map(o => [o.userData.anime, o.userData.real]);
  hero.meshes.forEach(o => { delete o.userData.anime; delete o.userData.real; });
  aiPool = [0, 1, 2].map(() => {
    const model = SkeletonUtils.clone(hero.model), root = new THREE.Group(); root.add(model);
    const mat = AI_MAT.clone();
    model.traverse(o => { if (o.isSkinnedMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material === outlineMat) o.visible = false; else o.material = mat; } });
    const bones = []; model.traverse(o => { if (o.isBone) bones.push(o); });
    root.visible = false; scene.add(root);
    return { root, bones, mat, t: 0 };
  });
  hero.meshes.forEach((o, i) => { o.userData.anime = saved[i][0]; o.userData.real = saved[i][1]; });
  aiFor = hero; return aiPool;
}
let aiI = 0;
function snapImage(pos, heading, col = 0x8fdcff) {
  const pool = afterImages(), a = pool[aiI = (aiI + 1) % pool.length];
  const hb = []; hero.model.traverse(o => { if (o.isBone) hb.push(o); });
  a.bones.forEach((b, k) => { const s = hb[k]; if (s) { b.position.copy(s.position); b.quaternion.copy(s.quaternion); b.scale.copy(s.scale); } });
  a.root.scale.copy(hero.root.scale); a.root.position.set(pos.x, G.y, pos.z); a.root.rotation.y = heading;
  a.root.visible = true; a.t = 0.6; a.mat.color.set(col); a.mat.opacity = 0.6;
}
function updImages(dt) { if (!aiPool) return; for (const a of aiPool) { if (!a.root.visible) continue; a.t -= dt; a.mat.opacity = Math.max(0, a.t) ; if (a.t <= 0) a.root.visible = false; } }
ATK.blinkS = { clip: 'front_kick_01', from: 0.55, to: 2.0, ts: 2.0, hit: 0.98, ideal: 0.4, arc: 1.5, dmg: 24, kb: 2.8, limb: 'RightFoot', lw: [0.6, 0.9], chain: 1.4, name: 'خطوة البرق', ender: true };
// يدور مكان هبوط آمن: مو داخل صخرة، مو برا الحدود
function safeSpot(cx, cz, dir, rad) {
  for (const a of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) {
    const c = Math.cos(a), s = Math.sin(a);
    const x = cx + (dir.x * c - dir.z * s) * rad, z = cz + (dir.x * s + dir.z * c) * rad;
    const p = _qv3.set(x, 0, z), q = p.clone(); solid(q, 0.34); clampB(q);
    if (q.distanceTo(p) < 0.12) return q;
  }
  return null;
}
function castBlink() {
  const tg = nearestAny(18);
  const from = G.pos.clone(), fwd = heroFwd();
  let dest = null;
  if (tg) { const dir = _qv2.set(tg.x - G.pos.x, 0, tg.z - G.pos.z); dir.divideScalar(dir.length() || 1); dest = safeSpot(tg.x, tg.z, dir.clone(), tg.r + 0.85); }
  if (!dest) { for (const L of [9, 7, 5, 3]) { dest = safeSpot(G.pos.x, G.pos.z, fwd, L); if (dest) break; } }
  if (!dest) { toast('ما في مكان آمن'); return; }
  snapImage(from, G.heading); snapImage(from.clone().lerp(dest, 0.5), G.heading, 0xffffff);
  const a = _qv1.set(from.x, 1.1, from.z), b = _qv2.set(dest.x, 1.1, dest.z);
  zap(a, b, 0xffffff, 0.3, 0.5); zap(a, b, 0x7fd0ff, 0.3, 0.9);
  for (let i = 0; i < 24; i++) { const f = Math.random(); burst(_qv3.lerpVectors(a, b, f), 1, i % 2 ? 0xffffff : 0x8fd8ff, 1.5, 0.4, 0); }
  burst(a, 40, 0xdff4ff, 4, 0.4, 0); ringFx(a, 0xffffff, 1.6); ringFx(b.clone().setY(0.15), 0x8fd8ff, 2.2);
  G.pos.copy(dest); G.vel.set(0, 0, 0); G.y = 0; G.vy = 0; G.air = false; G.dive = false;
  POW.shield = Math.max(POW.shield, 0.45);
  burst(b, 50, 0xffffff, 4.5, 0.45, 0); fxLight(b, 0xcff2ff, 22, 0.35);
  G.shake = Math.max(G.shake, 0.4); sfx('thunder'); rumble(0.6, 0.9, 180);
  if (tg) { G.heading = Math.atan2(tg.x - G.pos.x, tg.z - G.pos.z); beginAtk(ATK.blinkS, 'blink', tg, 0); }
  else G.atk = null;
}

// ---- ٤) نصل الرعد ----
const BL = (() => {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.028, 1, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe8f8ff).multiplyScalar(1.8) }));
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.08, 1.05, 10), addM(0x4aa8ff, 0.5));
  core.position.y = 0.5; glow.position.y = 0.52;
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18, 8), toon(0x1c1c28)); hilt.position.y = -0.07;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.022, 0.045), toon(0x8fa8c8));
  g.add(core, glow, hilt, guard); g.visible = false; scene.add(g);
  return { g, core, glow, k: 0, len: 0.9, at: 0, tip: new THREE.Vector3(), dir: new THREE.Vector3() };
})();
function drawBlade() {
  POW.blade = TECH.blade.dur; BL.k = 0;
  const hand = hero.bones.RightHand.getWorldPosition(new THREE.Vector3());
  burst(hand, 40, 0x9fd8ff, 3.5, 0.4, 0); ringFx(hand, 0xcff2ff, 1.2); sfx('block'); sfx('thunder');
  hitText(new THREE.Vector3(G.pos.x, 2.6, G.pos.z), 'نصل الرعد ٨ ث', 'tech');
}
function bladeArc(d, at) {
  zap(BL.tip, at, 0xdff6ff, 0.2, 0.25);
  // البرق يقفز لعدو ثاني قريب
  let o = null, best = 5;
  for (const e of targets()) { if (e === d || e.dead) continue; const dd = Math.hypot(e.x - d.x, e.z - d.z); if (dd < best) { best = dd; o = e; } }
  if (o) {
    const p = _qv3.set(o.x, 1.1, o.z), dir = new THREE.Vector3(o.x - d.x, 0, o.z - d.z).normalize();
    zap(at, p, 0x9fd8ff, 0.25, 0.45); burst(p, 14, 0xbfeeff, 3, 0.3, 0);
    hitTarget(o, dir, 8, 0.6, p.clone(), 'arc');
  }
}
function updBlade(dt) {
  const on = POW.blade > 0 && hero;
  BL.k += ((on ? 1 : 0) - BL.k) * Math.min(1, dt * (on ? 9 : 14));
  BL.g.visible = BL.k > 0.02 && !G.ko;
  if (!BL.g.visible) return;
  const hand = hero.bones.RightHand.getWorldPosition(_qv1), fore = hero.bones.RightForeArm.getWorldPosition(_qv2);
  BL.dir.subVectors(hand, fore).normalize();
  BL.g.position.copy(hand).addScaledVector(BL.dir, 0.05);
  BL.g.quaternion.setFromUnitVectors(_qUP, BL.dir);
  BL.g.scale.set(1, BL.k * BL.len, 1);
  BL.tip.copy(BL.g.position).addScaledVector(BL.dir, BL.k * BL.len);
  BL.glow.material.opacity = 0.4 + Math.random() * 0.25;
  // أقواس كهربا حوالين النصل + أثر الضربة
  if ((BL.at -= dt) <= 0) { BL.at = 0.06; const f1 = Math.random(), f2 = Math.random(); zap(_qv3.copy(BL.g.position).addScaledVector(BL.dir, f1 * BL.len), BL.tip.clone().addScaledVector(BL.dir, -f2 * 0.5).add(new THREE.Vector3((Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25, (Math.random() - 0.5) * 0.25)), 0xcff2ff, 0.08, 0.12); }
  if (G.atk && !G.atk.A.tech) for (let i = 0; i < 3; i++) spark(BL.tip.x, BL.tip.y, BL.tip.z, (Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5), 0.3, i ? 0x6fc8ff : 0xffffff);
  if (POW.blade < 1.2 && Math.random() < 0.3) BL.g.visible = false; // يرمش قبل لا يختفي
}

// ---- ٥) وضع العاصفة ----
const EYE = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xaff4ff).multiplyScalar(3) }));
EYE.visible = false; scene.add(EYE);
let rimSave = null;
function startStorm() {
  POW.storm = TECH.storm.dur;
  rimSave = hero.meshes.flatMap(o => [o.userData.anime, o.userData.real]).map(m => [m, m.userData.U.uRim.value, m.userData.U.uRimColor.value.clone()]);
  const c = _qv1.set(G.pos.x, 1, G.pos.z);
  burst(c, 120, 0x7fd8ff, 6, 0.8, 1); ringFx(c, 0x9fe4ff, 3); ringFx(c.clone().setY(0.15), 0xffffff, 3.6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; zap(c, _qv2.set(c.x + Math.cos(a) * 2.6, 0.1, c.z + Math.sin(a) * 2.6), 0xcff2ff, 0.3, 0.4); }
  fxLight(c, 0x7fd8ff, 30, 0.6); G.shake = Math.max(G.shake, 0.6); sfx('thunder'); rumble(1, 1, 400);
  banner('وضع العاصفة', 'سرعة +٣٥٪ • ضرر أكثر • درع ١٢ ثانية', 'gold');
}
function endStorm() {
  if (rimSave) for (const [m, k, c] of rimSave) { m.userData.U.uRim.value = k; m.userData.U.uRimColor.value.copy(c); }
  rimSave = null; EYE.visible = false; POW.storm = 0;
}
function updStorm(dt) {
  if (POW.storm <= 0) { if (rimSave) endStorm(); return; }
  const pulse = 1.6 + Math.sin(T * 6) * 0.5;
  if (rimSave) for (const [m] of rimSave) { m.userData.U.uRim.value = pulse; m.userData.U.uRimColor.value.setHex(0x58c8ff); }
  aura.k = Math.max(aura.k, 0.75); aura.m.color.set(0x7fd8ff); aura.light.color.set(0x58c8ff); ringMat.color.set(0x58c8ff);
  // عين يمين تضوي
  const head = hero.bones.Head.getWorldPosition(_qv1), f = heroFwd();
  EYE.position.copy(head).addScaledVector(f, 0.095).add(_qv2.set(-Math.cos(G.heading) * 0.034, 0.075, Math.sin(G.heading) * 0.034));
  EYE.visible = !G.ko; EYE.scale.setScalar(1 + Math.sin(T * 20) * 0.2);
  // ذرات طايرة + أثر كهربا ورا الرجلين
  spark(G.pos.x + (Math.random() - 0.5) * 1.2, G.y + Math.random() * 1.8, G.pos.z + (Math.random() - 0.5) * 1.2, 0, 1.4, 0, 0.7, 0x9fe4ff);
  const spd = Math.hypot(G.vel.x, G.vel.z);
  if (spd > 3) for (let i = 0; i < 2; i++) spark(G.pos.x - f.x * 0.4, 0.1 + Math.random() * 0.4, G.pos.z - f.z * 0.4, (Math.random() - 0.5) * 0.6, 0.3, (Math.random() - 0.5) * 0.6, 0.5, i ? 0x58c8ff : 0xffffff);
  if (spd > 3 && Math.random() < 0.15) zap(_qv1.set(G.pos.x, 0.15, G.pos.z), _qv2.set(G.pos.x - f.x * 1.6 + (Math.random() - 0.5), 0.1, G.pos.z - f.z * 1.6 + (Math.random() - 0.5)), 0x9fd8ff, 0.15, 0.25);
}

// ---- ٦) النهائية: إعصار المدار ----
const UV = (() => {
  const g = new THREE.Group();
  const rs = [[1.1, 0.03, 1.2], [1.65, 0.022, 0.35], [2.25, 0.016, 1.95]].map(([r, t, rx], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 6, 72), addM(i === 1 ? 0xffffff : 0x6fd8ff, 0.9)); m.rotation.x = rx; g.add(m); return m; });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 16), addM(0x9fe8ff, 0.5)); g.add(core);
  const wave = new THREE.Mesh(new THREE.RingGeometry(0.88, 1, 72), addM(0xbff4ff, 0.9)); wave.material.side = THREE.DoubleSide; wave.rotation.x = -Math.PI / 2; wave.visible = false; scene.add(wave);
  const wave2 = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 72), addM(0x58c8ff, 0.6)); wave2.material.side = THREE.DoubleSide; wave2.rotation.x = -Math.PI / 2; wave2.visible = false; scene.add(wave2);
  g.visible = false; scene.add(g);
  return { g, rs, core, wave, wave2, t: -1, off: new THREE.Vector3(), fired: false };
})();
const UREL = 1.7, UEND = 2.7;
// Boruto • vortex sequence, all timings in seconds
let vortex=null, rechargeAt=0, cosmos=null
const V3=THREE.Vector3, ramp=THREE.MathUtils.smoothstep
const stormOrb=new THREE.Group()
scene.add(stormOrb);stormOrb.visible=false
function energy(color,opacity=1){
 return new THREE.MeshBasicMaterial({color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})
}
const core=new THREE.Mesh(new THREE.SphereGeometry(.21,28,20),energy(0x94ffff))
stormOrb.add(core,new THREE.Mesh(new THREE.SphereGeometry(.37,28,20),energy(0x0874ee,.28)))
for(let j=0;j<9;j++){
 const pts=[]
 for(let k=0;k<=80;k++){
  let u=k/80,a=u*7+j*2.094,r=.08+u*.55
  pts.push(new V3(Math.cos(a)*r,Math.sin(a)*r,.11*Math.sin(2*a)+.19*(1-u)))
 }
 let trail=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),72,j<3?.017:.009,5,false),energy([0x3ca4ff,0x93fbff,0x8875ff][j%3],.85))
 trail.rotation.x=Math.floor(j/3)*1.15;stormOrb.add(trail)
}
const palmLight=new THREE.PointLight(0x41bfff,2,3)
stormOrb.add(palmLight)
function buildCosmos(){
 const sky=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.01,90)
 sky.background=new THREE.Color(0x020519)
 const stars=new THREE.BufferGeometry(),xyz=[]
 for(let i=0;i<4400;i++)xyz.push((Math.random()-.5)*36,(Math.random()-.5)*22,-2-Math.random()*16)
 stars.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
 sky.add(new THREE.Points(stars,new THREE.PointsMaterial({color:0xaacaff,size:.027})))
 const uni={phase:{value:0}}
 const globe=new THREE.Mesh(new THREE.SphereGeometry(1,128,96),new THREE.ShaderMaterial({
 uniforms:uni,vertexShader:`varying vec3 p;varying vec3 n;
 void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 p;varying vec3 n;uniform float phase;
 float hash(vec3 x){x=fract(x*.1031);x+=dot(x,x.yzx+33.33);return fract((x.x+x.y)*x.z);}
 float noise3(vec3 v){
 vec3 i=floor(v),u=fract(v);u=u*u*(3.-2.*u);
 vec3 e=vec3(1,0,0);
 return mix(mix(mix(hash(i),hash(i+e),u.x),mix(hash(i+e.yxz),hash(i+e+e.yxz),u.x),u.y),
 mix(mix(hash(i+e.zyx),hash(i+e.zyx+e),u.x),mix(hash(i+e.zyx+e.yxz),hash(i+1.),u.x),u.y),u.z);}
 float fb(vec3 v){float sum=0.,a=.54;for(int j=0;j<5;j++){sum+=noise3(v)*a;v=v*2.13+2.1;a*=.48;}return sum;}
 void main(){
 vec3 N=normalize(n);float d=acos(clamp(dot(N,normalize(vec3(.19,.14,1.))),-1.,1.));
 float w=d-phase*2.55;float wave=exp(-abs(w)*6.);
 vec3 q=p+.04*wave*sin(30.*w);
 float h=fb(q*4.1);vec3 c=mix(vec3(.012,.07,.31),vec3(.03,.51,.75),smoothstep(.32,.52,h));
 c=mix(c,mix(vec3(.08,.34,.26),vec3(.68,.62,.37),smoothstep(.5,.78,h)),smoothstep(.525,.54,h));
 float cloud=fb(q*vec3(7.,14.,7.)+fb(q*6.)*2.+phase*.2);
 c=mix(c,vec3(.94,.98,1.),smoothstep(.48,.68,cloud));
 c*=.12+1.28*max(dot(N,normalize(vec3(-.7,.5,.45))),0.);
 c+=vec3(.16,.56,1.)*pow(1.-max(N.z,0.),3.)+vec3(.15,.75,1.)*wave*(1.2+sin(w*88.));
 c+=vec3(.8,1.,1.)*exp(-abs(w)*82.)+vec3(.55,.8,1.)*exp(-d*8.)*3.;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 sky.add(globe)
 const rings=[]
 for(let i=0;i<5;i++){
  let ring=new THREE.Mesh(new THREE.TorusGeometry(1,.006+i*.001,8,160),energy(i%2?0x598aff:0x8cffff))
  sky.add(ring);rings.push(ring)
 }
 return {sky,cam,frame(u){
  uni.phase.value=u;cam.aspect=camera.aspect;cam.updateProjectionMatrix()
  cam.position.set(.046*Math.sin(u*109)*(1-u),.037*Math.cos(u*138)*(1-u),(2.28+1.65*ramp(u,0,.82))/Math.min(1,cam.aspect))
  globe.rotation.set(.18*u,.72*u,.24*u)
  rings.forEach((r,i)=>{let f=Math.max(.001,u-.067*i);r.scale.setScalar(.11+2.8*f);r.position.set(.18,.12,1-f*.79);r.rotation.set(.41+f*.57,i*.04-.32,.1);r.material.opacity=1-ramp(f,.43,.93)})
 }}
}
function discharge(d,at){
 if(!d.dead&&!d.ko&&!d.down&&(d.isFoe||d.isRival)){
  d.stun=Math.max(d.stun||0,d.boss?.45:.91);d.atk=null
 }
 zap(saber.position,at,0xd6ffff,.28,.14)
 for(let i=0;i<11;i++){
  let a=i*2.4,p=new V3(d.x+.38*Math.cos(a),.13+i*.155,d.z+.38*Math.sin(a))
  zap(p,new V3(d.x-.29*Math.cos(a),1.85-i*.146,d.z-.29*Math.sin(a)),i%2?0x589aff:0xb7ffff,.4+i*.041,.17)
 }
 burst(at,32,0x64cfff,4,.42);fxLight(at.clone(),0x519eff,9,.36);sfx('thunder');rumble(.48,.78,240)
}
function startVortex(){
 const cd=(rechargeAt-performance.now())/1000
 if(cd>0)return toast('دوّامة الكوكب بعد '+AR(Math.ceil(cd))+' ث')
 const dist=d=>Math.hypot(d.x-G.pos.x,d.z-G.pos.z)
 const d=targets().filter(o=>!o.dead&&!o.ko&&!o.down&&!(o.inv>0)&&dist(o)<7.5).sort((a,b)=>dist(a)-dist(b))[0]
 if(!d)return toast('اقترب من خصم واقف أو دمية تدريب')
 const f=new V3(d.x-G.pos.x,0,d.z-G.pos.z).normalize(),side=new V3(f.z,0,-f.x)
 const at=new V3(d.x,Math.min(1.49,(d.h?.root.scale.x||1.8)*.545),d.z).addScaledVector(f,-d.r*.68)
 const dest=at.clone().setY(0).addScaledVector(f,-.85).addScaledVector(side,.13)
 for(let i=1;i<=12;i++){let p=G.pos.clone().lerp(dest,i/12),check=p.clone();solid(check,.25);clampB(check);if(p.distanceTo(check)>.12)return toast('تحرّك لمكان مفتوح أمام الخصم')}
 cosmos??=buildCosmos()
 vortex={d,f,side,at,dest,t:0,start:G.pos.clone(),min:controls.minDistance,enabled:controls.enabled}
 document.body.classList.add('whirl');BL.g.visible=false
 rechargeAt=performance.now()+20000;controls.enabled=false;controls.minDistance=1.35
 G.heading=Math.atan2(f.x,f.z);G.lock=1;G.vel.set(0,0,0);G.block=false;G.spin=0;G.queue=null;G.str='';buffered=[];bladeUntil=-1
 playOn(hero,G,'cast_a_spell',{once:true,from:.72,ts:.78,fade:.14})
 stormOrb.visible=true;stormOrb.scale.setScalar(.001);sfx('charge');rumble(.2,.52,640)
}
function stopVortex(){
 if(!vortex)return
 document.body.classList.remove('whirl');controls.enabled=vortex.enabled;controls.minDistance=vortex.min;stormOrb.visible=false;vortex=null
 G.lock=0;G.loco='';camBehind()
}
function updateVortex(dt){
 const v=vortex,{at,d,dest,f,side,start}=v,t=v.t+=dt
 updSlots(0);updArcs(dt)
 const push=ramp(t,.52,1.06),grow=ramp(t,1.05,2.06),out=ramp(t,3.86,4.42)
 G.pos.lerpVectors(start,dest,ramp(t,.2,1.03));hero.root.position.copy(G.pos);hero.root.rotation.y=G.heading
 hero.mixer.update(dt*(1-.94*push+.9*out));hero.root.updateMatrixWorld(true)
 const b=hero.bones,force=ramp(t,0,.33)*(1-out)
 rotateWorld(b.Spine1,side,(.06+.23*push)*force)
 const point=at.clone().sub(b.RightArm.getWorldPosition(new V3())).normalize()
 aimBone(b.RightArm,b.RightForeArm,f.clone().multiplyScalar(-1).addScaledVector(side,-.46).setY(-.82).normalize().lerp(point,push).normalize(),force)
 aimBone(b.RightForeArm,b.RightHand,f.clone().addScaledVector(side,-.22).setY(.15).normalize().lerp(point,push).normalize(),force)
 const hand=b.RightHand.getWorldPosition(new V3()).addScaledVector(f,.1)
 stormOrb.position.copy(hand).lerp(at,push)
 stormOrb.scale.setScalar((.005+.36*ramp(t,.05,.67)+grow*1.37+out*1.3)*(1-out))
 stormOrb.rotation.set(t*3,t*4,t*7);palmLight.intensity=.39+grow*.46
 if(t>1&&!v.pressed){v.pressed=true;if(d.h){d.atk=null;playOn(d.h,d,'hit_to_stomach',{once:true,fade:.12,ts:.84})}sfx('heavy');rumble(.6,.88,360)}
 if(d.h&&v.pressed&&!v.hit)d.h.mixer.update(dt*.47);if(t>1&&t<2.13){
  G.shake=.24+.4*grow
  zap(at,at.clone().add(new V3(Math.sin(t*24),Math.cos(t*24),Math.sin(t*19)).multiplyScalar(1.36*grow)),0x69efff,.12,.12)
 }
 controls.target.copy(hero.root.position).setY(1.21).lerp(at,.73*push)
 camera.position.copy(controls.target).addScaledVector(side,-2.85+.36*push-.76*grow).addScaledVector(f,1.22-1.94*push).add(new V3(0,.13+.26*grow,0))
 v.cosmic=t>=2.12&&t<3.86
 if(v.cosmic){
  if(!v.boom){v.boom=true;sfx('thunder');sfx('wind');rumble(.5,1,730)}
  cosmos.frame((t-2.12)/1.74)
 }
 if(t>=3.86&&!v.hit){
  v.hit=true;flash();sfx('thunder');sfx('heavy');rumble(1,1,530)
  for(const o of targets().slice()){
   if(o.dead||Math.hypot(o.x-at.x,o.z-at.z)>5.6)continue
   if(o===d)o.guard=0
   hitTarget(o,o===d?f.clone():new V3(o.x-at.x,0,o.z-at.z).normalize(),o===d?88:39,4.6,new V3(o.x,at.y,o.z),'ult')
  }
  G.shake=1;burst(at,90,0x70ddff,9,.75);ringFx(at.clone().setY(.11),0x90ebff,6)
 }
 if(out>0){
  controls.target.lerp(G.pos.clone().setY(1.25),out)
  camera.position.lerp(G.pos.clone().addScaledVector(f,-5.6).setY(2.75),out)
 }
 if(t>=4.42)stopVortex()
}

function startUlt() {if(hero?.id==='gojo')return castV(4);
  if (!hero || !G.on || G.atk || G.air || G.stun > 0 || G.ko || G.cd > 0 || G.lock || UV.t >= 0 || (G.duel && R.ko)) return;
  if(stormHero())return startVortex();
  if (G.ult < 100) { toast('النهائية تحتاج العداد كامل: ' + AR(Math.floor(G.ult)) + '٪'); sfx('tick'); const b = $('techbar').querySelector('.ult'); if (b) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } return; }
  G.ult = 0; UV.t = 0; UV.fired = false;
  UV.off.subVectors(camera.position, controls.target);
  const A = { clip: 'cast_a_spell', from: 0.95, to: 4, ts: 1.5, chain: 99, ult: true };
  G.atk = { A, kind: 'tech', a: playOn(hero, G, A.clip, { once: true, from: A.from, ts: A.ts, fade: 0.12 }), face: G.heading, lunge: 0, done: true, moved: 0, hi: 0 };
  G.loco = ''; POW.shield = Math.max(POW.shield, UREL + 0.3);
  UV.g.visible = true; UV.g.scale.setScalar(0.01);
  hitText(new THREE.Vector3(G.pos.x, 2.6, G.pos.z), 'نهائية: ' + ULT.name, 'tech');
  banner(ULT.name, 'الوقت يبطأ...', 'gold'); sfx('charge'); sfx('wind'); rumble(0.4, 0.8, 1500);
  if (G.duel) rivalNotice('blast');
}
function updUlt(dtReal) {
  if (UV.t < 0) return;
  UV.t += dtReal;
  const t = UV.t, c = _qv1.set(G.pos.x, G.y + 1.15, G.pos.z);
  UV.g.position.copy(c);
  if (t < UREL) {
    const f = t / UREL;
    G.slow = 0.3; dragging = Math.max(dragging, 0.3);
    UV.g.scale.setScalar(0.2 + f * 0.9);
    UV.rs.forEach((r, i) => { r.rotation.z += dtReal * (6 + i * 3) * (i % 2 ? -1 : 1); r.rotation.y += dtReal * (2 + i); });
    UV.core.scale.setScalar(0.6 + f * 0.6 + Math.sin(t * 30) * 0.05);
    // ريح تدور وتنسحب للجسم
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * 6.28, r = 3 + Math.random() * 1.5;
      spark(c.x + Math.cos(a) * r, 0.1 + Math.random() * 2.2, c.z + Math.sin(a) * r, -Math.sin(a) * 7 - Math.cos(a) * 3.5, 0.4, Math.cos(a) * 7 - Math.sin(a) * 3.5, 0.45, i % 3 ? 0x8fdcff : 0xffffff);
    }
    if (Math.random() < 0.25) { const a = Math.random() * 6.28; zap(c, _qv2.set(c.x + Math.cos(a) * 2, c.y + (Math.random() - 0.5) * 1.6, c.z + Math.sin(a) * 2), 0xcff2ff, 0.12, 0.3); }
    aura.k = 1; aura.m.color.set(0xbff0ff);
    // الكاميرا تقرّب من البطل
    _qv2.copy(UV.off).setLength(3.6); _qv2.y = Math.max(_qv2.y, 0.6) * 0.55 + 0.4;
    camera.position.lerp(_qv3.copy(controls.target).add(_qv2), 1 - Math.exp(-dtReal * 3));
  } else {
    if (!UV.fired) {
      UV.fired = true; G.slow = 1;
      UV.wave.visible = UV.wave2.visible = true;
      UV.wave.position.set(c.x, 0.2, c.z); UV.wave2.position.set(c.x, 0.9, c.z);
      fxDamage('p', c.x, c.z, 13, 55, true, 5, 'ult', null, null, true);
      for (const d of targets()) if (d.isFoe && Math.hypot(d.x - c.x, d.z - c.z) < 13) ringFx(_qv2.set(d.x, 1, d.z), 0xffffff, 1.4);
      burst(c, 140, 0x9fe4ff, 9, 0.9, 1); burst(c, 30, 0xffffff, 6, 0.4, 0);
      fxLight(c, 0xbff0ff, 32, 0.7); sfx('thunder'); sfx('heavy'); rumble(1, 1, 600);
      G.shake = Math.max(G.shake, 0.9); G.stop = Math.max(G.stop, 0.12);
      POW.shield = 6; banner(ULT.name, 'محمي ٦ ثواني', 'gold');
      if (G.atk && G.atk.A.ult) G.atk = null;
    }
    const f = Math.min(1, (t - UREL) / (UEND - UREL)), e = 1 - (1 - f) * (1 - f);
    UV.wave.scale.setScalar(1 + e * 14); UV.wave.material.opacity = 0.9 * (1 - f);
    UV.wave2.scale.setScalar(1 + e * 10); UV.wave2.material.opacity = 0.6 * (1 - f); UV.wave2.rotation.z += dtReal * 4;
    UV.g.scale.setScalar(1.1 + e * 1.6); UV.rs.forEach(r => { r.material.opacity = 0.9 * (1 - f); r.rotation.z += dtReal * 9; }); UV.core.material.opacity = 0.4 * (1 - f) * (1 - f); UV.core.scale.setScalar(Math.max(0.01, 1 - e));
    // الكاميرا ترجع بنعومة
    camera.position.lerp(_qv3.copy(controls.target).add(UV.off), 1 - Math.exp(-dtReal * 3.5));
    if (t >= UEND) endUlt();
  }
}
function endUlt() {
  UV.t = -1; G.slow = 1; UV.g.visible = UV.wave.visible = UV.wave2.visible = false;
  UV.rs.forEach(r => r.material.opacity = 0.9); UV.core.material.opacity = 0.5;
  if (G.atk && G.atk.A.ult) G.atk = null;
}

// ---- الكرة العظمى: كرة زرقا كبيرة ضررها ١٥٠ ----
const BG = (() => {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xd8f4ff).multiplyScalar(2.2) }));
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.85, 32, 20), addM(0x1f7fff, 0.5));
  const outer = new THREE.Mesh(new THREE.SphereGeometry(1.12, 32, 20), addM(0x58c8ff, 0.2));
  const rs = [0.2, 1.1, 2.0].map((rx, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1.0 + i * 0.12, 0.03 - i * 0.006, 6, 64), addM(i === 1 ? 0xffffff : 0x8fdcff, 0.85)); m.rotation.x = rx; g.add(m); return m; });
  g.add(core, shell, outer); g.visible = false; scene.add(g);
  return { g, core, shell, outer, rs, mode: 0, k: 0, t: 0, life: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), tg: null, lt: 0 };
})();
function throwGiant() {
  const fwd = heroFwd();
  BG.tg = nearestTarget(fwd, 26) || nearestAny(26);
  BG.mode = 2; BG.life = 3.2; BG.t = 0; BG.k = 1;
  const aim = BG.tg ? new THREE.Vector3(BG.tg.x, 1.2, BG.tg.z) : BG.pos.clone().addScaledVector(fwd, 20).setY(1.2);
  BG.vel.subVectors(aim, BG.pos).normalize().multiplyScalar(12);
  burst(BG.pos, 60, 0x8fdcff, 4, 0.5, 0); ringFx(BG.pos, 0xbff0ff, 2.4);
  G.shake = Math.max(G.shake, 0.45); sfx('blast'); sfx('wind'); rumble(0.6, 0.9, 300);
}
function giantBoom() {
  const p = BG.pos.clone();
  BG.mode = 3; BG.t = 0;
  fxDamage('p', p.x, p.z, 3.4, 150, true, 6, 'giant', null, null, true);
  burst(p, 180, 0x6fc8ff, 9, 0.9, 2); burst(p, 60, 0xffffff, 5, 0.5, 0);
  ringFx(p, 0xbff0ff, 4); ringFx(_qv1.set(p.x, 0.15, p.z), 0x58c8ff, 5); ringFx(_qv1.set(p.x, 0.6, p.z), 0xffffff, 3.2);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; zap(p, _qv2.set(p.x + Math.cos(a) * 3.4, 0.1 + Math.random(), p.z + Math.sin(a) * 3.4), 0xdff6ff, 0.3, 0.5); }
  for (let i = 0; i < 6; i++) spawnDebris(_qv1.set(p.x, 0.3, p.z), new THREE.Vector3(Math.cos(i) , 0, Math.sin(i)), i);
  fxLight(p, 0x58c8ff, 40, 0.8);
  G.shake = Math.max(G.shake, 1); G.stop = Math.max(G.stop, 0.15); sfx('thunder'); sfx('heavy'); rumble(1, 1, 500);
}
function giantOff() { if (typeof BG === 'undefined') return; BG.mode = 0; BG.k = 0; BG.g.visible = false; }
function updGiant(dt, dtReal) {
  if (!BG.mode) { BG.g.visible = false; return; }
  BG.g.visible = true;
  const spin = dtReal * (BG.mode === 2 ? 14 : 9);
  BG.rs.forEach((r, i) => { r.rotation.z += spin * (i % 2 ? -1 : 1); r.rotation.y += spin * 0.4; });
  BG.shell.rotation.y += dtReal * 18; BG.outer.scale.setScalar(1 + Math.sin(T * 25) * 0.05);
  if (BG.mode === 1) {
    // تتجمع فوق اليد وتكبر
    if (!(G.atk && G.atk.A.tech === 'giant')) { giantOff(); return; }
    const A = G.atk.A, f = Math.max(0, Math.min(1, (G.atk.a.time - A.from) / (A.rel - A.from)));
    BG.k += (f - BG.k) * Math.min(1, dtReal * 8);
    const hand = hero.bones.RightHand.getWorldPosition(_qv1);
    BG.pos.set(hand.x, Math.max(hand.y, G.y + 1.4) + 0.4 + BG.k * 0.9, hand.z).addScaledVector(heroFwd(), 0.35);
    BG.g.position.copy(BG.pos); BG.g.scale.setScalar(0.15 + BG.k * 0.85);
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.28, r = 2.4, c = BG.pos;
      spark(c.x + Math.cos(a) * r, c.y + (Math.random() - 0.5) * 1.6, c.z + Math.sin(a) * r, -Math.sin(a) * 5 - Math.cos(a) * 4, 0, Math.cos(a) * 5 - Math.sin(a) * 4, 0.45, i % 2 ? 0x58c8ff : 0xffffff);
    }
    if (Math.random() < 0.2) zap(BG.pos, _qv2.set(BG.pos.x + (Math.random() - 0.5) * 2.4, BG.pos.y + (Math.random() - 0.5) * 2.4, BG.pos.z + (Math.random() - 0.5) * 2.4), 0xcff2ff, 0.1, 0.25);
    aura.k = 1;
  } else if (BG.mode === 2) {
    BG.t += dt; BG.life -= dt;
    if (BG.tg && !BG.tg.dead) { _qv1.set(BG.tg.x, 1.2, BG.tg.z).sub(BG.pos).normalize().multiplyScalar(12); BG.vel.lerp(_qv1, Math.min(1, dt * 3)); }
    BG.pos.addScaledVector(BG.vel, dt); BG.pos.y = Math.max(1.1, BG.pos.y);
    BG.g.position.copy(BG.pos); BG.g.scale.setScalar(1);
    for (let i = 0; i < 4; i++) spark(BG.pos.x + (Math.random() - 0.5) * 1.4, BG.pos.y + (Math.random() - 0.5) * 1.4, BG.pos.z + (Math.random() - 0.5) * 1.4, -BG.vel.x * 0.15, 0, -BG.vel.z * 0.15, 0.4, i % 2 ? 0x3f9fff : 0xbff0ff);
    if ((BG.lt -= dtReal) <= 0) { BG.lt = 0.35; fxLight(BG.pos, 0x3f9fff, 14, 0.4, BG.g); }
    let hit = false;
    for (const d of targets()) if (!d.dead && Math.hypot(d.x - BG.pos.x, d.z - BG.pos.z) < d.r + 1.0) { hit = true; break; }
    const out = Math.hypot(BG.pos.x - G.bc.x, BG.pos.z - G.bc.z) > G.bound + 1;
    if (hit || BG.life <= 0 || out) giantBoom();
  } else if (BG.mode === 3) {
    BG.t += dtReal; const f = Math.min(1, BG.t / 0.5);
    BG.g.scale.setScalar(1 + f * 3.2);
    BG.shell.material.opacity = 0.5 * (1 - f); BG.outer.material.opacity = 0.2 * (1 - f); BG.core.visible = f < 0.3;
    BG.rs.forEach(r => r.material.opacity = 0.85 * (1 - f));
    if (f >= 1) { giantOff(); BG.shell.material.opacity = 0.5; BG.outer.material.opacity = 0.2; BG.core.visible = true; BG.rs.forEach(r => r.material.opacity = 0.85); }
  }
}

// ---- الشفاء: ٥ مرات تعبي الدم كامل ----
G.heals = 5; let healShown = -1, healCd = 0;
function useHeal() {
  if (!hero || !G.on || G.ko || G.lock) return;
  if (healCd > 0) return;
  if (G.heals <= 0) { toast('خلصت مرات الشفاء'); sfx('tick'); return; }
  if (G.hp >= G.max) { toast('دمك كامل'); return; }
  G.heals--; G.hp = G.max; updBars(); healCd = 0.8;
  const c = new THREE.Vector3(G.pos.x, 1, G.pos.z);
  burst(c, 70, 0x6dff9e, 3.5, 0.9, -1.5); burst(c, 25, 0xffffff, 2, 0.6, -1); ringFx(c.clone().setY(0.15), 0x6dff9e, 2.4); ringFx(c, 0xbfffd8, 1.6);
  fxLight(c, 0x6dff9e, 14, 0.6);
  hitText(new THREE.Vector3(G.pos.x, 2.5, G.pos.z), 'شفاء كامل! باقي ' + AR(G.heals), 'tech');
  sfx('clone'); rumble(0.2, 0.5, 200);
  const b = $('heal'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
}
function updHealBtn(dtReal) {
  if (healCd > 0) healCd -= dtReal;
  if (G.heals !== healShown) { healShown = G.heals; $('healN').textContent = AR(G.heals); $('heal').classList.toggle('dim', G.heals <= 0); }
}
$('heal').addEventListener('pointerdown', e => { e.preventDefault(); useHeal(); });

// ---- التحديث العام + التنظيف ----
let pwShown = '';
function updPowers(dt, dtReal) {
  if (!hero) return;
  for (const k in POW) if (POW[k] > 0) POW[k] = Math.max(0, POW[k] - dtReal);
  G.ult = Math.min(100, G.ult + dtReal * 0.5);
  updHandSphere(dt, dtReal); updGhosts(dt); updImages(dtReal); updBlade(dtReal); updStorm(dtReal); updGiant(dt, dtReal); updHealBtn(dtReal); updArcs(dtReal); updUlt(dtReal);
  // شريط الحالات الفعالة
  const parts = [];
  if (POW.blade > 0) parts.push('🗡️ ' + AR(Math.ceil(POW.blade)));
  if(hero.id==='deku'&&apex.power>0)parts.push('⚡ فول كاول '+AR(Math.ceil(apex.power)));if (POW.storm > 0) parts.push('🌩️ ' + AR(Math.ceil(POW.storm)));
  if (POW.shield > 0.6) parts.push('🛡️ ' + AR(Math.ceil(POW.shield)));
  const txt = parts.join('   ');
  if (txt !== pwShown) { pwShown = txt; $('pw').textContent = txt; $('pw').hidden = !txt; }
}
function clearPowers() {
  if (!G.pwReady) return;
  for (const k in POW) POW[k] = 0;
  HS.on = false; HS.k = 0; HS.g.visible = false; BL.k = 0; BL.g.visible = false;
  for (const o of GH) { o.on = false; o.boom = 0; o.g.visible = false; }
  if (UV.t >= 0) endUlt();
  endStorm(); G.tcd = {}; G.slow = 1; giantOff();
  if (aiPool) aiPool.forEach(a => a.root.visible = false);
}

// ---------- شريط التقنيات (٤ خانات + النهائية) ----------
let slotBtns = [], ultBtn = null;
function buildTechbar() {
  $('techbar').querySelectorAll('.tb').forEach(b => b.remove());
  const html = S.load.map((k, i) => {
    const t = TECH[(S.hero==='gojo'||S.hero==='deku')?['orbit','giant','blink','storm'][i]:k];
    if (!t) return `<button class="tb empty" data-i="${i}" style="--c:#6a6070"><span class="ic">＋</span><b>فاضي</b><i>اختار من التخصيص</i><small class="kb">${i + 1}</small><small class="pd">${SLOTPAD[i]}</small></button>`;
    return `<button class="tb" data-i="${i}" style="--c:#${hex(t.color)}"><span class="ic">${t.icon}</span><b>${t.el}</b><i>${t.name}</i><small class="kb">${i + 1}</small><small class="pd">${SLOTPAD[i]}</small><em>${AR(t.cost)}</em><span class="cdn"></span></button>`;
  }).join('') + `<button class="tb ult" data-u="1" style="--c:#${hex(ULT.color)}"><span class="ic">${ULT.icon}</span><b>${ULT.el}</b><i>${ULT.name}</i><small class="kb">5</small><small class="pd">L1 + R1</small><em class="up">٠٪</em></button>`;
  $('techbar').insertAdjacentHTML('beforeend', html);
  slotBtns = S.load.map((k, i) => ({ k, el: $('techbar').querySelector(`[data-i="${i}"]`), ok: null, cd: -1 }));
  ultBtn = { el: $('techbar').querySelector('.ult'), v: -1 };
}
function slotTech(i) {if(hero?.id==='gojo')return castV(i);if(hero?.id==='deku')return smash(i); const k = S.load[i]; if (k) startTech(k); else toast('الخانة فاضية: اختار تقنية من التخصيص'); }
function techFlash2(kind, ok) { const s = slotBtns.find(x => x.k === kind); if (!s) return; const b = s.el; b.classList.remove(ok ? 'go' : 'no'); void b.offsetWidth; b.classList.add(ok ? 'go' : 'no'); }
function updSlots(dt) {
  for (const k in G.tcd) if (G.tcd[k] > 0) G.tcd[k] = Math.max(0, G.tcd[k] - dt);
  if(hero?.id==='gojo'){
 for(let i=0;i<5;i++){
 const b=i===4?ultBtn.el:slotBtns[i].el,cd=voidState.cd[i]
 b.style.setProperty('--c','#'+hex(vColors[i]));b.classList.remove('dim')
 b.style.setProperty('--cd',cd/vDelay[i]);b.style.setProperty('--u',1-cd/vDelay[i])
 b.classList.toggle('cool',cd>0);b.classList.toggle('ready',!cd)
 b.querySelector('b').textContent=vNames[i];b.querySelector('i').textContent=vNotes[i]
 b.querySelector('.ic').textContent=['◉','✹','✦','∞','◌'][i]
 b.querySelector('em').textContent=i===4?(cd?AR(Math.ceil(cd))+'ث':'جاهز'):''
 if(i<4)b.querySelector('.cdn').textContent=cd?AR(Math.ceil(cd)):''
 }
 return
 }
 for (const [i,s] of slotBtns.entries()) {
    if(hero?.id==='deku'){
     let cd=apex.cd[i];s.el.classList.toggle('cool',cd>0);s.el.classList.remove('dim');s.el.style.setProperty('--cd',cd/[2,5,12,4][i]);s.el.style.setProperty('--c','#47fbbb')
     s.el.querySelector('.cdn').textContent=cd?AR(Math.ceil(cd)):''
     s.el.querySelector('b').textContent=['ديلاوير','ديترويت','فول كاول','سماش'][i]
     s.el.querySelector('i').textContent=['طلقة إصبع','قبضة مشحونة','شحن القوة','ركلة اندفاع'][i]
     s.el.querySelector('em').textContent='';s.el.querySelector('.ic').textContent=['➶','✊','ϟ','✦'][i];continue
    }
    const t = TECH[s.k]; if (!t) continue;
    const cd = G.tcd[s.k] || 0, ok = G.en >= t.cost && cd <= 0;
    if (s.ok !== ok) { s.ok = ok; s.el.classList.toggle('dim', !ok); }
    const f = t.cd ? Math.round(cd / t.cd * 50) / 50 : 0;
    if (f !== s.cd) { s.cd = f; s.el.style.setProperty('--cd', f); s.el.querySelector('.cdn').textContent = cd > 0 ? AR(Math.ceil(cd)) : ''; s.el.classList.toggle('cool', cd > 0); }
  }
  if (ultBtn) {
    if(stormHero()){
      const cd=Math.max(0,Math.ceil((rechargeAt-performance.now())/1000)),el=ultBtn.el
      if(ultBtn.sec!==cd){
        ultBtn.sec=cd;el.style.setProperty('--u',1-cd/20);el.querySelector('b').textContent='الدوّامة'
        el.querySelector('i').textContent='دوّامة الكوكب';el.querySelector('.up').textContent=cd?AR(cd)+'ث':'جاهزة'
        el.classList.toggle('ready',!cd)
      }
      return
    }
    const v = Math.floor(G.ult);
    if (v !== ultBtn.v) { ultBtn.v = v; ultBtn.el.style.setProperty('--u', v / 100); ultBtn.el.querySelector('.up').textContent = AR(v) + '٪'; ultBtn.el.classList.toggle('ready', v >= 100); }
  }
}
buildTechbar();
$('techbar').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-i],[data-u]'); if (!b) return; e.preventDefault();
  if (b.dataset.u) startUlt(); else slotTech(+b.dataset.i);
});
document.addEventListener('keydown', e => {
  if (!G.on || e.target.tagName === 'INPUT' || e.repeat) return;
  const m = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code];
  if (m != null) slotTech(m);
  if (e.code === 'Digit5' || e.code === 'Numpad5') startUlt();
});

// ---------- اختيار التقنيات في التخصيص ----------
function renderLoadout() {
  const el = $('loadout'); if (!el) return;
  el.innerHTML = Object.entries(TECH).map(([k, t]) => {
    const i = S.load.indexOf(k);
    return `<button class="ld${i >= 0 ? ' on' : ''}" data-k="${k}" style="--c:#${hex(t.color)}"><span class="ic">${t.icon}</span><b>${t.name}</b><small>${t.el} • ${AR(t.cost)} طاقة${t.cd ? ' • ' + AR(t.cd) + ' ث' : ''}</small>${i >= 0 ? `<em>${AR(i + 1)}</em>` : ''}<span class="ds">${t.desc || ''}</span></button>`;
  }).join('') + `<div class="ld ultc" style="--c:#${hex(ULT.color)}"><span class="ic">${ULT.icon}</span><b>${S.hero==='boruto'?'دوّامة الكوكب':ULT.name}</b><small>النهائية • دايماً مجهزة • زر 5 أو L1 + R1</small><span class="ds">${S.hero==='boruto'?'اقترب من خصم واضربه بدوّامة في البطن. تتجدد كل ٢٠ ثانية.':ULT.desc}</span></div>`;
}
$('loadout')?.addEventListener('click', e => {
  const b = e.target.closest('.ld[data-k]'); if (!b) return;
  const k = b.dataset.k, i = S.load.indexOf(k);
  if (i >= 0) S.load[i] = null;
  else { const j = S.load.indexOf(null); if (j < 0) { toast('الخانات الأربع مليانة: شيل تقنية أول'); sfx('tick'); return; } S.load[j] = k; sfx('tick'); }
  persist(); renderLoadout(); buildTechbar();
G.pwReady = true;
});
if (!Array.isArray(S.load) || S.load.length !== 4) S.load = fresh().load;
S.load = S.load.map(k => (TECH[k] ? k : null));
if (!S.gv) { S.gv = 1; if (!S.load.includes('giant')) { const j = S.load.indexOf(null); S.load[j >= 0 ? j : 1] = 'giant'; } persist(); }
renderLoadout(); buildTechbar();
G.pwReady = true;


// ---------- يد تحكم بلايستيشن ٥ (DualSense) وأي يد قياسية ----------
const PAD = { on: false, gp: null, prev: [], lx: 0, ly: 0, rx: 0, ry: 0, block: false, sprint: false, l1: false };
const dz = v => (Math.abs(v) < 0.16 ? 0 : (v - Math.sign(v) * 0.16) / 0.84);
function rumble(strong, weak, ms) {
  const a = PAD.gp && PAD.gp.vibrationActuator; if (!a || !a.playEffect) return;
  try { a.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {}
}
addEventListener('gamepadconnected', () => toast('يد التحكم اتصلت 🎮 اضغط ✕ للبدء'));
function pollPad() {
  const list = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp = null; for (const g of list) if (g && g.connected) { gp = g; break; }
  if (!gp) {
    if (PAD.on) { PAD.on = false; document.body.classList.remove('pad'); }
    PAD.gp = null; PAD.lx = PAD.ly = PAD.rx = PAD.ry = 0; PAD.block = PAD.sprint = PAD.l1 = false; return;
  }
  if (!PAD.on) { PAD.on = true; document.body.classList.add('pad'); }
  PAD.gp = gp;
  const now = gp.buttons.map(b => !!(b && (b.pressed || b.value > 0.45)));
  const down = i => now[i] && !PAD.prev[i];
  PAD.lx = dz(gp.axes[0] || 0); PAD.ly = dz(gp.axes[1] || 0); PAD.rx = dz(gp.axes[2] || 0); PAD.ry = dz(gp.axes[3] || 0);
  
  PAD.l1 = now[4]; PAD.block = now[5] && !now[4]; PAD.sprint = now[7]||now[10];
  if(lf.busy){PAD.prev=now;return}
 if(!$('journal').hidden){let a=[...$('journal').querySelectorAll('button')],i=a.indexOf(document.activeElement);if(down(1)||down(6))shut();else if(down(0))a[Math.max(0,i)]?.click();else if(down(12)||down(13)||down(14)||down(15))a[(i+(down(12)||down(15)?-1:1)+a.length)%a.length].focus();PAD.prev=now;return}
 if(down(6)&&G.on){mapBook();PAD.prev=now;return}if(town.on&&down(11))climb();
 if(town.on&&down(9)){book();PAD.prev=now;return}
 if(town.on&&down(3)&&lf.near&&!now[4]){visit(lf.near);PAD.prev=now;return}
 
  if(G.world&&(!doors.hidden||down(11))){
    if(down(11))openDoors()
    else if(!doors.hidden){
     if(down(0))route();else if(down(1))closeDoors();else if(down(3))toMission();
     else for(let [i,v] of [[12,-2],[13,2],[14,1],[15,-1]])if(down(i))selectRoute(choice+v)
    }else toMission()
    PAD.prev=now;return
  }
  if (!$('dres').hidden) { if (down(0)) $('dAgain').click(); if (down(1)) $('dTrain').click(); }
  else if (!$('res').hidden) { if (down(0)) $('again').click(); if (down(1)) $('resClose').click(); }
  else if (!G.on) {
    if (down(0)) enterTown();
    if (down(3)) enterWorld();
    if (down(9)) startDuel();
    if (down(4) || down(5)) { const ids = Object.keys(HEROES); const n = ids[(ids.indexOf(S.hero) + (down(5) ? 1 : ids.length - 1)) % ids.length]; setHero(n).then(() => toast(HEROES[n].name + ' جاهز')); }
  } else {
    if (W.dlg) { if (down(0) || down(1)) nextDlg(); }
    else if (PAD.l1) { if (down(2)) slotTech(0); if (down(3)) slotTech(1); if (down(1)) slotTech(2); if (down(0)) slotTech(3); if (down(5)) startUlt(); }
    else { if (down(0) && !(G.world && interact())) jump(); if (down(2)) startAttack('punch'); if (down(3)) startAttack('kick'); if (down(1)) startAttack('flip'); }
    if(down(14))cast(false);if(down(15))cast(true);if(down(12))useHeal();if(down(13))startAttack('blast');
    if (down(9)&&!lf.battle) { if (G.world) { renderCombos(); $('cmb').hidden = !$('cmb').hidden; } else startDuel(); }
    if (down(8)) exitArena();
  }
  PAD.prev = now;
}
// العصا اليمين تلف الكاميرا
const _sph = new THREE.Spherical();
function padCamera(dt) {
  if (!PAD.on || (!PAD.rx && !PAD.ry)) return;
  const off = camera.position.clone().sub(controls.target);
  _sph.setFromVector3(off);
  _sph.theta -= PAD.rx * 2.6 * dt;
  _sph.phi = Math.max(0.35, Math.min(Math.PI * 0.605, _sph.phi - PAD.ry * 1.6 * dt));
  off.setFromSpherical(_sph); camera.position.copy(controls.target).add(off);
  dragging = 1.5;
}

// ---------- الحركة في الساحة ----------
function setLoco(name, fade = 0.2) {
  if (G.loco === name) return;
  G.loco = name;
  const a = hero.acts[name];
  a.reset(); a.setLoop(THREE.LoopRepeat); a.setEffectiveWeight(1); a.play();
  if (hero.cur && hero.cur !== a) hero.cur.crossFadeTo(a, fade, false);
  hero.cur = a;
}
function arenaUpdate(dtReal) {
  if(vortex)return updateVortex(dtReal);if(town.on&&town.sitting)return seated(dtReal);
  // توقف لحظة الضربة يعطي إحساس بالقوة
  let dt = dtReal * G.slow;
  if (G.stop > 0) { G.stop -= dtReal; dt = dtReal * 0.06; }
  const s = hero.root.scale.x;
  const inp = moveInput();
  const mag = Math.min(1, inp.length());
  // العد التنازلي قبل النزال
  if (G.cd > 0) {
    G.cd -= dtReal;
    const n = Math.ceil(G.cd - 0.6), txt = n > 0 ? AR(n) : 'قاتل!';
    if (txt !== cdShown) { cdShown = txt; const el = $('cdown'); el.textContent = txt; el.hidden = false; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); sfx(n > 0 ? 'tick' : 'heavy'); }
    if (G.cd <= 0) $('cdown').hidden = true;
  }
  if (G.stun > 0) { G.stun -= dt; if (G.stun <= 0) G.loco = ''; }
  const locked = G.ko || G.cd > 0 || G.stun > 0 || G.lock || (G.duel && R.ko);
  G.block = !!((keys.KeyF || G.blockHeld || PAD.block) && !G.atk && !G.air && !locked);
  const sprint = (keys.ShiftLeft || keys.ShiftRight || G.sprintHeld || PAD.sprint) && !G.block;
  let speedT = 0;
  if (!G.atk && !locked) speedT = mag < 0.05 ? 0 : (mag < 0.55 ? 1.4 + mag * 3 : (sprint ? 8.2 : 4.8) * Math.min(1, mag * 1.2)) * (POW.storm > 0 ? 1.35 : 1);
  if (G.block) speedT = Math.min(speedT, 1.3);
  if (G.air) speedT = Math.max(speedT, G.vel.length());
  // تسارع وتباطؤ
  const want = mag > 0.05 && !G.atk && !locked ? inp.clone().normalize().multiplyScalar(speedT) : new THREE.Vector3();
  G.vel.lerp(want, Math.min(1, dt * (G.air ? 2.5 : G.ko ? 3 : mag > 0.05 ? 9 : 12)));
  // وقت الصد في النزال يبقى مواجه للخصم
  if (G.block && G.duel && R.on) G.heading = turnTo(G.heading, Math.atan2(R.pos.x - G.pos.x, R.pos.z - G.pos.z), dt * 12);
  else if (mag > 0.05 && !G.atk && !locked) G.heading = turnTo(G.heading, Math.atan2(inp.x, inp.z), dt * (sprint ? 9 : 13));
  G.pos.addScaledVector(G.vel, dt);
  // القفز
  if (G.air) {
    G.vy -= 19 * dt; G.y += G.vy * dt;
    const a = hero.acts.jump;
    a.time = G.vy > 0 ? 0.55 + (1 - G.vy / 6.4) * 0.17 : 0.72 + Math.min(1, -G.vy / 6.4) * 0.2;
    if (G.vy<0&&G.y <= (town.on?townFloor(G.pos.x,G.pos.z):0)) { G.y = town.on?townFloor(G.pos.x,G.pos.z):0;town.airStep=0; G.vy = 0; G.air = false; G.loco = ''; sfx('land'); if (G.dive) { G.dive = false; diveImpact(); } burst(new THREE.Vector3(G.pos.x, 0.05, G.pos.z), 14, 0xc9a98a, 1.6, 0.5, 2); }
  }
  // التصادم
  if(town.on){townTick(dtReal);if(!town.leap)townWalk()}
  solid(G.pos, 0.32);
  if (!G.duel) for (const d of dummies) if (!d.dead && d.g.visible) pushOut(d.x, d.z, d.r + 0.3);
  clampB(G.pos);
  // الحركة
  if(!G.atk){buffered=[];G.str=""} updAttack(dt);
  if(G.duel&&!voidState.time){rivalUpdate(dt);enemySkill(dt)}else if(G.duel&&R.ko){rivalUpdate(dt)}
  if (G.world) worldUpdate(dt, dtReal);
  updTech(dt);
  const spd = Math.hypot(G.vel.x, G.vel.z);
  if (!G.atk && !G.air && !locked) {
    if (spd < 0.35) setLoco('idle', 0.25);
    else if (spd < 2.6) { setLoco('walk', 0.22); hero.acts.walk.timeScale = Math.max(0.6, spd / (0.648 * s)); }
    else { setLoco('run', 0.2); hero.acts.run.timeScale = stormHero()?THREE.MathUtils.clamp(spd/(2.65*s),.8,1.46):Math.max(0.8, spd / (2.37 * s)) * (spd > 6 ? 0.82 : 1); }
  }
  hero.root.position.set(G.pos.x, G.y, G.pos.z);
  hero.root.rotation.y = G.heading + G.spin;
  hero.mixer.update(dt);hero.standBlend=THREE.MathUtils.damp(hero.standBlend||0,spd<.24?1:0,10,dt);
  const ninjaOn = !G.atk && !G.air && !locked && spd > 6 ? 1 : 0;
  hero.ninja += (ninjaOn - hero.ninja) * Math.min(1, dt * 7);
  ninjaOverlay(hero, hero.ninja, T);
  const still=!G.ko&&!locked&&!G.air&&!G.atk&&!G.block&&spd<.24
  hero.breathe=THREE.MathUtils.damp(hero.breathe||0,still?1:0,7,dt)
  if(hero.breathe>.01&&hero.bones.Spine){
    const axis=xyz(Math.cos(G.heading),0,-Math.sin(G.heading)),breath=.014*hero.breathe*Math.sin(T*2.56)
    rotateWorld(hero.bones.Spine,axis,breath);rotateWorld(hero.bones.Neck,axis,-breath*.67)
  }
  G.guardW = (G.guardW || 0) + ((G.block ? 1 : 0) - (G.guardW || 0)) * Math.min(1, dt * 16);
  guardOverlay(hero, G.guardW);
  // الهالة تتبع البطل
  if (!(G.atk && (G.atk.A.orb != null || G.atk.A.tech) && !G.atk.done)) aura.k = Math.max(0, aura.k - dt * 2.5);
  if (!(G.atk && G.atk.A.tech)) { aura.m.color.set(S.aura); aura.light.color.set(S.aura); ringMat.color.set(S.aura); }
  aura.pts.position.set(G.pos.x, G.y, G.pos.z); aura.light.position.set(G.pos.x, G.y + 1.1, G.pos.z); ring.position.set(G.pos.x, 0.02, G.pos.z);
  // خطوط السرعة حول البطل
  speed.lines.position.set(G.pos.x, G.y, G.pos.z); speed.lines.rotation.y = G.heading;
  const sOn = hero.ninja * 0.45;
  speed.m.opacity += (sOn - speed.m.opacity) * Math.min(1, dt * 5);
  if (speed.m.opacity > 0.01) {
    speed.data.forEach((d, i) => {
      d.z -= dt * 26; if (d.z < -7) { d.z = 7; d.x = (Math.random() - 0.5) * 4; d.y = 0.2 + Math.random() * 2.4; }
      speed.pos.set([d.x, d.y, d.z, d.x, d.y, d.z + d.l], i * 6);
    });
    speed.lines.geometry.attributes.position.needsUpdate = true;
  }
  // الشمس تتبع البطل عشان الظل يبقى حاد
  key.position.set(G.pos.x + 4, 6, G.pos.z + 5); key.target.position.set(G.pos.x, 0, G.pos.z);
  // الدمى
  for (const d of dummies) {
    if (lite.on && town.on && !offices.on) d.g.visible = Math.hypot(d.x - G.pos.x, d.z - G.pos.z) < 24 && lite.sees(d.x, d.z);
    if (d.dead) {
      d.dead -= dt;
      if (d.dead <= 0) { resetDummy(d); d.pop = 0; burst(new THREE.Vector3(d.x, 0.3, d.z), 24, 0xd9c19a, 2, 0.6, 3); }
      continue;
    }
    d.vx += (-60 * d.tx - 5.5 * d.vx) * dt; d.vz += (-60 * d.tz - 5.5 * d.vz) * dt;
    d.tx += d.vx * dt; d.tz += d.vz * dt;
    d.tx = Math.max(-0.7, Math.min(0.7, d.tx)); d.tz = Math.max(-0.7, Math.min(0.7, d.tz));
    // نحوّل الميلان لإطار الدمية (لأنها ملفوفة)
    const ry = d.g.rotation.y, c = Math.cos(ry), sn = Math.sin(ry);
    d.pivot.rotation.x = d.tx * c - d.tz * sn; d.pivot.rotation.z = d.tx * sn + d.tz * c;
    d.flash = Math.max(0, d.flash - dt * 6);
    for (const m of d.mats) m.emissive.setScalar(d.flash * 0.8);
    d.pop = Math.min(1, d.pop + dt * 3); const ps = d.pop < 1 ? 1 - Math.pow(1 - d.pop, 3) * Math.cos(d.pop * 9) * 0.3 : 1;
    d.pivot.scale.setScalar(Math.max(0.01, ps));
    d.fill.scale.x = Math.max(0.001, d.hp / d.max); d.fill.position.x = -0.35 * (1 - d.hp / d.max);
    d.fill.material.color.setHSL(0.11 * d.hp / d.max, 0.85, 0.55);
    d.bar.quaternion.copy(camera.quaternion);
    d.bar.visible = d.hp < d.max;
  }
  // الكومبو والتحدي
  if (G.combo) { G.comboT -= dtReal; if (G.comboT <= 0) { G.combo = 0; updHud(); } }
  if (G.chal) { G.timeLeft -= dtReal; updHud(); if (G.timeLeft <= 0) { G.timeLeft = 0; endChallenge(); } }
  updOrbs(dt); updSparks(dtReal); updRings(dtReal); updDebris(dt); updFloat(dtReal);
  // الكاميرا تتبع البطل
  const dp = _f.subVectors(G.pos, G.lastCam); G.lastCam.copy(G.pos);
  camera.position.add(dp);
  controls.target.set(G.pos.x, G.y * 0.6 + 1.25, G.pos.z);
  padCamera(dtReal);
  if (dragging < 50) dragging = Math.max(0, dragging - dtReal);
  if (G.duel && R.on && dragging <= 0) {
    // الكاميرا تلف ورا البطل وتطالع الخصم
    const v = _p.set(R.pos.x - G.pos.x, 0, R.pos.z - G.pos.z); const L = v.length();
    if (L > 0.5) {
      v.divideScalar(L);
      // كاميرا فوق الكتف: مزاحة للجنب عشان الخصم ما يختفي ورا البطل
      const dist = Math.min(9, 5.2 + L * 0.45);
      const want = new THREE.Vector3(G.pos.x - v.x * dist + v.z * 1.7, G.y + 2.5 + L * 0.1, G.pos.z - v.z * dist - v.x * 1.7);
      camera.position.lerp(want, 1 - Math.exp(-dtReal * 2.4));
      const k = Math.min(0.45, L * 0.12);
      controls.target.set(G.pos.x + v.x * L * k, 1.15, G.pos.z + v.z * L * k);
    }
  }
  updPowers(dt, dtReal);
  if (G.world) worldLate(dtReal);
  if(town.on){
    key.position.set(G.pos.x+SUN.x,G.y+SUN.y,G.pos.z+SUN.z);key.target.position.set(G.pos.x,G.y,G.pos.z)
    let old=town.elev;town.elev=THREE.MathUtils.damp(old,G.y,10,dtReal)
    controls.target.y=1.28+town.elev;camera.position.y+=town.elev-old
    ring.position.y=G.y+.02
  }
}
function pushOut(x, z, r) {
  const dx = G.pos.x - x, dz = G.pos.z - z, d = Math.hypot(dx, dz);
  if (d < r && d > 1e-4) { G.pos.x = x + dx / d * r; G.pos.z = z + dz / d * r; }
}

// ---------- التصادم العام (الساحة أو العالم) ----------
const ACOL = { c: OBST, s: [], b: [], river: false };
const WCOL = { c: [], s: [], b: [], river: true };
let COLS = ACOL;
function riverZ(x) { return 6 + 3.5 * Math.sin(x * 0.045) + 1.5 * Math.sin(x * 0.11 + 1); }
function solid(p, r) {
  for (const o of COLS.c) {
    const dx = p.x - o.x, dz = p.z - o.z, R0 = o.r + r;
    if (dx > R0 || dx < -R0 || dz > R0 || dz < -R0) continue;
    const d = Math.hypot(dx, dz); if (d < R0 && d > 1e-4) { p.x = o.x + dx / d * R0; p.z = o.z + dz / d * R0; }
  }
  for (const s of COLS.s) {
    if (s.off) continue;
    const bx = s.x2 - s.x1, bz = s.z2 - s.z1, L2 = bx * bx + bz * bz;
    const u = Math.max(0, Math.min(1, ((p.x - s.x1) * bx + (p.z - s.z1) * bz) / L2));
    const cx = s.x1 + bx * u, cz = s.z1 + bz * u, dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz), R0 = s.w + r;
    if (d < R0) { if (d < 1e-4) { const L = Math.sqrt(L2); p.x = cx - bz / L * R0; p.z = cz + bx / L * R0; } else { p.x = cx + dx / d * R0; p.z = cz + dz / d * R0; } }
  }
  for (const b of COLS.b) {
    const dx = p.x - b.x, dz = p.z - b.z;
    if (Math.abs(dx) > b.R + r || Math.abs(dz) > b.R + r) continue;
    let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    const ex = b.hx + r - Math.abs(lx), ez = b.hz + r - Math.abs(lz);
    if (ex > 0 && ez > 0) {
      if (ex < ez) lx += (lx < 0 ? -1 : 1) * ex; else lz += (lz < 0 ? -1 : 1) * ez;
      p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c;
    }
  }
  if (COLS.river && Math.abs(p.x) > 2.25) {
    const zc = riverZ(p.x), d = p.z - zc, hw = 3.2 + r;
    if (Math.abs(d) < hw) p.z = zc + (d < 0 ? -hw : hw);
  }
}
function placeDummy(d, x, z, fx, fz) { d.x = x; d.z = z; d.g.position.set(x, 0, z); d.g.rotation.y = Math.atan2(fx - x, fz - z); }

// ---------- العالم المفتوح: وادي الصقور (خريطة أصلية بالكامل) ----------
const WR = 88; // نصف قطر المنطقة القابلة للمشي
const W = { g: new THREE.Group(), built: false, npcs: [], seals: {}, zone: '', fight: null, cine: null, dlg: null, near: null, gateOpen: false, t: 0, mm: 0, camp: { on: false, wave: 0, next: 0 } };
W.g.visible = false; scene.add(W.g);
const ZONES = {
  village: { name: 'قرية الوادي', x: 0, z: 31, r: 21 },
  yard: { name: 'ساحة التدريب', x: -26, z: 24, r: 7 },
  bridge: { name: 'جسر النهر', x: 0, z: 7, r: 5 },
  cross: { name: 'مفترق الطرق', x: 0, z: -12, r: 5 },
  camp: { name: 'معسكر قطاع الطرق', x: 44, z: -18, r: 12.5, fr: 11.2 },
  canyon: { name: 'الوادي الأحمر', x: -46, z: -20, r: 12, fr: 11 },
  grove: { name: 'غابة الخيزران', x: -44, z: -48, r: 12, fr: 11 },
  ridge: { name: 'مرتفع الرياح', x: 44, z: -48, r: 11, fr: 10.5 },
  shrine: { name: 'نبع الشفاء', x: -14, z: -40, r: 4 },
  ruins: { name: 'أطلال الرماد', x: 0, z: -70, r: 13, fr: 12.2 },
};
const CP = { village: [0, 39, Math.PI], shrine: [-11.5, -37.5, Math.PI] };
Object.defineProperty(ZONES,'moon',{value:{name:'◉ قمر الدم • مادارا',x:0,z:0,r:14,fr:12.8}})
const VIL = {
 moon:{char:'madara',name:'مادارا',title:'سيّد قمر الدم',hp:820,diff:'hard',techs:['fire','bolt'],rim:0xff365c,spot:'moon',boss:true,blink:true,h:2.85,r:.61},
  dheeb: { char: 'bandit', name: 'ذيب', title: 'قاطع الطريق', diff: 'easy', hp: 150, techs: ['fire'], h: 1.9, rim: 0xff6a4a, spot: 'canyon', tint: 0xfff0e0 },
  ghurab: { char: 'crow', name: 'غراب', title: 'قاتل الظلال', diff: 'mid', hp: 190, techs: ['bolt'], h: 1.86, rim: 0x9f7aff, spot: 'grove', blink: true },
  shadow: { char: '@hero', name: 'ظلّك', title: 'نسختك المظلمة', diff: 'hard', hp: 230, techs: ['fire', 'bolt'], rim: 0xb060ff, tint: 0x4a3e58, emissive: 0x14061e, spot: 'ridge', blink: true },
  boss: { char: 'boss', name: 'ملك الرماد', title: 'سيد الأطلال', diff: 'hard', hp: 480, techs: ['fire', 'bolt'], h: 2.35, rim: 0xff8a3a, spot: 'ruins', boss: true, r: 0.55 },
};
const SEAL_ORDER = ['dheeb', 'ghurab', 'shadow'];
function wsave() { return (S.world ||= { q: 0, seals: {}, camp: false, boss: false, cp: 'village' }); }

// مواد البيئة
const toonV = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap });
const olEnv = (() => {
  const m = new THREE.MeshBasicMaterial({ color: 0x1a0d12, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * 0.045;'); };
  m.customProgramCacheKey = () => 'olEnv';
  return m;
})();
let wseed = 1337;
const wr = () => (wseed = (wseed * 16807) % 2147483647) / 2147483647;
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _V = new THREE.Vector3(), _S = new THREE.Vector3();
function vc(geo, hex) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (g.attributes.uv) g.deleteAttribute('uv');
  return g;
}
function part(geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const g = geo.clone();
  g.applyMatrix4(_M.compose(_V.set(x, y, z), _Q.setFromEuler(_E.set(rx, ry, rz)), _S.set(sx, sy, sz)));
  return vc(g, hex);
}
function tf(parts, x, z, ry, y = 0) { const m = new THREE.Matrix4().compose(_V.set(x, y, z), _Q.setFromEuler(_E.set(0, ry, 0)), _S.set(1, 1, 1)); parts.forEach(p => p.applyMatrix4(m)); return parts; }
function addMerged(parts, { outline = true, shadow = true } = {}) {
  const geo = mergeGeometries(parts);
  const m = new THREE.Mesh(geo, toonV); m.castShadow = shadow; m.receiveShadow = true; W.g.add(m);
  if (outline) { const o = new THREE.Mesh(geo, olEnv); W.g.add(o); }
  return m;
}
function inst(geo, list, { outline = true, shadow = true, mat = toonV } = {}) {
  if (!list.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, list.length);
  list.forEach((t, i) => {
    _M.compose(_V.set(t.x, t.y || 0, t.z), _Q.setFromEuler(_E.set(t.rx || 0, t.ry || 0, t.rz || 0)), _S.set(t.sx ?? t.s ?? 1, t.sy ?? t.s ?? 1, t.sz ?? t.s ?? 1));
    m.setMatrixAt(i, _M);
  });
  m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); W.g.add(m);
  if (outline) { const o = new THREE.InstancedMesh(geo, olMesh, list.length); o.instanceMatrix = m.instanceMatrix; o.computeBoundingSphere(); W.g.add(o); }
  return m;
}
const GB = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 10), cone: new THREE.ConeGeometry(1, 1, 8), ico: new THREE.IcosahedronGeometry(1, 0), dode: new THREE.DodecahedronGeometry(1, 0), sph: new THREE.SphereGeometry(1, 10, 8) };

// أرضية مرسومة: عشب، مسارات ترابية، ساحات حجرية
function paintGround() {
  const N = 2048, k = N / 200, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), P = v => (v + 100) * k;
  g.fillStyle = '#62803c'; g.fillRect(0, 0, N, N);
  // الشمال أنشف (وادي صخري)
  const gr = g.createLinearGradient(0, P(-100), 0, P(10)); gr.addColorStop(0, 'rgba(150,126,82,.85)'); gr.addColorStop(1, 'rgba(150,126,82,0)');
  g.fillStyle = gr; g.fillRect(0, 0, N, P(10));
  for (let i = 0; i < 5200; i++) {
    const x = wr() * N, y = wr() * N, r = 4 + wr() * 30, t = wr();
    g.fillStyle = t < 0.4 ? 'rgba(84,112,50,.22)' : t < 0.7 ? 'rgba(122,140,64,.2)' : t < 0.85 ? 'rgba(70,92,44,.25)' : 'rgba(150,130,84,.2)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // ضفاف النهر
  g.lineCap = g.lineJoin = 'round';
  g.strokeStyle = '#6d6646'; g.lineWidth = 9.5 * k; g.beginPath();
  for (let x = -100; x <= 100; x += 2) { const px = P(x), py = P(riverZ(x)); x === -100 ? g.moveTo(px, py) : g.lineTo(px, py); } g.stroke();
  const disc = (x, z, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(P(x), P(z), r * k, 0, 7); g.fill(); };
  disc(44, -18, 12.6, '#b39868'); disc(-46, -20, 13, '#9a6646'); disc(-44, -48, 12.5, '#4b6630'); disc(44, -48, 11.5, '#8a8274'); disc(0, -70, 15, '#7a7064');
  // المسارات
  const PATHS = [
    [[0, 31], [0, 20], [0, 12], [0, 2], [0, -12]], [[0, 31], [-12, 27], [-21, 24]],
    [[0, -12], [16, -14], [28, -17], [33, -18]], [[0, -12], [-18, -15], [-30, -19], [-35, -20]],
    [[0, -12], [-3, -28], [0, -44], [0, -56]], [[-3, -28], [-10, -35], [-13, -38]],
    [[0, -44], [-16, -46], [-31, -48]], [[0, -44], [16, -46], [33, -48]],
  ];
  for (const [w, col] of [[3.6, '#8f7652'], [2.6, '#a88d62']]) {
    g.strokeStyle = col; g.lineWidth = w * k;
    for (const pth of PATHS) { g.beginPath(); g.moveTo(P(pth[0][0]), P(pth[0][1])); for (let i = 1; i < pth.length - 1; i++) { const mx = (pth[i][0] + pth[i + 1][0]) / 2, mz = (pth[i][1] + pth[i + 1][1]) / 2; g.quadraticCurveTo(P(pth[i][0]), P(pth[i][1]), P(mx), P(mz)); } const L = pth[pth.length - 1]; g.lineTo(P(L[0]), P(L[1])); g.stroke(); }
  }
  // ساحات مبلطة
  const tiles = (x, z, r, base, line) => {
    g.save(); g.beginPath(); g.arc(P(x), P(z), r * k, 0, 7); g.clip();
    g.fillStyle = base; g.fillRect(P(x - r), P(z - r), 2 * r * k, 2 * r * k);
    g.strokeStyle = line; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(P(x), P(z), (i + 1) * r / 9 * k, 0, 7); g.stroke(); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6 + i * 4; j++) { const a = j / (6 + i * 4) * Math.PI * 2 + i, r0 = i * r / 9, r1 = (i + 1) * r / 9; g.beginPath(); g.moveTo(P(x + Math.cos(a) * r0), P(z + Math.sin(a) * r0)); g.lineTo(P(x + Math.cos(a) * r1), P(z + Math.sin(a) * r1)); g.stroke(); }
    g.restore();
  };
  tiles(0, 31, 9.5, '#a8987f', 'rgba(70,56,44,.45)'); tiles(0, -70, 12, '#857a6c', 'rgba(40,30,28,.5)'); tiles(-14, -40, 3.6, '#9b9282', 'rgba(60,50,44,.4)');
  // تراب ساحة التدريب
  g.fillStyle = '#a58a5e'; g.fillRect(P(-31.5), P(19.5), 11 * k, 9 * k);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { tex: t, canvas: c };
}
const detTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const d = g.createImageData(128, 128);
  for (let i = 0; i < d.data.length; i += 4) { const v = 150 + Math.random() * 105; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); g.filter = 'blur(1px)'; g.drawImage(c, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
})();

// Sunset valley art pass. All ornaments use their own geometry and no gameplay RNG.
function valleyArt(){
 const P=[],B=(x,y,z,w,h,d,c,a=0)=>P.push(part(GB.box,c,x,y,z,0,0,a,w,h,d)),
 C=(x,y,z,r,h,c)=>P.push(part(GB.cyl,c,x,y,z,0,0,0,r,h,r)),
 gold=0xffc46c,wood=0x53313a,teal=0x08636a,wall=0xc57750,ivory=0xffde9d;
 const tex=new THREE.TextureLoader().load('sky.png');
 tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.MirroredRepeatWrapping;
 tex.repeat.x=3;tex.offset.x=-.79;
 const panorama=new THREE.Mesh(new THREE.CylinderGeometry(205,205,169,128,1,true),new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false}));
 panorama.renderOrder=1; W.g.add(panorama);W.panorama=panorama;
 const lens=document.createElement('canvas');lens.width=lens.height=96;
 const pen=lens.getContext('2d'),grad=pen.createRadialGradient(48,48,0,48,48,48);
 for(const [v,c] of [[0,'#fff'],[.22,'#ffaa53aa'],[1,'#ff782400']])grad.addColorStop(v,c);
 pen.fillStyle=grad;pen.fillRect(0,0,96,96);
 const glow=new THREE.SpriteMaterial({opacity:.48,map:new THREE.CanvasTexture(lens),blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
 const lights=[];
 function lamp(x,y,z){
  for(const s of [-1,1])C(x,y+s*.34,z,.27,.08,wood);
  P.push(part(GB.cone,wood,x,y+.5,z,0,0,0,.33,.28,.33));C(x,y+.66,z,.055,.13,gold);
  lights.push({x,y,z,sx:.185,sy:.65,sz:.185});
  const f=new THREE.Sprite(glow);f.position.set(x,y,z+.19);f.scale.setScalar(1.22);W.g.add(f);
 }
 function standard(x,y,z,k,col){
  B(x,y,z,k,2.7*k,.06,col);
  for(const s of [-1,1]){
   B(x+s*k*.44,y,z+.039,.029,2.65*k,.02,gold);
   for(let i=0;i<4;i++)B(x+s*k*(.2-i*.027),y+k*(.24-i*.11),z+.06,k*(.46-i*.062),.067*k,.035,ivory,s*.55);
   B(x,y+1.23*k*s,z+.055,k,.055,.035,gold);
  }
  B(x,y-.18*k,z+.075,.15*k,.15*k,.045,gold,.785);
  B(x,y+1.37*k,z,1.29*k,.1,.14,wood);
 }
 // Twin watchtowers at the entrance to the river crossing
 for(const s of [-1,1]){
  let x=s*5.8,z=15;
  C(x,4,z,2.18,8,wall);WCOL.c.push({x,z,r:2.19});
  for(let [y,r,h,c] of [[.42,2.34,.84,0x874438],[1,2.25,.14,ivory],[6.7,2.27,.22,wood],[7,2.38,.32,gold],[7.58,2.42,.94,wall],[8.1,2.46,.15,ivory]])C(x,y,z,r,h,c);
  for(let i=0;i<14;i++){
   const a=i*Math.PI/7,u=Math.sin(a),v=Math.cos(a);
   P.push(part(GB.box,wall,x+2.2*u,8.56,z+2.2*v,0,a,0,.57,.8,.44));
   if(i%2)P.push(part(GB.box,wood,x+2.13*u,5.95,z+2.13*v,0,a,0,.19,.78,.12));
  }
  standard(x,4.32,z+2.21,1.38,teal);
  lamp(x,1.95,z+2.38);
  for(let t of [2,4,6,8,10]){
   const l=s*1.93,b=riverZ(0)+t-6;
   C(l,1,b,.075,2,wood);lamp(l,2.29,b);
  }
  for(let j=0;j<3;j++){
   const X=s*(6+j*4),Z=-86+Math.abs(X)*.31,H=17-j*3;
   C(X,H/2,Z,2.3,H,0x463544);C(X,H-.6,Z,2.55,.35,0xc06b46);
   P.push(part(GB.cone,0x322534,X,H+2,Z,0,0,0,2.8,4.3,2.8));
   standard(X,H-4,Z+2.34,1.53,0x802439);
  }
 }
 B(0,6.45,15,9,1.23,1.6,wall);
 for(const y of [5.83,7.08])B(0,y,15,9,.18,1.84,ivory);
 for(let i=-4;i<=4;i++)B(i,7.43,15,.57,.64,1.5,wall);
 for(const s of [-1,1])B(s*3.38,5.22,15,2.6,.49,1.48,wood,-s*.67);
 standard(0,6.48,15.95,.94,teal);
 for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;lamp(Math.cos(a)*10,2.52,31+Math.sin(a)*10)}
 inst(new THREE.CylinderGeometry(1,1,1,8),lights,{outline:false,shadow:false,mat:new THREE.MeshBasicMaterial({color:new THREE.Color(1.25,.58,.14)})});
 addMerged(P,{outline:false}).material=new THREE.MeshLambertMaterial({vertexColors:true});
 // Inlaid stone courts
 for(const [x,z,r,base,trim] of [[0,31,9,'#c89162','#166466'],[0,-70,10,'#594350','#dc653a'],[-26,24,4,'#ae7551','#653544'],[44,-48,9,'#796577','#49335c']]){
  const el=document.createElement('canvas');el.width=el.height=1024;
  const ctx=el.getContext('2d');ctx.translate(512,512);ctx.fillStyle=base;ctx.fillRect(-512,-512,1024,1024);
  for(let j=1;j<=10;j++){
   const n=j*6;
   for(let i=0;i<n;i++){
    ctx.beginPath();ctx.arc(0,0,j*51.2,i*6.2832/n,(i+1)*6.2832/n);ctx.arc(0,0,(j-1)*51.2,(i+1)*6.2832/n,i*6.2832/n,true);ctx.closePath();
    ctx.fillStyle='rgba(255,220,168,'+(.085+.075*Math.sin(i*59+j*17))+')';ctx.fill();ctx.strokeStyle='#34152144';ctx.lineWidth=1.45;ctx.stroke();
   }
  }
  for(let [R,w,c] of [[495,32,trim],[497,4,'#ffd08a'],[454,6,trim],[164,5,trim],[136,15,trim]]){
   ctx.beginPath();ctx.arc(0,0,R,0,7);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke();
  }
  for(let j=0;j<16;j++){ctx.rotate(Math.PI/8);ctx.beginPath();ctx.moveTo(0,153);ctx.lineTo(25,225);ctx.lineTo(0,j%2?365:424);ctx.lineTo(-25,225);ctx.closePath();ctx.strokeStyle=trim;ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#ffcb723b';ctx.fill()}
  const map=new THREE.CanvasTexture(el);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const m=new THREE.Mesh(new THREE.CircleGeometry(r,96),new THREE.MeshLambertMaterial({map}));m.position.set(x,.009,z);m.rotation.x=-Math.PI/2;m.receiveShadow=true;W.g.add(m);
 }
}

function buildWorld() {
  if (W.built) return; W.built = true;
  const WC = WCOL; valleyArt();
  // الأرض
  const gp = paintGround(); W.mapCanvas = gp.canvas;
  const gm = new THREE.MeshLambertMaterial({ map: gp.tex });
  gm.onBeforeCompile = sh => {
    sh.uniforms.uDet = { value: detTex };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDet;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 0.78 + 0.42 * texture2D(uDet, vMapUv * 95.0).r;');
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), gm); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; W.g.add(ground);
  const outer = new THREE.Mesh(new THREE.RingGeometry(99, 420, 64), new THREE.MeshLambertMaterial({ color: 0x7a6c48 })); outer.rotation.x = -Math.PI / 2; outer.position.y = -0.02; W.g.add(outer);
  // جبال بعيدة بطبقات (دائرة كاملة)
  const ringRidge = (R0, H, col, sd) => {
    const pos = [], idx = [], n = 140;
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, h = H * (0.45 + 0.55 * Math.abs(Math.sin(i * 0.23 + sd) * Math.cos(i * 0.09 + sd * 2))) + Math.sin(i * 1.7 + sd) * H * 0.08;
      pos.push(Math.sin(a) * R0, -2, Math.cos(a) * R0, Math.sin(a) * R0, h, Math.cos(a) * R0);
      if (i) { const k2 = i * 2; idx.push(k2 - 2, k2 - 1, k2, k2 - 1, k2 + 1, k2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    W.g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, fog: false })));
  };

  // جدار صخري يحيط بالوادي
  const cliff = [];
  for (let i = 0; i < 96; i++) { const a = i / 96 * Math.PI * 2 + wr() * 0.03, R0 = 93 + wr() * 6, s = 5 + wr() * 5; cliff.push({ x: Math.sin(a) * R0, z: Math.cos(a) * R0, y: s * 0.4, s, sy: s * (0.9 + wr() * 1.1), ry: wr() * 6, rx: wr() * 0.4 }); }
  const rockGeo = vc(GB.dode.clone(), 0x8a7462); const rockGeo2 = vc(GB.dode.clone(), 0x9a6a4e); const rockGeo3 = vc(GB.dode.clone(), 0x634656);
  inst(rockGeo, cliff, { outline: true, shadow: false });

  // النهر والجسر
  {
    const pos = [], uv = [], idx = []; let i = 0;
    for (let x = -110; x <= 110; x += 2, i++) { const z = riverZ(x); pos.push(x, 0.05, z - 3.4, x, 0.05, z + 3.4); uv.push(x / 8, 0, x / 8, 1); if (i) { const k2 = i * 2; idx.push(k2 - 2, k2, k2 - 1, k2 - 1, k2, k2 + 1); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 64); grd.addColorStop(0, riverArt.bank); grd.addColorStop(0.12, riverArt.shallows); grd.addColorStop(0.5, riverArt.channel); grd.addColorStop(0.88, riverArt.shallows); grd.addColorStop(1, riverArt.bank);
    g.fillStyle = grd; g.fillRect(0, 0, 256, 64);
    g.strokeStyle = 'rgba(220,245,255,.55)'; g.lineWidth = 2;
    for (let j = 0; j < 22; j++) { const y = 8 + Math.random() * 48, x = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + Math.random() * 30, y + (Math.random() - 0.5) * 3); g.stroke(); }
    W.waterTex = new THREE.CanvasTexture(c); W.waterTex.wrapS = THREE.RepeatWrapping; W.waterTex.colorSpace = THREE.SRGBColorSpace;
    const water = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: W.waterTex, emissive: 0x0a2a34, transparent: true, opacity: riverArt.opacity }));
    water.receiveShadow = true; W.g.add(water);
    const zc = riverZ(0), P = [];
    P.push(part(GB.box, 0x7a5232, 0, 0.06, zc, 0, 0, 0, 4.4, 0.12, 10.5));
    for (let j = -5; j <= 5; j++) P.push(part(GB.box, 0x5d3e26, 0, 0.13, zc + j * 0.95, 0, 0, 0, 4.5, 0.05, 0.12));
    for (const sx of [-2.35, 2.35]) {
      P.push(part(GB.box, 0x5a3a22, sx, 0.95, zc, 0, 0, 0, 0.12, 0.12, 10.5));
      for (let j = -5; j <= 5; j += 2) P.push(part(GB.cyl, 0x4a2e1c, sx, 0.5, zc + j, 0, 0, 0, 0.11, 1, 0.11));
      WC.s.push({ x1: sx, z1: zc - 5.2, x2: sx, z2: zc + 5.2, w: 0.14 });
    }
    addMerged(P);
  }

  // القرية: بيوت طين بسطوح مسننة وأبراج مراقبة
  {
    const P = [], plaster = [0xe29969, 0xd47854, 0xf2b77d, 0xcd835c];
    const house = (x, z, w, d, h, ci) => {
      const ry = Math.atan2(0 - x, 31 - z), col = plaster[ci % 4], col2 = 0xf5be84, L = [];
      L.push(part(GB.box, col, 0, h / 2, 0, 0, 0, 0, w, h, d));
      if (w > 5) L.push(part(GB.box, col, -w * 0.2, h + 1.1, -d * 0.15, 0, 0, 0, w * 0.45, 2.2, d * 0.55));
      const nw = Math.max(3, Math.round(w / 0.85)), nd = Math.max(3, Math.round(d / 0.85));
      for (let i = 0; i < nw; i++) { const px = -w / 2 + (i + 0.5) * w / nw; for (const sz of [-1, 1]) L.push(part(GB.box, col2, px, h + 0.22, sz * (d / 2 - 0.1), 0, 0, 0, w / nw * 0.55, 0.44, 0.2)); }
      for (let i = 0; i < nd; i++) { const pz = -d / 2 + (i + 0.5) * d / nd; for (const sx of [-1, 1]) L.push(part(GB.box, col2, sx * (w / 2 - 0.1), h + 0.22, pz, 0, 0, 0, 0.2, 0.44, d / nd * 0.55)); }
      L.push(part(GB.box, 0x4a2c1a, 0, 1.05, d / 2 + 0.02, 0, 0, 0, 1.1, 2.1, 0.1));
      L.push(part(GB.cyl, 0x4a2c1a, 0, 2.1, d / 2 + 0.02, Math.PI / 2, 0, 0, 0.55, 0.1, 0.55));
      for (const sx of [-w / 3.2, w / 3.2]) L.push(part(GB.box, 0x2a1a14, sx, h * 0.68, d / 2 + 0.02, 0, 0, 0, 0.55, 0.75, 0.08));
      for (let i = 1; i <= 3; i++) L.push(part(GB.cyl, 0x5a3a22, -w / 2 + i * w / 4, h - 0.35, d / 2 + 0.35, Math.PI / 2, 0, 0, 0.07, 0.75, 0.07));
      for (let y of [0.23,h-.18]) L.push(part(GB.box,y<1?0x955041:0xffda92,0,y,0,0,0,0,w+.12,y<1?.46:.16,d+.12));
      for(let side of [-1,1]){
       let px=side*w/3.2;
       L.push(part(GB.box,0x784332,px,h*.68-.41,d/2+.15,0,0,0,.84,.11,.39));
       for(let j=-1;j<=1;j++) L.push(part(GB.box,0xc47c47,px+j*.17,h*.68,d/2+.08,0,0,0,.035,.75,.055));
       L.push(part(GB.box,0xf7c67c,side*.65,1.1,d/2+.09,0,0,0,.16,2.2,.19));
      }
      for(let j=-4;j<=4;j++)L.push(part(GB.box,(j+ci)%2?0x106363:0xffd796,j*.29,2.72,d/2+.41,.23,0,0,.292,.075,.96));
      P.push(...tf(L, x, z, ry));
      WC.b.push({ x, z, hx: w / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), R: Math.hypot(w, d) / 2 + 0.5 });
    };
    [[-14, 21.5, 5, 4.4, 3.4], [-17, 33, 5.6, 4.6, 3.8], [-11, 44, 6, 5, 3.6], [0, 49, 5.4, 4.6, 4], [12, 45.5, 6.2, 5, 3.4], [17, 33.5, 5, 4.6, 3.8], [14.5, 21, 5.4, 4.4, 3.2], [-24, 41, 4.4, 4, 3], [24, 40, 4.6, 4.2, 3.1]]
      .forEach(([x, z, w, d, h], i) => house(x, z, w, d, h, i));
    for (const [x, z] of [[-21, 49], [21, 50]]) {
      const L = [part(new THREE.CylinderGeometry(1.8, 2.3, 8.5, 14), 0xd2b27f, 0, 4.25, 0), part(new THREE.CylinderGeometry(2.05, 2.05, 0.5, 14), 0xb8935f, 0, 8.6, 0)];
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.push(part(GB.box, 0xb8935f, Math.cos(a) * 1.85, 9.1, Math.sin(a) * 1.85, 0, -a, 0, 0.35, 0.6, 0.5)); }
      for (let i = 0; i < 3; i++) L.push(part(GB.box, 0x2a1a14, 0, 3 + i * 2, 2.0, 0, 0, 0, 0.18, 0.7, 0.12));
      P.push(...tf(L, x, z, Math.atan2(-x, 31 - z)));
      WC.c.push({ x, z, r: 2.3 });
    }
    // البئر وسط الساحة + أكشاك السوق + فوانيس
    P.push(part(new THREE.CylinderGeometry(1.25, 1.35, 0.85, 16), 0x9c8c78, 0, 0.42, 31), part(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 16), 0x2b6f86, 0, 0.82, 31));
    for (const sx of [-1, 1]) P.push(part(GB.box, 0x5a3a22, sx * 1.1, 1.4, 31, 0, 0, 0, 0.12, 2, 0.12)); P.push(part(GB.box, 0x5a3a22, 0, 2.4, 31, 0, 0, 0, 2.4, 0.14, 0.14));
    WC.c.push({ x: 0, z: 31, r: 1.4 });
    for (const [x, z, col] of [[-6.5, 37.5, 0xb8402e], [6.5, 37.5, 0x2e6fb8], [-7.5, 25, 0xd09a2a]]) {
      const L = [part(GB.box, 0x6a4a30, 0, 0.5, 0, 0, 0, 0, 2.4, 1, 1.2)];
      for (const [px, pz] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) L.push(part(GB.cyl, 0x4a2e1c, px, 1.2, pz, 0, 0, 0, 0.06, 2.4, 0.06));
      L.push(part(GB.box, col, 0, 2.45, 0, 0.18, 0, 0, 2.7, 0.06, 1.6));
      L.push(part(GB.sph, 0xe0a040, -0.6, 1.1, 0, 0, 0, 0, 0.22, 0.2, 0.22), part(GB.sph, 0x7a3a20, 0.4, 1.1, 0.1, 0, 0, 0, 0.25, 0.2, 0.25));
      P.push(...tf(L, x, z, Math.atan2(-x, 31 - z)));
      WC.b.push({ x, z, hx: 1.3, hz: 0.7, c: Math.cos(Math.atan2(-x, 31 - z)), s: Math.sin(Math.atan2(-x, 31 - z)), R: 2 });
    }
    addMerged(P);
    const lamps = [], glow = [];
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2, x = Math.cos(a) * 10, z = 31 + Math.sin(a) * 10; lamps.push({ x, z }); glow.push({ x, z, y: 2.5, s: 0.2 }); WC.c.push({ x, z, r: 0.15 }); }
    inst(vc(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 6).translate(0, 1.2, 0), 0x3a2418), lamps, { outline: false });
    inst(new THREE.SphereGeometry(1, 10, 8), glow, { outline: false, shadow: false, mat: new THREE.MeshBasicMaterial({ color: 0xffc070 }) });
  }

  // ساحة التدريب: سياج خشب ولوحة
  {
    const P = [], x0 = -31.5, x1 = -20.5, z0 = 19.5, z1 = 28.5;
    const rail = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az); for (const y of [0.45, 0.9]) P.push(part(GB.box, 0x6a4a30, (ax + bx) / 2, y, (az + bz) / 2, 0, ry, 0, 0.08, 0.1, L)); for (let t = 0; t <= L; t += 1.5) P.push(part(GB.cyl, 0x4a2e1c, ax + (bx - ax) * t / L, 0.55, az + (bz - az) * t / L, 0, 0, 0, 0.08, 1.1, 0.08)); WC.s.push({ x1: ax, z1: az, x2: bx, z2: bz, w: 0.12 }); };
    rail(x0, z0, x1, z0); rail(x0, z1, x1, z1); rail(x0, z0, x0, z1); rail(x1, z0, x1, 22); rail(x1, 26, x1, z1);
    P.push(part(GB.box, 0x4a2e1c, -19.6, 1.0, 21.6, 0, 0, 0, 0.12, 2, 0.12), part(GB.box, 0x8a6a40, -19.6, 1.8, 21.6, 0, Math.PI / 2, 0, 1.4, 0.7, 0.08));
    addMerged(P);
  }

  // معسكر قطاع الطرق: سور أوتاد، خيام، نار
  {
    const Z = ZONES.camp, stakes = [], tops = [];
    for (let i = 0; i < 84; i++) {
      const a = i / 84 * Math.PI * 2; if (Math.abs(((a - Math.PI + 7 * Math.PI) % (2 * Math.PI)) - Math.PI) < 0.24) continue;
      const x = Z.x + Math.cos(a) * 12.6, z = Z.z + Math.sin(a) * 12.6, h = 2.6 + wr() * 0.9;
      stakes.push({ x, z, y: h / 2, sx: 0.2, sy: h, sz: 0.2, rz: (wr() - 0.5) * 0.08 }); tops.push({ x, z, y: h + 0.25, sx: 0.2, sy: 0.5, sz: 0.2 });
      WC.c.push({ x, z, r: 0.3 });
    }
    inst(vc(GB.cyl.clone(), 0x6a4a2e), stakes); inst(vc(GB.cone.clone(), 0x5a3a22), tops);
    const P = [];
    for (const [a, col] of [[0.5, 0x8a2e22], [1.6, 0x6a4a2a], [-1.4, 0x8a2e22], [2.6, 0x7a5a3a], [-0.4, 0x6a4a2a]]) {
      const x = Z.x + Math.cos(a) * 8.6, z = Z.z + Math.sin(a) * 8.6;
      P.push(part(new THREE.ConeGeometry(2.1, 3.0, 6), col, x, 1.5, z, 0, a, 0), part(GB.box, 0x2a1a12, x - Math.cos(a) * 1.4, 0.7, z - Math.sin(a) * 1.4, 0, -a + Math.PI / 2, 0, 0.9, 1.3, 0.1));
      WC.c.push({ x, z, r: 1.9 });
    }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P.push(part(GB.cyl, 0x4a2e1c, Z.x + Math.cos(a) * 0.55, 0.15, Z.z + Math.sin(a) * 0.55, Math.PI / 2, -a, 0, 0.1, 1.2, 0.1)); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; P.push(part(GB.dode, 0x6a6460, Z.x + Math.cos(a) * 1.05, 0.12, Z.z + Math.sin(a) * 1.05, 0, a, 0, 0.25, 0.2, 0.25)); }
    for (const [dx, dz] of [[5, 3.5], [5.8, 2.4], [-3.5, -6], [-2.3, 6.8]]) P.push(part(GB.box, 0x8a6a40, Z.x + dx, 0.45, Z.z + dz, 0, wr(), 0, 0.9, 0.9, 0.9));
    WC.c.push({ x: Z.x, z: Z.z, r: 1.2 });
    addMerged(P);
    const fl = new THREE.Mesh(pillarGeo, flameMaterial(0xd81e00, 0xffb040)); fl.scale.set(1.3, 0.6, 1.3); fl.position.set(Z.x, 0.05, Z.z); fl.material.uniforms.uK.value = 1; W.g.add(fl); W.campFire = fl;
    // طبل الحرب (لإعادة المعركة)
    W.drum = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 14), toon(0x8a3a22)); W.drum.position.set(Z.x - 9.5, 0.45, Z.z + 2.5); withOutline(W.drum); W.g.add(W.drum);
  }

  // الوادي الأحمر: أعمدة صخرية
  {
    const Z = ZONES.canyon, L = [];
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.32) continue;
      const R0 = 13 + wr() * 2.5, x = Z.x + Math.cos(a) * R0, z = Z.z + Math.sin(a) * R0, s = 1.6 + wr() * 1.2, sy = 3 + wr() * 4;
      L.push({ x, z, y: sy * 0.55, sx: s, sy, sz: s, ry: wr() * 6 }); WC.c.push({ x, z, r: s * 0.95 });
    }
    inst(rockGeo2, L);
  }
  // غابة الخيزران
  {
    const Z = ZONES.grove, bam = [], leaf = [];
    const stalk = mergeGeometries([vc(new THREE.CylinderGeometry(0.07, 0.09, 1, 6).translate(0, 0.5, 0), 0x7fa040), ...[0.25, 0.5, 0.75].map(y => vc(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 6).translate(0, y, 0), 0x5f7a2a))]);
    const clump = (cx, cz, n) => { for (let j = 0; j < n; j++) { const x = cx + (wr() - 0.5) * 1.4, z = cz + (wr() - 0.5) * 1.4, h = 6 + wr() * 4; bam.push({ x, z, sy: h, rx: (wr() - 0.5) * 0.12, rz: (wr() - 0.5) * 0.12 }); leaf.push({ x, z, y: h * 0.92, s: 0.7 + wr() * 0.5, sy: 1.6, ry: wr() * 6 }); } };
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) continue; const R0 = 12.5 + wr() * 4; const x = Z.x + Math.cos(a) * R0, z = Z.z + Math.sin(a) * R0; clump(x, z, 4); WC.c.push({ x, z, r: 0.9 }); }
    for (let i = 0; i < 26; i++) { const a = wr() * Math.PI * 2, R0 = 17 + wr() * 9; clump(Z.x + Math.cos(a) * R0, Z.z + Math.sin(a) * R0, 3); }
    inst(stalk, bam, { outline: false }); inst(vc(new THREE.ConeGeometry(0.9, 1, 5), 0x6d9a3a), leaf, { outline: false, shadow: false });
  }
  // مرتفع الرياح: أحجار قائمة ورايات
  {
    const Z = ZONES.ridge, L = []; W.flags = [];
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + 0.26; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 0.3) continue;
      const x = Z.x + Math.cos(a) * 11.6, z = Z.z + Math.sin(a) * 11.6;
      L.push({ x, z, y: 2.4, sx: 1.2, sy: 4.8, sz: 0.8, ry: -a }); WC.c.push({ x, z, r: 0.85 });
      if (i % 2) { const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.2, 1, 4), new THREE.MeshToonMaterial({ color: 0x5a2a7a, gradientMap, side: THREE.DoubleSide })); fl.position.set(x, 4.2, z); fl.rotation.y = -a; W.g.add(fl); W.flags.push(fl); }
    }
    inst(vc(GB.box.clone(), 0x634656), L);
  }
  // أطلال الرماد: جرف دائري، أعمدة مكسورة، مذبح، بوابة الأختام
  {
    const Z = ZONES.ruins, L = [], cols = [];
    for (let i = 0; i < 44; i++) {
      const a = i / 44 * Math.PI * 2 + Math.PI / 2; // نبدأ من الجنوب (+z)
      const off = Math.abs(Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2)));
      if (off < 0.2) continue;
      const R0 = 15.6 + wr() * 1.5, x = Z.x + Math.cos(a) * R0, z = Z.z + Math.sin(a) * R0, s = 2 + wr() * 1.6;
      L.push({ x, z, y: s * 0.8, sx: s, sy: s * (1.4 + wr()), sz: s, ry: wr() * 6 }); WC.c.push({ x, z, r: s * 0.95 });
    }
    inst(rockGeo3, L);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + 0.3, x = Z.x + Math.cos(a) * 10.5, z = Z.z + Math.sin(a) * 10.5, h = 1.5 + wr() * 4.5; cols.push({ x, z, y: h / 2, sx: 0.65, sy: h, sz: 0.65 }); WC.c.push({ x, z, r: 0.7 }); }
    inst(vc(new THREE.CylinderGeometry(1, 1, 1, 12), 0x66505a), cols);
 // Brass collars and torch crowns on the existing ruin pillars
 const detail=[];
 for(const t of cols){
   for(const [h,r,c] of [[.18,.84,0x433341],[.45,.74,0xd89251],[2*t.y-.36,.72,0xcd8042],[2*t.y-.12,.83,0x42303c]]){
    detail.push(part(GB.cyl,c,t.x,h,t.z,0,0,0,r,.19,r));
   }
   for(let j=0;j<4;j++){
    let a=Math.PI*j/2;
    detail.push(part(GB.box,0x652d32,t.x+.65*Math.sin(a),t.y,t.z+.65*Math.cos(a),0,a,0,.3,t.y*1.1,.045));
    detail.push(part(GB.box,0xffba62,t.x+.69*Math.sin(a),t.y,t.z+.69*Math.cos(a),0,a,.785,.22,.22,.035));
   }
   detail.push(part(GB.cone,0xff7537,t.x,t.y*2+.46,t.z,0,0,0,.29,.95,.29));
 }
 addMerged(detail,{outline:false});
    const P = [part(GB.box, 0x5e5550, Z.x, 0.4, Z.z - 7, 0, 0, 0, 4, 0.8, 2.6), part(GB.box, 0x4a4240, Z.x, 1.4, Z.z - 8, 0, 0, 0, 3, 1.4, 0.8)];
    // البوابة
    for (const sx of [-3.9, 3.9]) P.push(part(GB.box, 0x6e665e, sx, 3, -55, 0, 0, 0, 1.4, 6, 1.4), part(GB.box, 0x5a524c, sx, 6.2, -55, 0, 0, 0, 1.8, 0.4, 1.8));
    P.push(part(GB.box, 0x5a524c, 0, 6.6, -55, 0, 0, 0, 9.6, 0.8, 1.2), part(GB.cyl, 0xb04a2a, 0, 6.6, -54.35, Math.PI / 2, 0, 0, 0.6, 0.1, 0.6));
    addMerged(P);
    for (const sx of [-3.9, 3.9]) WC.c.push({ x: sx, z: -55, r: 1.0 });
    WC.c.push({ x: Z.x, z: Z.z - 7.3, r: 2 });
    W.gateSeg = { x1: -3.3, z1: -55, x2: 3.3, z2: -55, w: 0.3 }; WC.s.push(W.gateSeg);
    const bm = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uK: { value: 1 }, uC: { value: new THREE.Color(0xb050ff) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vUv;${NOISE}
        void main(){ float n = fbm(vec2(vUv.x*6.0, vUv.y*4.0 - uT*0.8)); float a = (0.25 + n*0.6) * (1.0 - vUv.y*0.6) * uK;
          float hex = abs(sin(vUv.x*40.0 + uT)) * abs(sin(vUv.y*30.0 - uT*1.3)); a += step(0.92, hex) * 0.4 * uK;
          gl_FragColor = vec4(uC * (0.6 + n), a); }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    });
    W.gateFx = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.2), bm); W.gateFx.position.set(0, 3.1, -55); W.g.add(W.gateFx);
  }
  // تمثال الصقر الحجري العملاق (معلم يدلك على الشمال)
  {
    const s = 0xa39a8e, d = 0x857c72, P = [];
    P.push(part(new THREE.CylinderGeometry(9, 12, 14, 8), 0x7a6c5e, 0, 7, 0));
    P.push(part(GB.sph, s, 0, 22, 0, 0.25, 0, 0, 4, 6.5, 4));
    P.push(part(GB.sph, s, 0, 29.5, 1.2, 0, 0, 0, 2.6, 2.8, 2.6));
    P.push(part(GB.cone, 0xc8a050, 0, 29.2, 4.2, Math.PI / 2, 0, 0, 0.9, 2.4, 0.9));
    for (const sx of [-1, 1]) { P.push(part(GB.box, d, sx * 8, 25, -1, 0, sx * 0.3, sx * 0.5, 12, 1.2, 4.5)); P.push(part(GB.box, d, sx * 15.5, 30, -2.5, 0, sx * 0.45, sx * 0.9, 7, 0.9, 3.2)); }
    P.push(part(GB.box, d, 0, 17, -4.5, -0.6, 0, 0, 4, 1, 6));
    P.push(...[-1, 1].map(sx => part(GB.sph, 0x1a1210, sx * 1.3, 30.2, 3.1, 0, 0, 0, 0.35, 0.35, 0.35)));
    addMerged(tf(P, 0, -104, 0), { shadow: false });
  }
  // نبع الشفاء
  {
    const Z = ZONES.shrine, P = [];
    P.push(part(new THREE.CylinderGeometry(1.9, 2.1, 0.5, 18), 0x8a8274, Z.x, 0.25, Z.z - 1));
    for (const sx of [-1.8, 1.8]) P.push(part(GB.box, 0x9c9284, Z.x + sx, 1.8, Z.z - 3.4, 0, 0, 0, 0.6, 3.6, 0.6));
    P.push(part(new THREE.TorusGeometry(1.8, 0.3, 8, 20, Math.PI), 0x9c9284, Z.x, 3.6, Z.z - 3.4));
    addMerged(P);
    W.spring = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), new THREE.MeshBasicMaterial({ color: 0x7fe8ff, transparent: true, opacity: 0.85 }));
    W.spring.rotation.x = -Math.PI / 2; W.spring.position.set(Z.x, 0.52, Z.z - 1); W.g.add(W.spring);
    WC.c.push({ x: Z.x, z: Z.z - 1, r: 2.0 });
  }
  // لوحة المفترق
  addMerged([part(GB.cyl, 0x4a2e1c, 2.2, 1.2, -12, 0, 0, 0, 0.1, 2.4, 0.1), part(GB.box, 0x8a6a40, 2.2, 2.0, -12, 0, 0.6, 0, 1.6, 0.35, 0.06), part(GB.box, 0x8a6a40, 2.2, 1.55, -12, 0, -0.5, 0, 1.6, 0.35, 0.06)]);
  WCOL.c.push({ x: 2.2, z: -12, r: 0.2 });

  // أشجار، نخيل، صخور، عشب (مع تجنب الأماكن المهمة)
  const clear = (x, z, pad = 0) => {
    if (Math.hypot(x, z) > WR - 3) return false;
    if (Math.abs(z - riverZ(x)) < 5.5 + pad) return false;
    for (const Z of Object.values(ZONES)) if (Math.hypot(x - Z.x, z - Z.z) < Z.r + 3 + pad) return false;
    if (Math.abs(x) < 4 + pad && z < 12 && z > -56) return false;
    if (z > -54 && z < -40 && Math.abs(x) < 36) return false;
    if (Math.abs(z + 15) < 4 && Math.abs(x) < 34) return false;
    return true;
  };
  const tree = mergeGeometries([
    vc(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 7).translate(0, 1.1, 0), 0x6a4a2e),
    vc(new THREE.IcosahedronGeometry(1.35, 0).translate(0, 2.9, 0), 0x4f7a2e), vc(new THREE.IcosahedronGeometry(1.0, 0).translate(0.7, 3.7, 0.2), 0x5d8a34), vc(new THREE.IcosahedronGeometry(0.9, 0).translate(-0.6, 3.5, -0.4), 0x46702a),
  ]);
  const acacia = mergeGeometries([
    vc(new THREE.CylinderGeometry(0.14, 0.22, 2.6, 6).translate(0, 1.3, 0), 0x6a4a2e), vc(new THREE.CylinderGeometry(0.06, 0.1, 1.4, 5).rotateZ(0.7).translate(0.5, 2.8, 0), 0x6a4a2e),
    vc(new THREE.SphereGeometry(1.9, 9, 6).scale(1, 0.28, 1).translate(0.3, 3.3, 0), 0x6f8a36),
  ]);
  const palm = (() => {
    const P=[vc(new THREE.CylinderGeometry(.14,.25,5.6,8).translate(0,2.8,0),0x754432)];
    for(let i=0;i<14;i++){
      const a=i*2.4,r=2.25+.64*Math.sin(i*7),slope=2.9+.94*Math.cos(i*3);
      for(let j=0;j<7;j++){
        const t=(j+.5)/7,dy=slope-7.6*t;
        const leaf=new THREE.OctahedronGeometry(1).scale(.29*Math.sin(Math.PI*t)+.052,.065,Math.hypot(r,dy)*.097).rotateX(-Math.atan2(dy,r)).translate(0,5.6+t*(slope-3.8*t),t*r).rotateY(a);
        P.push(vc(leaf,[0x327450,0x779045,0x528447][i%3]));
      }
    }
    return mergeGeometries(P);
  })();
  const T1 = [], T2 = [], T3 = [], RK = [], GR = [];
  for (let i = 0; i < 900 && T1.length + T2.length < 170; i++) {
    const a = wr() * Math.PI * 2, R0 = 12 + Math.sqrt(wr()) * 76, x = Math.sin(a) * R0, z = Math.cos(a) * R0;
    if (!clear(x, z, 1)) continue;
    const s = 0.9 + wr() * 0.7;
    (z < -20 ? T2 : T1).push({ x, z, s, ry: wr() * 6 }); WCOL.c.push({ x, z, r: 0.35 * s });
  }
  for (let i = 0; i < 46; i++) { // نخيل حول القرية وعلى الضفاف
    const pick = i < 18 ? [Math.cos(i / 18 * Math.PI * 2) * (11.5 + (i % 2) * 1.5), 31 + Math.sin(i / 18 * Math.PI * 2) * (11.5 + (i % 2) * 1.5)] : (() => { const x = -84 + wr() * 168; return [x, riverZ(x) + (wr() < 0.5 ? -1 : 1) * (5 + wr() * 2.5)]; })();
    const [x, z] = pick;
    if (i >= 18 && (Math.abs(x) < 5 || Math.hypot(x, z) > WR - 4)) continue;
    if (i < 18 && Math.abs(x) < 2.6 && z < 31) continue;
    T3.push({ x, z, s: 0.85 + wr() * 0.4, ry: wr() * 6, rx: (wr() - 0.5) * 0.15, rz: (wr() - 0.5) * 0.15 }); WCOL.c.push({ x, z, r: 0.3 });
  }
  for (let i = 0; i < 400 && RK.length < 90; i++) { const x = (wr() - 0.5) * 176, z = (wr() - 0.5) * 176; if (!clear(x, z)) continue; const s = 0.4 + wr() * 1.1; RK.push({ x, z, y: s * 0.3, s, sy: s * 0.7, ry: wr() * 6 }); if (s > 0.7) WCOL.c.push({ x, z, r: s * 0.8 }); }
  for (let i = 0; i < 6000 && GR.length < 1600; i++) { const x = (wr() - 0.5) * 176, z = (wr() - 0.5) * 176; if (!clear(x, z, -2.5) || z < -30 && wr() < 0.6) continue; GR.push({ x, z, s: 0.6 + wr() * 0.8, ry: wr() * 6 }); }
  scatterTrees(W.g,T1.concat(T2).map((o,j)=>({x:o.x,z:o.z,h:o.s*5.65,ry:o.ry,type:j%2?2:j%4?3:1}))); inst(palm, T3,{outline:false}); inst(rockGeo, RK);
  const tuft = mergeGeometries([0, 2.1, 4.2].map(r => vc(new THREE.ConeGeometry(0.07, 0.5, 3).translate(0.08, 0.25, 0).rotateZ(0.25).rotateY(r), 0x7a9a40)));
  inst(tuft, GR, { outline: false, shadow: false });

  // أعمدة الأختام عند كل خصم
  for (const [key, V] of Object.entries(VIL)) {
    if (V.boss) continue;
    const Z = ZONES[V.spot], dir = key === 'shadow' ? -1 : 1, px = Z.x + dir * 7, pz = Z.z;
    const g = new THREE.Group(); g.position.set(px, 0, pz);
    const ob = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, 2.6, 6), toon(0x5a524c))); ob.position.y = 1.3; g.add(ob);
    const rune = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.75, 6), new THREE.MeshBasicMaterial({ color: 0xff4a3d, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    rune.position.y = 3.1; g.add(rune);
    const base = new THREE.Mesh(new THREE.RingGeometry(1.2, 1.5, 6), rune.material.clone()); base.rotation.x = -Math.PI / 2; base.position.y = 0.05; g.add(base);
    W.g.add(g); WCOL.c.push({ x: px, z: pz, r: 0.55 });
    W.seals[key] = { g, rune, base, x: px, z: pz };
  }

  // الحاجز السحري حول المعركة
  W.barrier = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 4.5, 64, 1, true).translate(0, 2.25, 0), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(0xff6a3a) }, uK: { value: 0 } },
    vertexShader: 'varying vec2 vUv; varying float vD; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vD = distance(wp.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * wp; }',
    fragmentShader: `uniform float uT, uK; uniform vec3 uC; varying vec2 vUv; varying float vD;
      void main(){ float y = vUv.y; float a = pow(1.0 - y, 2.2) * (0.35 + 0.25 * sin(vUv.x * 220.0 + uT * 4.0)) + smoothstep(0.96, 1.0, sin(vUv.x * 60.0 - uT * 2.0 + y * 8.0)) * (1.0 - y) * 0.5;
        gl_FragColor = vec4(uC, a * uK * 0.6 * smoothstep(2.5, 9.0, vD)); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }));
  W.barrier.visible = false; W.g.add(W.barrier);
  // علامة المهمة: عمود ضوء + معين يدور
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uK; varying vec2 vUv; void main(){ float a = (1.0 - vUv.y) * (0.5 + 0.5 * (1.0 - abs(vUv.x - 0.5) * 2.0)) * 0.55 * uK; gl_FragColor = vec4(1.0, 0.78, 0.35, a); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  W.marker = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 40, 12, 1, true).translate(0, 20, 0), beamMat); W.marker.add(beam);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xffc860 })); gem.position.y = 3.6; W.marker.add(gem);
  W.marker.userData = { beam, gem, beamMat }; W.g.add(W.marker);
  // تحذير حلقة الجحيم (دوائر حمرا على الأرض)
  W.warn = new THREE.Group(); W.warn.visible = false;
  for (const [a, b] of [[2.2, 4.4], [5.0, 7.4]]) { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 64), new THREE.MeshBasicMaterial({ color: 0xff3a1a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; W.warn.add(m); }
  W.g.add(W.warn);
  // صورة الخريطة الصغيرة
  const mc = document.createElement('canvas'); mc.width = mc.height = 320; mc.getContext('2d').drawImage(W.mapCanvas, 0, 0, 320, 320); W.mapImg = mc;
}

// ---------- نسخ الشخصيات (أعداء، أشرار، سكان) ----------
function cloneChar(id, o = {}) {
  const data = cache[id], built = data.built;
  const src = built ? built.model : data.gltf.scene;
  const saved = built ? built.meshes.map(m => [m.userData.anime, m.userData.real]) : null;
  if (built) built.meshes.forEach(m => { delete m.userData.anime; delete m.userData.real; });
  const model = SkeletonUtils.clone(src);
  if (built) built.meshes.forEach((m, i) => { m.userData.anime = saved[i][0]; m.userData.real = saved[i][1]; });
  model.rotation.set(0, -Math.PI / 2, 0); model.position.set(0, 0, 0);
  const root = new THREE.Group(); root.add(model);
  const meshes = [], outlines = [], mats = [], rm = [];
  model.traverse(c => { if (c.isSkinnedMesh) (c.material === outlineMat ? rm : meshes).push(c); });
  rm.forEach(c => c.parent.remove(c));
  for (const m of meshes) {
    m.frustumCulled = false; m.castShadow = o.shadow !== false; m.receiveShadow = false;
    const mat = makeHeroMaterial(id==='boruto'?m.material:data.srcMat,id!=='madara');if(id==='boruto'){mat.vertexColors=!!m.geometry.attributes.color;mat.side=THREE.DoubleSide;m.visible=true}if(id==='madara'){mat.roughnessMap=data.srcMat.roughnessMap;mat.metalnessMap=data.srcMat.metalnessMap;mat.metalness=.65;mat.roughness=.92}
    if(id==='madara'){
      const src=data.srcMat
      mat.side=THREE.DoubleSide;mat.normalMap=src.normalMap;mat.normalScale.set(.44,.44);mat.color.setScalar(1.13);mat.emissiveMap=data.srcMat.map;mat.emissive.setHex(0xffffff);mat.emissiveIntensity=.19
    }
    if (o.tint != null) mat.color.set(o.tint);
    if (o.emissive != null) mat.emissive.set(o.emissive);
    mat.userData.U.uRimColor.value.set(o.rim ?? 0xa8c8ff); mat.userData.U.uRim.value = o.rimK ?? 0.6;
    m.material = mat; m.userData.anime = m.userData.real = mat; mats.push(mat);
    const ol = new THREE.SkinnedMesh(m.geometry, outlineMat); ol.bind(m.skeleton, m.bindMatrix); if(id==='madara'||id==='boruto')ol.visible=false; ol.frustumCulled = false; m.parent.add(ol); outlines.push(ol);
  }
  const mixer = new THREE.AnimationMixer(model), acts = {};
  for (const [k, c] of Object.entries(data.clips)) acts[k] = mixer.clipAction(c);
  for (const k of ['box_01', 'front_kick_01','slash']) if (data.clips[k]) { const c = data.clips[k].clone(); c.name = k + '_b'; acts[c.name] = mixer.clipAction(c); }
  const bones = {}; model.traverse(c => { if (c.isBone) bones[c.name.replace(/^mixamorig:?/, '')] = c; });
  root.scale.setScalar(o.h ?? CHARS[id].h);
  return { id, H: CHARS[id], root, model, meshes, outlines, mats, mixer, acts, bones, data, cur: null, ninja: 0 };
}
function freeChar(h) { h.mixer.stopAllAction(); h.mats.forEach(m => m.dispose()); }
function setMatRim(h, hex) { for (const m of h.mats) m.userData.U.uRimColor.value.set(hex); }
const otherHero = () => Object.keys(HEROES).find(k => k !== hero.id);

// ---------- السكان والحوار ----------
const NPCDEF = [
  { id: 'elder', char: 'saqr', name: 'الشيخ صخر', x: 3.4, z: 26.8, tint: 0xc8c0b4, rim: 0xffe0a0, h: 1.72 },
  { id: 'trainer', char: '@other', x: -29.6, z: 27.4, h: null },
  { id: 'guard', char: 'raad', name: 'حارس البوابة', x: 6.2, z: -53.5, tint: 0x9aa6b0, rim: 0x9fd8ff, h: 1.84 },
  { id: 'v1', char: 'raad', name: 'تاجرة التمر', tint: 0xd8b48a, h: 1.7, path: [[-6, 34], [-3, 37.5], [4, 37.5], [7, 33]] },
  { id: 'v2', char: 'saqr', name: 'صياد السمك', tint: 0x8fb0d0, h: 1.78, path: [[5, 24], [8, 28], [5, 33], [-2, 24.5]] },
  { id: 'v3', char: 'raad', name: 'راعي الغنم', tint: 0xa8c890, h: 1.76, path: [[-9, 20], [-4, 15], [4, 16], [9, 20]] },
  { id: 'v4', char: 'saqr', name: 'حداد القرية', tint: 0xd09a9a, h: 1.8, path: [[-12, 30], [-9, 39], [-3, 42], [-10, 35]] },
];
const VLINES = {
  v1: [['سمعت؟ قطاع الطرق سرقوا نص تمر السوق!', 'إذا حررت المعسكر الشرقي ترجع لنا البضاعة.']],
  v2: [['النهر هالأيام هادي… بس من الليل نسمع رعد من الأطلال الشمالية.']],
  v3: [['غنمي ما تقرب من غابة الخيزران. يقولون فيها واحد يختفي مثل الغراب.']],
  v4: [['التمثال الكبير في الشمال؟ هذا صقر الوادي، حارسنا من زمان.', 'إذا ضعت، امشِ صوبه وتلقى الأطلال.']],
};
async function spawnNPCs() {
  if (W.npcs.length) return;
  for (const d of NPCDEF) {
    const cid = d.char === '@other' ? otherHero() : d.char;
    await getHero(cid);
    const h = cloneChar(cid, { tint: d.tint, rim: d.rim, h: d.h ?? (S.heights[cid] || HEROES[cid].h) });
    const n = { ...d, cid, h, pos: new THREE.Vector3(d.path ? d.path[0][0] : d.x, 0, d.path ? d.path[0][1] : d.z), heading: 0, wp: 1, wait: 0, loco: '', x: 0, z: 0 };
    if (d.id === 'trainer') n.name = S.names[cid] || HEROES[cid].name;
    n.heading = Math.atan2(0 - n.pos.x, 31 - n.pos.z);
    W.g.add(h.root); playOn(h, n, 'idle', { loco: 'idle', fade: 0 }); h.acts.idle.time = Math.random() * 2;
    W.npcs.push(n);
  }
}
function updNPCs(dt) {
  for (const n of W.npcs) {
    const dp = Math.hypot(n.pos.x - G.pos.x, n.pos.z - G.pos.z);
    if (dp > 55) { n.h.root.visible = false; continue; }
    n.h.root.visible = true;
    const talking = W.dlg && W.dlg.npc === n;
    let sp = 0;
    if (n.path && !talking && dp > 2.2) {
      if (n.wait > 0) n.wait -= dt;
      else {
        const [tx, tz] = n.path[n.wp], dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.3) { n.wp = (n.wp + 1) % n.path.length; n.wait = 1 + Math.random() * 2.5; }
        else { sp = 1.25; n.pos.x += dx / d * sp * dt; n.pos.z += dz / d * sp * dt; n.heading = turnTo(n.heading, Math.atan2(dx, dz), dt * 5); }
      }
    }
    if (sp === 0 && (dp < 4.5 || talking)) n.heading = turnTo(n.heading, Math.atan2(G.pos.x - n.pos.x, G.pos.z - n.pos.z), dt * 5);
    solid(n.pos, 0.3); n.x = n.pos.x; n.z = n.pos.z;
    if (sp > 0) { if (n.loco !== 'walk') playOn(n.h, n, 'walk', { loco: 'walk', fade: 0.3 }); n.h.acts.walk.timeScale = sp / (0.648 * n.h.root.scale.x); }
    else if (n.loco !== 'idle') playOn(n.h, n, 'idle', { loco: 'idle', fade: 0.3 });
    n.h.root.position.set(n.pos.x, 0, n.pos.z); n.h.root.rotation.y = n.heading;
    n.h.mixer.update(dt);
  }
}
function elderLines() {
  const w = wsave(), nm = S.names[hero.id] || hero.H.name;
  if (w.q === 0) return [`هلا والله يا ${nm}! وصلت في وقتك.`, 'ملك الرماد بدأ يصحى في الأطلال الشمالية، وأتباعه قاعدين يخربون الوادي.', 'قبل كل شي أبغى أشوف قوتك: روح ساحة التدريب غرب القرية.', 'اضرب ٣ دمى بحركة وحدة. جرّب دوامة الحجر: ' + seq('PPF') + '.'];
  if (w.q === 1) return ['ساحة التدريب غرب القرية. ٣ دمى بضربة وحدة!', 'دوامة الحجر ' + seq('PPF') + ' تضرب كل اللي حولك.'];
  if (w.q === 2) return ['قطاع الطرق محتلين المعسكر شرق النهر. عددهم كبير…', 'لا توقف بمكانك! تحرك، وارفعهم بـ ' + seq('PK') + ' وكمّل عليهم في الهوا.'];
  if (w.q === 3) return ['ما شاء الله! المعسكر رجع لنا.', 'اسمع زين: بوابة الأطلال مقفولة بثلاث أختام.', 'كل ختم عند واحد من أتباع ملك الرماد: ذيب في الوادي الأحمر، غراب في غابة الخيزران…', '…والثالث أخطرهم: ظلّك. نسخة مظلمة منك تنتظرك في مرتفع الرياح.', 'ابدأ بالأسهل. وإذا تعبت، نبع الشفاء جنب البوابة.'];
  if (w.q === 4) { const left = SEAL_ORDER.filter(k => !w.seals[k]).map(k => VIL[k].name + ' (' + DIFF[VIL[k].diff].name + ')'); return ['باقي عليك: ' + left.join('، ') + '.', 'صحتك رجعت كاملة. الله معك.']; }
  if (w.q === 5) return ['الأختام الثلاثة معك! البوابة انفتحت.', 'ملك الرماد أقوى من أي أحد واجهته. عنده ثلاث مراحل، وكل ما ضعف صار أخطر.', 'مر على نبع الشفاء قبل لا تدخل.'];
  return [`الوادي رجع آمن بفضلك يا ${nm}.`, 'تقدر تعيد أي نزال عند أعمدة الأختام، أو تضرب طبل المعسكر لموجة جديدة.'];
}
function trainerLines() {
  if(stormHero())return [seq('PPPPPPP')+' لسلسلة السيف الكاملة، تبدأ بضربتين ثم ضربة من فوق.',seq('K')+' وحدها تصعق اللي قدامك. جرّب '+seq('PPK')+' لرفع الخصم أو '+seq('PPF')+' للدوران.',(PAD.on?'L1 + R1':'5')+' لدوّامة الكوكب قرب خصم. تتجدد كل ٢٠ ثانية.'];
  return ['الكومبوات تختلف حسب الترتيب، مو بس الزر:', seq('PPPP') + ' سقوط النيزك: آخر ضربة تنزل على كل اللي حولك.', seq('PK') + ' الركلة الصاعدة: ترفع العدو، وبعدها ' + seq('PP') + ' في الهوا.', seq('PPF') + ' دوامة الحجر: تلف وتضرب ٣ وأكثر.', (PAD.on ? 'R2' : 'Shift') + ' + ' + seq('P') + ' اندفاع البرق • ' + (PAD.on ? '✕' : 'Space') + ' ثم ' + seq('P') + ' هبوط الصقر.', 'قائمة الكومبوات كاملة: ' + (PAD.on ? 'Options' : 'زر C') + '.'];
}
function guardLines() {
  const w = wsave();
  if (w.q < 5) return ['البوابة مقفولة بثلاث أختام. ما أحد يدخل.', 'خذ الأختام من أتباع ملك الرماد وارجع.'];
  if (!w.boss) return ['الأختام انكسرت… البوابة مفتوحة.', 'ملك الرماد ينتظرك عند المذبح. انتبه من حلقة الجحيم!'];
  return ['من يوم ما هزمت الملك والرياح هادية. تبي تواجهه مرة ثانية؟ المذبح في الأطلال.'];
}
const PS = { P: '□', K: '△', F: '○', X: '✕' }, KB = { P: 'J', K: 'K', F: 'L', X: 'Space' };
function seq(s) { return s.split('').map(c => (PAD.on ? PS[c] : KB[c])).join(' '); }
function openDlg(name, lines, npc, onEnd) {
  W.dlg = { name, lines, i: 0, npc, onEnd };
  $('dlgN').textContent = name; $('dlgT').textContent = lines[0]; $('dlg').hidden = false;
  $('dlgH').textContent = PAD.on ? '✕ للمتابعة' : matchMedia('(pointer:coarse)').matches ? 'اضغط للمتابعة' : 'E أو Space للمتابعة';
  sfx('tick');
}
function nextDlg() {
  const D = W.dlg; if (!D) return;
  D.i++; sfx('tick', 0.6);
  if (D.i >= D.lines.length) { $('dlg').hidden = true; W.dlg = null; D.onEnd && D.onEnd(); return; }
  $('dlgT').textContent = D.lines[D.i];
}
$('dlg').addEventListener('pointerdown', e => { e.preventDefault(); nextDlg(); });

// ---------- المهام ----------
const QT = [
  ['البداية', 'كلّم الشيخ صخر في ساحة القرية'],
  ['تدريب', 'اضرب ٣ دمى بحركة وحدة في ساحة التدريب'],
  ['المعسكر', 'حرّر معسكر قطاع الطرق شرق النهر'],
  ['رجعة', 'ارجع للشيخ صخر في القرية'],
  ['الأختام', 'اهزم أتباع ملك الرماد وخذ أختامهم'],
  ['الأطلال', 'ادخل أطلال الرماد وواجه الملك'],
  ['حر', 'الوادي آمن. أعد أي نزال أو تجول'],
];
function questTarget() {
  const w = wsave();
  if (w.q === 0 || w.q === 3) { const e = W.npcs.find(n => n.id === 'elder'); return e ? { x: e.pos.x, z: e.pos.z } : { x: 3.4, z: 26.8 }; }
  if (w.q === 1) return { x: ZONES.yard.x, z: ZONES.yard.z };
  if (w.q === 2) return { x: ZONES.camp.x, z: ZONES.camp.z };
  if (w.q === 4) { const k = SEAL_ORDER.find(k => !w.seals[k]); const s = W.seals[k]; return s ? { x: s.x, z: s.z, k } : null; }
  if (w.q === 5) return { x: ZONES.ruins.x, z: ZONES.ruins.z - 4 };
  return null;
}
function updQuest() {
  const w = wsave(), q = Math.min(w.q, QT.length - 1);
  $('wqT').textContent = 'المهمة: ' + QT[q][0];
  let d = QT[q][1];
  if (w.q === 4) d += ' (' + AR(SEAL_ORDER.filter(k => w.seals[k]).length) + '/٣) — التالي: ' + (VIL[SEAL_ORDER.find(k => !w.seals[k])]?.name || '');
  $('wqD').textContent = d;
  W.gateOpen = w.q >= 5; if (W.gateSeg) W.gateSeg.off = W.gateOpen;
  if (W.gateFx) W.gateFx.visible = !W.gateOpen;
  for (const [k, s] of Object.entries(W.seals)) { const c = w.seals[k] ? 0xffc860 : 0xff4a3d; s.rune.material.color.set(c); s.base.material.color.set(c); }
}
function questEvent(type, n) {
  const w = wsave();
  if (type === 'multi' && w.q === 1) {
    w.q = 2; persist(); updQuest();
    banner('أحسنت! ضربة جماعية', 'المهمة الجاية: حرّر معسكر قطاع الطرق');
    const t = W.npcs.find(x => x.id === 'trainer'); if (t) hitText(new THREE.Vector3(t.pos.x, 2.4, t.pos.z), 'ما شاء الله!', 'big');
  }
}
function banner(t, s, cls = '') {
  $('banT').textContent = t; $('banS').textContent = s || '';
  const b = $('banner'); b.className = cls; b.hidden = false; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  clearTimeout(W.banT); W.banT = setTimeout(() => (b.hidden = true), 3600);
}
function locBanner(name) { const l = $('loc'); l.textContent = name; l.classList.remove('on'); void l.offsetWidth; l.classList.add('on'); }

// ---------- الأعداء الكثيرين (قطاع الطرق) ----------
const foes = [];
const foePool = [];
const FT = {
  grunt: { name: 'قاطع طريق', hp: 60, sp: 4.8, dmg: 7, tint: 0xfff4ea, rim: 0xff6a4a, s: 1.72, atks: ['punch', 'kick', 'combo'], dodge: 0.2 },
  thrower: { name: 'رامي', hp: 48, sp: 4.4, dmg: 10, tint: 0xa8b8ff, rim: 0x8fd0ff, s: 1.66, ranged: true, atks: ['punch'], dodge: 0.35 },
  brute: { name: 'عملاق', hp: 140, sp: 3.4, dmg: 13, tint: 0xd8907a, rim: 0xffa040, s: 2.2, atks: ['chop', 'kick'], poise: true, dodge: 0 },
};
const FMUL = { punch: 1, combo: 0.75, kick: 1.3, chop: 1.7 };
function makeBar() {
  const g = new THREE.Group();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.1), new THREE.MeshBasicMaterial({ color: 0x1a0f14, transparent: true, opacity: 0.8, depthWrite: false }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.06), new THREE.MeshBasicMaterial({ color: 0xff5a3c, depthWrite: false }));
  fill.position.z = 0.001; g.add(bg, fill); g.visible = false; W.g.add(g); return { g, fill };
}
function spawnFoe(type, x, z, drop = true) {
  const T0 = FT[type];
  const h = foePool.pop() || cloneChar('bandit');
  for (const m of h.mats) { m.color.set(T0.tint); m.emissive.setRGB(0, 0, 0); m.userData.U.uRimColor.value.set(T0.rim); }
  h.root.scale.setScalar(T0.s); h.root.visible = true; W.g.add(h.root);
  h.bar ||= makeBar();
  Object.values(h.acts).forEach(a => a.stop()); h.cur = null; h.ninja = 0;
  const f = { isFoe: true, active: true, dead: 0, type, T: T0, h, hp: T0.hp, max: T0.hp, pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), x, z, r: 0.34 * T0.s / 1.8,
    heading: Math.atan2(G.pos.x - x, G.pos.z - z), y: drop ? 6 : 0, vy: 0, air: drop, spawn: drop, atk: null, cool: 0.6 + Math.random() * 1.2, stun: 0, down: 0, inv: 0,
    token: false, tokT: 0, side: Math.random() < 0.5 ? -1 : 1, sideT: 1 + Math.random() * 2, ring: 4 + Math.random() * 1.8, dodge: 0, dv: new THREE.Vector3(), flash: 0, loco: '', rising: false, juggle: 0, leap: null };
  if (drop) { playOn(h, f, 'jump', { once: true, from: 0.75, ts: 0, fade: 0 }); burst(new THREE.Vector3(x, 5, z), 20, 0x3a2a30, 2, 0.6, 0); }
  else playOn(h, f, 'idle', { loco: 'idle', fade: 0 });
  foes.push(f); return f;
}
function removeFoe(f) {
  f.active = false; W.g.remove(f.h.root); f.h.bar.g.visible = false; f.h.mixer.stopAllAction();
  foePool.push(f.h); const i = foes.indexOf(f); if (i >= 0) foes.splice(i, 1);
}
function clearFoes() { foes.slice().forEach(removeFoe); }
function foePlay(f, name, o) { return playOn(f.h, f, name, o); }
function hitFoe(f, dir, dmg, kb, at, kind) {
  if (f.dead || f.inv > 0 || !f.active) return;
  const heavy = HEAVY.has(kind), tick = kind === 'sand';
  f.hp -= dmg; f.flash = 1; f.atk = null; setMatRim(f.h, f.T.rim);
  G.combo++; G.comboT = 2.4; G.maxCombo = Math.max(G.maxCombo, G.combo); G.score += dmg;
  G.en = Math.min(100, G.en + (tick ? 0.5 : 2.5)); updHud(true);
  burst(at, heavy ? 34 : tick ? 6 : 18, heavy ? S.aura : 0xfff1c2, heavy ? 5 : 3.4, 0.45);
  if (!tick) ringFx(at, heavy ? S.aura : 0xffffff, heavy ? 1.3 : 0.85);
  floatText(at.clone().setY(at.y + 0.3), AR(dmg), heavy ? 'big' : '');
  // نفس الضربة على كذا عدو: ما نكدس الاهتزاز والتوقف
  G.stop = Math.max(G.stop, heavy ? 0.09 : tick ? 0.015 : 0.055);
  G.shake = Math.max(G.shake, heavy ? 0.42 : tick ? 0.06 : 0.22);
  sfx(heavy ? 'heavy' : 'hit', tick ? 0.4 : 1); rumble(heavy ? 0.6 : 0.2, 0.4, heavy ? 120 : 60);
  if (f.air) f.juggle++;
  if (f.air && f.juggle >= 2) hitText(at.clone().setY(at.y + 0.8), 'جغلة ×' + AR(f.juggle), 'blk');
  if (f.hp <= 0) { killFoe(f, dir, heavy || kind === 'launch'); return; }
  if (kind === 'launch' && !f.T.poise) {
    f.air = true; f.vy = 8.2; f.y = Math.max(f.y, 0.05); f.vel.copy(dir).multiplyScalar(0.7); f.juggle = 0; f.down = 0; f.stun = 0;
    foePlay(f, 'fall', { once: true, from: 0.45, ts: 0.35, fade: 0.06 });
    hitText(at.clone().setY(at.y + 0.8), 'طار!', 'big');
  } else if (f.air) { f.vy = Math.max(f.vy, 3.4); f.vel.copy(dir).multiplyScalar(0.8); }
  else if (heavy && !(f.T.poise && Math.random() < 0.6)) foeDown(f, dir, kb);
  else if (!tick) { f.stun = f.T.poise ? 0.22 : 0.5; f.pos.addScaledVector(dir, kb * 0.22); foePlay(f, at.y > 1.35 ? 'hit_to_head' : 'hit_to_stomach', { once: true, ts: 1.4, fade: 0.05 }); }
  else f.pos.addScaledVector(dir, 0.04);
}
function foeDown(f, dir, kb) {
  f.atk = null; f.stun = 0; f.down = 1.9; f.rising = false; f.vel.copy(dir).multiplyScalar(2 + kb * 1.2);
  foePlay(f, 'fall', { once: true, from: 1.0, ts: 1.5, fade: 0.06 });
}
function killFoe(f, dir, big) {if(!f.dead)earn(18);
  f.dead = 2.4; f.atk = null; f.token = false; f.vel.copy(dir).multiplyScalar(big ? 6 : 3.5);
  if (!f.air) foePlay(f, 'fall', { once: true, from: 0.9, ts: 1.3, fade: 0.06 });
  else f.vy = Math.max(f.vy, 4);
  G.score += 30; G.en = Math.min(100, G.en + 6); G.hp = Math.min(G.max, G.hp + 3); updBars();
  burst(new THREE.Vector3(f.pos.x, 1, f.pos.z), 40, 0xff8a4a, 4.5, 0.7);
  G.stop = Math.max(G.stop, 0.1); G.shake = Math.max(G.shake, 0.4); sfx('break', 0.8);
  if (W.camp.on) W.camp.kills = (W.camp.kills || 0) + 1;
}
function foesNotice(kind) {
  const fwd = new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading));
  for (const f of foes) {
    if (f.dead || f.atk || f.stun > 0 || f.down > 0 || f.air || f.dodge > 0 || !f.T.dodge) continue;
    const dx = f.pos.x - G.pos.x, dz = f.pos.z - G.pos.z, d = Math.hypot(dx, dz);
    if (d > 3.4 || (dx * fwd.x + dz * fwd.z) / (d || 1) < 0.3) continue;
    if (Math.random() < f.T.dodge * (diffKey === 'hard' ? 1.4 : diffKey === 'easy' ? 0.6 : 1)) {
      const s = Math.random() < 0.5 ? -1 : 1;
      f.dodge = 0.3; f.inv = 0.3; f.dv.set(-dz / d * s, 0, dx / d * s).multiplyScalar(9).addScaledVector(new THREE.Vector3(dx / d, 0, dz / d), 3);
      burst(new THREE.Vector3(f.pos.x, 1, f.pos.z), 14, 0xd8c8b0, 2.2, 0.4, 0); sfx('whoosh', 0.5);
      foePlay(f, 'run', { loco: 'run', fade: 0.05 }); f.h.ninja = 1;
    }
  }
}
function foeAttack(f) {
  const kind = f.T.ranged ? 'blast' : f.T.atks[Math.floor(Math.random() * f.T.atks.length)], A = RATK[kind];
  f.atk = { A, kind, a: foePlay(f, A.clip, { once: true, from: A.from, ts: A.ts * (f.T.poise ? 0.9 : 1.05), fade: 0.1 }), hi: 0, done: false };
  setMatRim(f.h, 0xffd040); f.tele = 0.45; sfx('whoosh', 0.4);
}
function updFoe(f, dt, idx) {if(voidState.time&&!f.dead&&voidState.actors.includes(f))return;
  const h = f.h, s = h.root.scale.x;
  let dx = G.pos.x - f.pos.x, dz = G.pos.z - f.pos.z;
  const dist = Math.hypot(dx, dz) || 0.001, toP = Math.atan2(dx, dz);
  f.cool -= dt; f.inv = Math.max(0, f.inv - dt); f.flash = Math.max(0, f.flash - dt * 5);
  if (f.tele > 0) { f.tele -= dt; if (f.tele <= 0) setMatRim(f.h, f.T.rim); }
  for (const m of h.mats) m.emissive.setScalar(f.flash * 0.7);
  let want = _wv.set(0, 0, 0), sp = 0, run = false, face = null;
  if (f.leap) {
    const L = f.leap; L.t += dt; const k = Math.min(1, L.t / L.dur);
    f.pos.lerpVectors(L.a, L.b, k); f.y = Math.sin(k * Math.PI) * L.h; face = toP;
    if (k >= 1) { f.leap = null; f.y = 0; f.loco = ''; burst(new THREE.Vector3(f.pos.x, 0.1, f.pos.z), 8, 0xc9a98a, 1.4, 0.4, 2); }
  } else if (f.air) {
    f.vy -= (f.dead ? 18 : f.spawn ? 22 : 13) * dt; f.y += f.vy * dt;
    f.pos.addScaledVector(f.vel, dt);
    if (f.y <= 0) {
      f.y = 0; f.air = false; f.vel.multiplyScalar(0.3);
      if (f.spawn) { f.spawn = false; f.loco = ''; burst(new THREE.Vector3(f.pos.x, 0.1, f.pos.z), 22, 0xc9a98a, 2.4, 0.5, 3); ringFx(new THREE.Vector3(f.pos.x, 0.08, f.pos.z), 0xffffff, 0.8); }
      else if (!f.dead) { f.down = 1.3; f.rising = false; foePlay(f, 'fall', { once: true, from: 1.9, ts: 1, fade: 0.08 }); burst(new THREE.Vector3(f.pos.x, 0.1, f.pos.z), 20, 0xc9a98a, 2.4, 0.5, 3); sfx('land'); }
      else { foePlay(f, 'fall', { once: true, from: 1.9, ts: 1, fade: 0.08 }); }
    }
  } else if (f.dead) {
    f.dead -= dt; f.vel.multiplyScalar(Math.max(0, 1 - dt * 3)); f.pos.addScaledVector(f.vel, dt);
    if (f.dead < 0.5) h.root.scale.setScalar(f.T.s * Math.max(0.01, f.dead / 0.5));
    if (f.dead <= 0) { burst(new THREE.Vector3(f.pos.x, 0.6, f.pos.z), 26, 0x6a5a6a, 2, 0.6, -1); removeFoe(f); return; }
  } else if (f.down > 0) {
    f.down -= dt; f.vel.multiplyScalar(Math.max(0, 1 - dt * 3)); f.pos.addScaledVector(f.vel, dt);
    if (f.down < 0.8 && !f.rising) { f.rising = true; const a = foePlay(f, 'fall', { once: true, from: 2.2, ts: -1.8, fade: 0.1 }); a.clampWhenFinished = true; }
    if (f.down <= 0) { f.rising = false; f.loco = ''; f.inv = 0.4; f.cool = Math.max(f.cool, 0.3); }
  } else if (f.stun > 0) {
    f.stun -= dt; if (f.stun <= 0) f.loco = '';
  } else if (f.dodge > 0) {
    f.dodge -= dt; f.pos.addScaledVector(f.dv, dt); f.dv.multiplyScalar(Math.max(0, 1 - dt * 4)); face = toP;
    if (Math.random() < 0.7) burst(new THREE.Vector3(f.pos.x, 1, f.pos.z), 2, 0xd8c8b0, 0.5, 0.3, 0);
    if (f.dodge <= 0) { f.loco = ''; f.h.ninja = 0; }
  } else if (f.atk) {
    const k = f.atk, A = k.A, t = k.a.time;
    f.heading = turnTo(f.heading, toP, dt * (t < (A.hits?.[0] ?? A.orb) - 0.3 ? 7 : 1.2));
    if (A.ideal != null && dist > A.ideal * s + 0.8 && t < (A.hits[0] - 0.1)) { want.set(Math.sin(f.heading), 0, Math.cos(f.heading)); sp = 2.6; }
    if (A.hits && k.hi < A.hits.length && t >= A.hits[k.hi]) {
      k.hi++;
      const fwd = _wv2.set(Math.sin(f.heading), 0, Math.cos(f.heading));
      const ang = Math.acos(Math.max(-1, Math.min(1, (dx * fwd.x + dz * fwd.z) / dist)));
      if (!G.ko && dist < A.ideal * s + 0.36 + 0.6 && ang < 1.05 && G.y < 0.6) {
        const dir = new THREE.Vector3(dx, 0, dz).normalize();
        playerHit(dir, Math.round(f.T.dmg * (FMUL[k.kind] || 1)), k.kind === 'chop' || f.T.poise, new THREE.Vector3(G.pos.x - dir.x * 0.3, k.kind === 'kick' ? 1.45 : 1.25, G.pos.z - dir.z * 0.3), f);
      } else sfx('whoosh', 0.4);
    }
    if (A.orb != null && !k.done && t >= A.orb) {
      k.done = true;
      const hand = h.bones.RightHand.getWorldPosition(new THREE.Vector3());
      spawnOrbAt(hand, new THREE.Vector3(dx, 0, dz).normalize(), 0xff9a3c, 'f', 10.5, f.T.dmg);
    }
    if (t >= A.to - 0.05 || !k.a.isRunning()) { f.atk = null; f.loco = ''; f.token = false; f.cool = 1.0 + Math.random() * 1.6; }
  } else if (G.ko || G.lock) {
    face = toP;
  } else {
    // ذكاء الجماعة: اثنين بس يهاجمون، والباقي يلفون حولك ويقفزون
    const reach = 0.62 * s + 0.6;
    if (f.T.ranged) {
      const ideal = 7.5;
      if (dist < ideal - 1.5) { want.set(-dx / dist, 0, -dz / dist); sp = 3.6; }
      else if (dist > ideal + 2) { want.set(dx / dist, 0, dz / dist); sp = 4.4; run = true; }
      else { want.set(-dz / dist * f.side, 0, dx / dist * f.side); sp = 2.2; }
      face = toP;
      if (f.cool <= 0 && dist < 13) foeAttack(f);
    } else if (f.token) {
      f.tokT += dt;
      if (dist > reach + 0.15) { want.set(dx / dist, 0, dz / dist); sp = dist > 4 ? f.T.sp * 1.55 : f.T.sp * 0.6; run = dist > 4; face = toP; }
      else { face = toP; foeAttack(f); }
      if (f.tokT > 4.5) { f.token = false; f.cool = 0.8; }
    } else {
      f.sideT -= dt; if (f.sideT <= 0) { f.side *= -1; f.sideT = 1.2 + Math.random() * 2.4; f.ring = 3.8 + Math.random() * 2.2; }
      const rad = (dist - f.ring) * 1.2;
      want.set(-dz / dist * f.side + dx / dist * rad * 0.5, 0, dx / dist * f.side + dz / dist * rad * 0.5);
      const L = want.length(); if (L > 1) want.divideScalar(L);
      sp = 2.4 + Math.min(2, Math.abs(rad)); face = toP;
      // قفزة نينجا للجهة الثانية
      if (Math.random() < dt * 0.16 && dist < 8) {
        const a = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 2.4 + Math.PI, R0 = f.ring;
        const b = new THREE.Vector3(G.pos.x + Math.sin(a) * R0, 0, G.pos.z + Math.cos(a) * R0); clampB(b);
        f.leap = { a: f.pos.clone(), b, t: 0, dur: 0.75, h: 2.4 }; f.loco = ''; foePlay(f, 'jump', { once: true, from: 0.55, ts: 0.9, fade: 0.06 }); sfx('jump', 0.4);
      }
    }
  }
  if (!f.leap && !f.air && !f.dead && f.down <= 0 && f.dodge <= 0) f.vel.lerp(want.multiplyScalar(sp), Math.min(1, dt * 8));
  if (!f.leap && !f.dead && f.down <= 0 && !f.air && f.dodge <= 0) f.pos.addScaledVector(f.vel, dt);
  if (face != null) f.heading = turnTo(f.heading, (sp > 3 && !f.T.ranged && !f.token) || run ? Math.atan2(f.vel.x, f.vel.z) : face, dt * 10);
  // تباعد بين الأعداء وبين اللاعب
  for (let j = idx + 1; j < foes.length; j++) {
    const o = foes[j]; if (o.dead) continue;
    const ex = o.pos.x - f.pos.x, ez = o.pos.z - f.pos.z, ed = Math.hypot(ex, ez), mn = f.r + o.r + 0.35;
    if (ed < mn && ed > 1e-4) { const p = (mn - ed) / 2; f.pos.x -= ex / ed * p; f.pos.z -= ez / ed * p; o.pos.x += ex / ed * p; o.pos.z += ez / ed * p; }
  }
  if (!f.dead && !G.ko && !(G.atk && G.atk.A.dashLen) && f.y < 0.8) {
    const ex = f.pos.x - G.pos.x, ez = f.pos.z - G.pos.z, ed = Math.hypot(ex, ez), mn = f.r + 0.42;
    if (ed < mn && ed > 1e-4) { const p = mn - ed; f.pos.x += ex / ed * p * 0.75; f.pos.z += ez / ed * p * 0.75; G.pos.x -= ex / ed * p * 0.25; G.pos.z -= ez / ed * p * 0.25; }
  }
  solid(f.pos, f.r); clampB(f.pos);
  f.x = f.pos.x; f.z = f.pos.z;
  // الحركة
  const spd = Math.hypot(f.vel.x, f.vel.z);
  if (!f.atk && f.stun <= 0 && f.down <= 0 && !f.air && !f.dead && !f.leap && f.dodge <= 0) {
    if (spd < 0.35) { if (f.loco !== 'idle') foePlay(f, 'idle', { loco: 'idle', fade: 0.25 }); }
    else if (spd < 3.2) { if (f.loco !== 'walk') foePlay(f, 'walk', { loco: 'walk', fade: 0.2 }); h.acts.walk.timeScale = Math.max(0.6, spd / (0.648 * s)); }
    else { if (f.loco !== 'run') foePlay(f, 'run', { loco: 'run', fade: 0.15 }); h.acts.run.timeScale = Math.max(0.8, spd / (2.37 * s)) * 0.85; }
  }
  h.root.position.set(f.pos.x, f.y, f.pos.z); h.root.rotation.y = f.heading;
  h.mixer.update(dt);
  h.ninja += ((spd > 5 && !f.atk ? 1 : 0) - h.ninja) * Math.min(1, dt * 7);
  if (h.ninja > 0.01) ninjaOverlay(h, h.ninja, T + idx);
  // شريط الصحة
  const b = h.bar; b.g.visible = !f.dead && f.hp < f.max;
  if (b.g.visible) { b.g.position.set(f.pos.x, f.y + s * 1.18 + 0.15, f.pos.z); b.g.quaternion.copy(camera.quaternion); const k = Math.max(0.001, f.hp / f.max); b.fill.scale.x = k; b.fill.position.x = -0.38 * (1 - k); }
}
const _wv = new THREE.Vector3(), _wv2 = new THREE.Vector3();
function updFoes(dt) {
  // توزيع "أدوار الهجوم": أقصى عدد مهاجمين بنفس اللحظة
  const maxTok = G.hp < 35 ? 1 : diffKey === 'hard' ? 3 : 2;
  let held = 0; for (const f of foes) if (f.token && !f.dead) held++;
  if (held < maxTok) {
    let best = null, bd = 1e9;
    for (const f of foes) { if (f.token || f.dead || f.T.ranged || f.cool > 0 || f.down > 0 || f.air || f.stun > 0) continue; const d = Math.hypot(f.pos.x - G.pos.x, f.pos.z - G.pos.z); if (d < bd) { bd = d; best = f; } }
    if (best) { best.token = true; best.tokT = 0; }
  }
  for (let i = foes.length - 1; i >= 0; i--) { const f = foes[i]; if (f) updFoe(f, dt, i); }
}

// ---------- معركة المعسكر (موجات) ----------
const WAVES = [['grunt', 'grunt', 'grunt', 'thrower', 'grunt'], ['grunt', 'thrower', 'brute', 'grunt', 'grunt']];
function startCamp() {
  const Z = ZONES.camp;
  W.fight = { type: 'camp' }; W.camp = { on: true, wave: 0, next: 0.6, kills: 0 };
  G.bound = Z.fr; G.bc.set(Z.x, 0, Z.z); barrier(true, 0xff8a3a);
  banner('معسكر قطاع الطرق', 'الموجة ١ من ٢ — لا توقف بمكانك!', 'red');
}
function spawnWave(i) {
  const Z = ZONES.camp, list = WAVES[i];
  list.forEach((t, j) => {
    let x, z, tries = 0;
    do { const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 5; x = Z.x + Math.cos(a) * r; z = Z.z + Math.sin(a) * r; tries++; } while (tries < 12 && Math.hypot(x - G.pos.x, z - G.pos.z) < 4);
    setTimeout(() => { if (W.camp.on && G.world) spawnFoe(t, x, z, true); }, j * 260);
  });
}
function updCamp(dt) {
  const C = W.camp; if (!C.on) return;
  if (C.next > 0) { C.next -= dt; if (C.next <= 0) spawnWave(C.wave); return; }
  if (foes.some(f => !f.dead)) return;
  if (foes.length) return; // نترك جثث آخر موجة تختفي
  if (C.wave < WAVES.length - 1) { C.wave++; C.next = 1.6; banner('الموجة ' + AR(C.wave + 1) + ' من ٢', 'وصل عملاق! استخدم الكومبوات القوية', 'red'); return; }
  C.on = false; W.fight = null; G.bound = WR; G.bc.set(0, 0, 0); barrier(false);
  const w = wsave(); w.camp = true; if (w.q === 2) w.q = 3; persist(); updQuest();
  banner('حررت المعسكر!', w.q === 3 ? 'ارجع للشيخ صخر' : 'أحسنت'); sfx('break'); G.hp = G.max; updBars();
}
function barrier(on, col) {
  W.barrier.visible = on; if (!on) return;
  W.barrier.position.set(G.bc.x, 0, G.bc.z); W.barrier.scale.set(G.bound + 0.45, 1, G.bound + 0.45);
  W.barrier.material.uniforms.uC.value.set(col); W.barrier.material.uniforms.uK.value = 0;
}

// ---------- نزالات الأشرار والزعيم ----------
async function startVillain(key) {
  if (W.fight || G.duel) return;
  const V = VIL[key], Z = ZONES[V.spot];
  W.fight = { type: 'villain', key }; W.loading = true;
  const cid = V.char === '@hero' ? hero.id : V.char;
  if (!cache[cid]) toast('نحمّل ' + V.name + '…');
  try { await getHero(cid); } catch (e) { W.fight = null; W.loading = false; toast('تعذر التحميل'); return; }
  W.loading = false;
  if (!G.world) { W.fight = null; return; }
  const h = cloneChar(cid, { tint: V.tint, emissive: V.emissive, rim: V.rim, h: V.char === '@hero' ? (S.heights[cid] || HEROES[cid].h) : V.h, rimK: 0.9 });
  scene.add(h.root);
  W.prevDiff = diffKey; diffKey = V.diff;
  Object.assign(R, { on: true, h, id: cid, hp: V.hp, max: V.hp, state: 'idle', st: 0.4, atk: null, cool: 1.4, guard: 0, guardW: 0, stun: 0, ko: false, down: 0, inv: 0, loco: '', hitsRecent: 0, hitT: 0, back: 0,
    techs: V.techs.slice(), blinkOK: !!V.blink, boss: !!V.boss, phase: 1, r: V.r || 0.36, en: 50, blocks: 0, rising: false, flashRim: 0, forceTech: null });
  // نرتب المواقع: العمود ورا اللاعب، والخصم قدامه
  const sl = W.seals[key];
  if (sl) { const ex = sl.x - Z.x, ez = sl.z - Z.z, el = Math.hypot(ex, ez) || 1; G.pos.set(Z.x + ex / el * 3.6, 0, Z.z + ez / el * 3.6); R.pos.set(Z.x - ex / el * 2.6, 0, Z.z - ez / el * 2.6); G.heading = Math.atan2(-ex, -ez); G.vel.set(0, 0, 0); camBehind(); }
  else R.pos.set(Z.x, 0, Z.z - (V.boss ? 5 : 0));
  R.vel.set(0, 0, 0); R.heading = Math.atan2(G.pos.x - R.pos.x, G.pos.z - R.pos.z); R.x = R.pos.x; R.z = R.pos.z;
  h.root.position.copy(R.pos); h.root.rotation.y = R.heading;
  playOn(h, R, 'idle', { loco: 'idle', fade: 0 });
  clearTech(); R.en = 50; G.en = Math.max(G.en, 60);
  G.duel = true; G.bound = Z.fr; G.bc.set(Z.x, 0, Z.z); barrier(true, V.rim); G.heals = 5;
  G.atk = null; G.queue = null; G.combo = 0; G.block = false; G.guardW = 0;
  document.body.classList.add('duel');
  $('pn').textContent = S.names[hero.id] || hero.H.name; $('rn').textContent = V.name; $('diff').textContent = 'الصعوبة: ' + DIFF[V.diff].name;
  $('phase').textContent = V.boss ? 'المرحلة ١' : ''; updBars();
  burst(new THREE.Vector3(R.pos.x, 1.2, R.pos.z), 60, V.rim, 4, 0.9, 1); ringFx(new THREE.Vector3(R.pos.x, 0.1, R.pos.z), V.rim, 2.4); sfx(V.boss ? 'thunder' : 'poof');
  // لقطة تعريف
  W.cine = { t: 0, dur: V.boss ? 3.6 : 2.4, boss: !!V.boss };
  $('vcD').textContent = V.boss ? 'الزعيم الأخير' : 'صعوبة ' + DIFF[V.diff].name; $('vcN').textContent = V.name; $('vcT').textContent = V.title;
  const vc0 = $('vcard'); vc0.className = V.boss ? 'boss' : ''; vc0.hidden = false;
  playOn(h, R, key==='moon'?'idle':V.boss ? 'cast_a_spell' : 'victory_celebration', { once: true, from: 0.4, ts: 1, fade: 0.2 });
  if (V.boss) { fxLight(new THREE.Vector3(R.pos.x, 2, R.pos.z), 0xff6a2a, 20, 3.4, null, 1); }
}
function rivalBlink() {
  const fwd = new THREE.Vector3(Math.sin(G.heading), 0, Math.cos(G.heading));
  burst(new THREE.Vector3(R.pos.x, 1, R.pos.z), 40, 0x2a1a3a, 3, 0.6, 0); sfx('poof');
  R.pos.set(G.pos.x - fwd.x * 1.5, 0, G.pos.z - fwd.z * 1.5); clampB(R.pos); solid(R.pos, R.r);
  R.heading = Math.atan2(G.pos.x - R.pos.x, G.pos.z - R.pos.z);
  burst(new THREE.Vector3(R.pos.x, 1, R.pos.z), 40, 0x9f7aff, 3, 0.6, 0); ringFx(new THREE.Vector3(R.pos.x, 1, R.pos.z), 0x9f7aff, 1.4);
  hitText(new THREE.Vector3(R.pos.x, 2.4, R.pos.z), 'وراك!', 'hurt');
  rivalAttack(Math.random() < 0.5 ? 'combo' : 'chop');
  R.cool = 0;
}
function bossHit() {
  if(L.active)return moonPhase();
  const k = R.hp / R.max;
  if (R.phase === 1 && k <= 0.66) {
    R.phase = 2; R.techs = ['fire', 'bolt', 'bolt3']; R.cool = 0; R.en = 100; R.forceTech = 'bolt3';
    banner('المرحلة الثانية: غضب الرماد', 'استدعى أتباعه!', 'red'); $('phase').textContent = 'المرحلة ٢';
    setRim(R.h, 0xffb040); R.flashRim = 0;
    for (const s of [-1, 1]) { const a = R.heading + s * 1.2; spawnFoe('grunt', R.pos.x + Math.sin(a) * 3, R.pos.z + Math.cos(a) * 3, true); }
    shockwave();
  } else if (R.phase === 2 && k <= 0.33) {
    R.phase = 3; R.techs = ['firering', 'bolt3', 'fire']; R.cool = 0; R.en = 100; R.forceTech = 'firering';
    banner('المرحلة الأخيرة: حلقة الجحيم', 'اطلع من الدوائر قبل لا تشتعل!', 'red'); $('phase').textContent = 'المرحلة ٣';
    for (const m of R.h.mats) m.emissive.set(0x3a0c00);
    shockwave();
  }
}
function shockwave() {
  const c = new THREE.Vector3(R.pos.x, 0.2, R.pos.z);
  ringFx(c, 0xff8a3a, 4); ringFx(c.clone().setY(1), 0xffffff, 3); burst(c, 90, 0xff7a2a, 7, 1, 4);
  fxLight(c.clone().setY(2), 0xff7a2a, 30, 0.8, null, 1); flash(); sfx('thunder'); rumble(1, 1, 400);
  G.shake = 1; G.stop = Math.max(G.stop, 0.2);
  const dx = G.pos.x - R.pos.x, dz = G.pos.z - R.pos.z, d = Math.hypot(dx, dz) || 1;
  if (d < 6) { G.vel.set(dx / d * 9, 0, dz / d * 9); }
  R.atk = null; R.stun = 0; R.down = 0; R.inv = 1.2; playOn(R.h, R, 'cast_a_spell', { once: true, from: 1.8, ts: 1.3, fade: 0.1 }); R.stun = 0.9;
}
function endWorldFight() {clearLeafFX();
  leaveMoon();
  clearTech();
  if (R.h && R.on) { scene.remove(R.h.root); if (R.h.mats) freeChar(R.h); }
  R.on = false; R.boss = false; R.techs = null; R.blinkOK = false; R.r = 0.36; R.forceTech = null;
  G.duel = false; document.body.classList.remove('duel'); rRing.visible = false; $('cdown').hidden = true; $('vcard').hidden = true;
  if (W.prevDiff) { diffKey = W.prevDiff; W.prevDiff = null; }
  W.fight = null; W.cine = null; G.bound = WR; G.bc.set(0, 0, 0); barrier(false);
  clearFoes(); W.camp.on = false;
  G.stun = 0; G.ko = false; G.block = false; G.cd = 0;
}
function worldDuelWon() {
  if (!G.world || !W.fight || W.fight.type !== 'villain') return;
  const key = W.fight.key, V = VIL[key], w = wsave();
  endWorldFight(); G.hp = G.max; G.heals = 5; updBars();
  if(key==='moon'){if(lf.direct){lf.direct=false;enterTown()}w.moonWins=(w.moonWins||0)+1;persist();updQuest();banner('هزمت مادارا','انتصارات قمر الدم • '+AR(w.moonWins),'gold');sfx('break');return}
  if (V.boss) {
    const first = !w.boss; w.boss = true; w.q = Math.max(w.q, 6); persist(); updQuest();
    banner(first ? 'هزمت ملك الرماد!' : 'هزمته مرة ثانية!', first ? 'الوادي رجع آمن — القصة خلصت، والعالم مفتوح لك' : 'أنت سيد الوادي', 'gold');
  } else {
    const had = w.seals[key]; w.seals[key] = true;
    const n = SEAL_ORDER.filter(k => w.seals[k]).length;
    if (n >= 3 && w.q < 5 && w.q >= 4) w.q = 5;
    persist(); updQuest();
    banner(had ? 'فزت على ' + V.name : 'حصلت على ختم ' + V.name, n >= 3 && !had ? 'الأختام الثلاثة! بوابة الأطلال انفتحت' : AR(n) + ' من ٣ أختام', 'gold');
    if (n >= 3 && !had) { const s = W.gateFx; if (s) { burst(new THREE.Vector3(0, 3, -55), 120, 0xb050ff, 7, 1.2, 2); } }
    const sl = W.seals[key]; if (sl) { burst(new THREE.Vector3(sl.x, 3, sl.z), 50, 0xffc860, 4, 0.9, 1); }
  }
  sfx('break'); rumble(0.6, 0.6, 300);
}
function worldDefeat() {
  if (!G.world) return;
  if(lf.direct){lf.direct=false;endWorldFight();enterTown();toast("ارجع للتدريب وحاول مرة ثانية");return}const wasCamp = W.camp.on;
  endWorldFight();
  const cp = CP[wsave().cp] || CP.village;
  $('fade').classList.add('on');
  setTimeout(() => {
    G.pos.set(cp[0], 0, cp[1]); G.heading = cp[2]; G.vel.set(0, 0, 0); G.y = 0; G.air = false; G.atk = null; G.queue = null;
    G.hp = G.max; G.heals = 5; G.ko = false; G.stun = 0; updBars();
    Object.values(hero.acts).forEach(a => a.stop()); hero.cur = null; G.loco = ''; setLoco('idle', 0);
    camBehind(); $('fade').classList.remove('on');
    banner('رجعت تتعافى', wasCamp ? 'قطاع الطرق رجعوا لمعسكرهم. جرب مرة ثانية!' : 'خذ نفس وجرّب مرة ثانية');
  }, 650);
}

// ---------- التفاعل ----------
function interactables() {
  const w = wsave(), list = [];
  for (const n of W.npcs) {
    const fn = n.id === 'elder' ? () => openDlg(n.name, elderLines(), n, () => { if (w.q === 0) w.q = 1; else if (w.q === 3) w.q = 4; G.hp = G.max; updBars(); persist(); updQuest(); })
      : n.id === 'trainer' ? () => openDlg(n.name, trainerLines(), n, () => { renderCombos(); $('cmb').hidden = false; })
      : n.id === 'guard' ? () => openDlg(n.name, guardLines(), n)
      : () => openDlg(n.name, VLINES[n.id][0], n);
    list.push({ x: n.pos.x, z: n.pos.z, r: 2.3, label: 'تكلّم مع ' + n.name, fn });
  }
  for (const [k, s] of Object.entries(W.seals)) {
    const V = VIL[k];
    list.push({ x: s.x, z: s.z, r: 2.8, label: w.seals[k] ? (w.q >= 6 ? 'نزال ثاني مع ' + V.name : 'ختم ' + V.name + ' معك') : 'تحدّى ' + V.name + ' (' + DIFF[V.diff].name + ')',
      fn: () => { if (w.seals[k] && w.q < 6) { toast('أخذت ختمه. باقي الأختام تنتظرك'); return; } if (w.q < 4) { openDlg(V.name, ['…ارجع لما يرسلك شيخك يا صغير.'], null); return; } startVillain(k); } });
  }
  list.push({ x: ZONES.shrine.x, z: ZONES.shrine.z - 1, r: 3, label: 'اشرب من نبع الشفاء', fn: () => { G.hp = G.max; G.heals = 5; G.en = 100; w.cp = 'shrine'; persist(); updBars(); burst(new THREE.Vector3(G.pos.x, 1, G.pos.z), 50, 0x7fe8ff, 3, 0.9, -1); sfx('clone'); banner('نبع الشفاء', 'صحتك وطاقتك كاملة • نقطة رجوع جديدة'); } });
  if (w.q >= 6) list.push({ x: ZONES.ruins.x, z: ZONES.ruins.z - 6, r: 3.2, label: 'نزال ثاني مع ملك الرماد', fn: () => startVillain('boss') });
  if (w.camp && !W.camp.on) list.push({ x: W.drum.position.x, z: W.drum.position.z, r: 2.4, label: 'اضرب طبل الحرب (موجة جديدة)', fn: () => startCamp() });
  if (w.q < 5) list.push({ x: 0, z: -54.2, r: 3, label: 'البوابة مختومة', fn: () => openDlg('بوابة الأطلال', ['ثلاث أختام حمرا تقفل البوابة.', 'كل ختم مربوط بواحد من أتباع ملك الرماد.'], null) });
  return list;
}
function interact() {if(vortex)return;
  if (W.dlg) { nextDlg(); return true; }
  if (!W.near || G.duel || W.fight || G.ko || G.atk) return false;
  W.near.fn(); return true;
}

// ---------- الدخول للعالم ----------
const ARENA_FOG = scene.fog, WORLD_FOG = new THREE.Fog(0xee9979, 28, 132);
async function enterWorld() {
  if (!hero || W.entering) return;
  W.entering = true; ac();
  $('wload').hidden = false; $('wloadP').textContent = 'نجهز الوادي…';
  try {
    const ids = ['bandit', 'saqr', 'raad'];
    for (const id of ids) { $('wloadP').textContent = 'نحمّل ' + CHARS[id].name + '…'; await getHero(id); }
    $('wloadP').textContent = 'نبني الوادي…'; await new Promise(r => setTimeout(r, 30));
    buildWorld(); await spawnNPCs();
  } catch (e) { $('wload').hidden = true; W.entering = false; toast('تعذر تحميل العالم: ' + e.message); return; }
  enterArena();
  G.world = true; document.body.classList.add('world');
  ARENA_OBJS.forEach(o => (o.visible = false)); W.g.visible = true; COLS = WCOL; scene.fog = WORLD_FOG;
  hemi.intensity = 1.52;
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); key.shadow.camera.updateProjectionMatrix();
  dummies.forEach((d, i) => { if (i < 3) { const a = i / 3 * Math.PI * 2; placeDummy(d, -26 + Math.cos(a) * 1.0, 24 + Math.sin(a) * 1.0, -21, 24); resetDummy(d); d.g.visible = true; } else d.g.visible = false; });
  const cp = CP[wsave().cp] || CP.village;
  G.pos.set(cp[0], 0, cp[1]); G.heading = cp[2]; G.bound = WR; G.bc.set(0, 0, 0);
  controls.maxDistance = 16; camBehind();
  W.zone = ''; W.fight = null; W.camp.on = false; W.cine = null;
  $('pn').textContent = S.names[hero.id] || hero.H.name;
  updQuest(); updBars();
  $('wload').hidden = true; W.entering = false;
  banner('وادي الصقور', 'عالم مفتوح • ' + QT[Math.min(wsave().q, 6)][1]);
  toast(PAD.on?'R3 البوابات • Options الكومبوات':'M البوابات • T للمهمة • C الكومبوات');
  // تحميل الأشرار بالخلفية
  setTimeout(() => { getHero('crow').catch(() => {}); setTimeout(() => getHero('boss').catch(() => {}), 1500); }, 2500);
}
function leaveWorld() {lf.direct=false;
  dismissGate();closeDoors();
  if (W.fight || G.duel) endWorldFight();
  G.world = false; document.body.classList.remove('world');
  ARENA_OBJS.forEach(o => (o.visible = true)); W.g.visible = false; COLS = ACOL; scene.fog = ARENA_FOG; hemi.intensity = 0.9;
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); key.shadow.camera.updateProjectionMatrix();
  $('dlg').hidden = true; W.dlg = null; $('cmb').hidden = true; $('prompt').hidden = true; $('talk').hidden = true; $('banner').hidden = true;
  controls.maxDistance = 12; G.lock = 0;
}

// ---------- تحديث العالم كل إطار ----------
function worldUpdate(dt, dtReal) {
  W.t += dtReal;
  const w = wsave();
  G.lock = W.dlg || W.cine || W.loading ? 1 : 0;
  // اللقطة السينمائية
  if (W.cine) {
    W.cine.t += dtReal;
    if (W.cine.t >= W.cine.dur) {
      W.cine = null; $('vcard').hidden = true;
      if (R.on) { G.heading = Math.atan2(R.pos.x - G.pos.x, R.pos.z - G.pos.z); camBehind(); G.cd = 2.2; cdShown = -1; playOn(R.h, R, 'idle', { loco: 'idle', fade: 0.2 }); }
    }
  }
  if (W.barrier.visible) { const u = W.barrier.material.uniforms; u.uT.value += dtReal; u.uK.value = Math.min(1, u.uK.value + dtReal * 2); }
  if(L.active){if(!voidState.time)moonTick(dt);return}
  updFoes(dt); updCamp(dt); updNPCs(dt);
  if (R.on && R.boss && Math.random() < 0.35) burst(new THREE.Vector3(R.pos.x + (Math.random() - 0.5) * 0.8, 0.5 + Math.random() * 2, R.pos.z + (Math.random() - 0.5) * 0.8), 1, R.phase === 3 ? 0xff5a1a : 0xff9a4a, 0.8, 0.9, -1.2);
  // تشغيل المعارك بالدخول للمكان
  if (!W.fight && !G.duel && !G.ko) {
    const Zc = ZONES.camp, Zr = ZONES.ruins;
    if (w.q === 2 && Math.hypot(G.pos.x - Zc.x, G.pos.z - Zc.z) < 9.5) startCamp();
    else if (w.q === 5 && Math.hypot(G.pos.x - Zr.x, G.pos.z - Zr.z) < 9) startVillain('boss');
  }
  // التفاعل
  W.near = null;
  if (!W.fight && !G.duel && !W.dlg) {
    let bd = 1e9;
    for (const it of interactables()) { const d = Math.hypot(G.pos.x - it.x, G.pos.z - it.z); if (d < it.r && d < bd) { bd = d; W.near = it; } }
  }
  const pr = $('prompt'), tb = $('talk');
  if (W.near) { pr.hidden = false; pr.textContent = (PAD.on ? '✕  ' : matchMedia('(pointer:coarse)').matches ? '' : 'E  ') + W.near.label; tb.hidden = false; }
  else { pr.hidden = true; tb.hidden = !W.dlg; }
  // أسماء الأماكن
  let zn = '';
  for (const [k, Z] of Object.entries(ZONES)) if (Math.hypot(G.pos.x - Z.x, G.pos.z - Z.z) < Z.r) { zn = k; break; }
  if (zn && zn !== W.zone) locBanner(ZONES[zn].name);
  W.zone = zn;
  // مؤثرات البيئة
  W.waterTex.offset.x -= dt * riverArt.speed;
  if (W.campFire) W.campFire.material.uniforms.uT.value += dt;
  if (W.gateFx && W.gateFx.visible) W.gateFx.material.uniforms.uT.value += dt;
  for (const fl of W.flags) fl.rotation.z = Math.sin(W.t * 2.2 + fl.position.x) * 0.12;
  for (const s of Object.values(W.seals)) { s.rune.rotation.y += dt * 1.2; s.rune.position.y = 3.1 + Math.sin(W.t * 2) * 0.12; s.base.rotation.z += dt * 0.4; }
  W.spring.material.opacity = 0.75 + Math.sin(W.t * 3) * 0.1;
  // تحذير حلقة الجحيم
  const fr = R.on && R.atk && R.atk.A.techR === 'firering' && !R.atk.done;
  W.warn.visible = fr;
  if (fr) { W.warn.position.set(R.pos.x, 0.06, R.pos.z); W.warn.children.forEach((m, i) => (m.material.opacity = 0.35 + 0.35 * Math.abs(Math.sin(W.t * 9 + i)))); }
}
const _cp = new THREE.Vector3(), _ct = new THREE.Vector3();
function worldLate(dtReal) {
  // الشمس تغطي مساحة أكبر في العالم
  key.position.set(G.pos.x + 10, 16, G.pos.z + 12); key.target.position.set(G.pos.x, 0, G.pos.z);
  // كاميرا لقطة التعريف
  if (W.cine && R.h) {
    const s = R.h.root.scale.x, k = 1 - Math.exp(-dtReal * 3), f = W.cine.t / W.cine.dur;
    const ang = R.heading + (W.cine.boss ? 0.5 - f * 0.9 : 0.35 - f * 0.4);
    _ct.set(R.pos.x, s * 0.82, R.pos.z);
    _cp.set(R.pos.x + Math.sin(ang) * s * (W.cine.boss ? 2.4 : 2.2), s * (W.cine.boss ? 0.65 : 0.8), R.pos.z + Math.cos(ang) * s * (W.cine.boss ? 2.4 : 2.2));
    const C = W.cine;
    if (!C.cam) { C.cam = camera.position.clone(); C.tg = controls.target.clone(); }
    C.cam.lerp(_cp, k); C.tg.lerp(_ct, k);
    camera.position.copy(C.cam); controls.target.copy(C.tg);
    G.lastCam.copy(G.pos);
  }
  if(L.active){
    if(W.cine){let t=W.cine.t/3.6;camera.position.set(1.8-3.6*t,1.61+t,1.42-1.52*t);controls.target.set(0,3.01-1.28*t,-5);G.lastCam.copy(G.pos)}
    L.sky.position.copy(camera.position);L.sky.position.y+=.5
    return
  }
  // علامة المهمة
  const qt = questTarget(), mk = W.marker;
  if (qt && !W.fight) {
    mk.visible = true; mk.position.set(qt.x, 0, qt.z);
    const d = Math.hypot(qt.x - G.pos.x, qt.z - G.pos.z);
    mk.userData.beamMat.uniforms.uK.value = Math.min(1, Math.max(0.08, (d - 4) / 18));
    mk.userData.gem.rotation.y += dtReal * 2; mk.userData.gem.position.y = 3.6 + Math.sin(W.t * 3) * 0.2;
    // البوصلة
    const cf = _ct.subVectors(controls.target, camera.position).setY(0).normalize();
    const tx = qt.x - G.pos.x, tz = qt.z - G.pos.z;
    const ang = Math.atan2(cf.x * tz - cf.z * tx, cf.x * tx + cf.z * tz);
    $('cArrow').style.transform = `rotate(${(ang * 180 / Math.PI).toFixed(1)}deg)`;
    $('cDist').textContent = AR(Math.round(d)) + ' م';
    $('compass').hidden = false;
  } else { mk.visible = false; $('compass').hidden = true; }
  // الخريطة الصغيرة
  if ((W.mm = (W.mm + 1) % 3) === 0) drawMinimap(qt);
}
function drawMinimap(qt) {
  const c = $('minimap'), g = c.getContext('2d'), N = c.width, sc = N / 200, P = v => (v + 100) * sc;
  g.clearRect(0, 0, N, N);
  g.save(); g.beginPath(); g.arc(N / 2, N / 2, N / 2 - 2, 0, 7); g.clip();
  // الخريطة تتبع اللاعب (تكبير ×٢)
  const z = 2.2, cx = P(G.pos.x), cy = P(G.pos.z);
  g.translate(N / 2, N / 2); g.scale(z, z); g.translate(-cx, -cy);
  g.drawImage(W.mapImg, 0, 0, N, N);
  const dot = (x, y, col, r) => { g.fillStyle = col; g.beginPath(); g.arc(P(x), P(y), r / z, 0, 7); g.fill(); };
  g.fillStyle = 'rgba(40,100,130,.8)'; for (let x = -100; x <= 100; x += 4) g.fillRect(P(x) - 2 * sc / 1, P(riverZ(x)) - 3 * sc, 4 * sc, 6 * sc);
  for (const n of W.npcs) dot(n.pos.x, n.pos.z, '#7dff9e', 2.4);
  for (const [k, s] of Object.entries(W.seals)) dot(s.x, s.z, wsave().seals[k] ? '#ffc860' : '#ff4a3d', 3);
  for (const f of foes) if (!f.dead) dot(f.pos.x, f.pos.z, '#ff5a3c', 2.6);
  if (R.on) dot(R.pos.x, R.pos.z, '#ff2a6a', 3.6);
  if (qt) { dot(qt.x, qt.z, '#ffd27a', 4.2); }
  g.restore();
  // اللاعب في الوسط
  g.save(); g.translate(N / 2, N / 2); g.rotate(-G.heading + Math.PI);
  g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -8); g.lineTo(5.5, 6); g.lineTo(0, 3); g.lineTo(-5.5, 6); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(255,210,122,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(N / 2, N / 2, N / 2 - 2, 0, 7); g.stroke();
  g.fillStyle = '#ffd27a'; g.font = 'bold 13px Tajawal'; g.textAlign = 'center'; g.fillText('ش', N / 2, 15);
}
// قائمة الكومبوات
function renderCombos() {
  const rows = stormHero()?[['K','صاعقة النصل','ضربة كهربائية تصعق الخصم أمامك'],['P','سحب البرق','يسحب بوروتو السيف من الغمد'],['PP','القطع المعاكس','ضربتان متقاطعتان'],['PPP','صدع السماء','ضربة عمودية من فوق'],['PPK','نصل صاعد','ارفع الخصم وأكمل بالهجوم'],['PPF','مدار الرعد','غيّر المسار إلى ضربة دائرية'],['PPPPP','ومضة مزدوجة','طعنتان سريعتان'],['PPPPPPP','خسوف البرق','نهاية كهربائية تضرب كل من حولك'],['XP','هبوط الصقر','ضربة هوائية'],['RP','اندفاع البرق','اضرب وأنت تركض']]:isBlade()?[['PP','نصلان متعاكسان','شقّ اليمين ثم ردّ اليسار'],['PPP','فالق السماء','الضربة الثالثة تهوي من فوق'],['PPPP','صعود الهلال','قطع صاعد'],['PPPPP','طعنة البرق','اخترق دفاع الخصم'],['PPPPPP','دوّامة النصل','ضربة دائرية تصيب عدة أهداف'],['PPPPPPP','حُكم الصقر','ضربة أرضية ختامية'],['F','دوّامة فورية','لإصابة دمى التدريب معًا'],['K','ضربة علوية','اهوِ بالنصل من فوق'],['RP','اندفاع البرق','اركض ثم اضرب']]:[['PPPP', 'سقوط النيزك', 'ضربة أخيرة تنزل على كل اللي حولك'], ['PPP', 'رشق الحجر', 'لكمتين سريعة ورا بعض'], ['PK', 'الركلة الصاعدة', 'ترفع العدو للهوا (كمّل عليه بـ □)'], ['PPF', 'دوامة الحجر', 'تلف ٣٦٠° وتضرب ٣ أعداء وأكثر'], ['XP', 'هبوط الصقر', 'اقفز ثم □: ضربة أرضية دائرية'], ['RP', 'اندفاع البرق', 'اركض ثم □: تخترق الصف كله'], ['K', 'ركلة', 'ضربة قوية مفردة'], ['F', 'شقلبة', 'ضربة ثقيلة تطيّح']];
  const g = c => c === 'R' ? (PAD.on ? '<span class="ps">R2</span>' : '<kbd>Shift</kbd>') : PAD.on ? `<span class="ps ${{ P: 's', K: 't', F: 'o', X: 'x' }[c]}">${PS[c]}</span>` : `<kbd>${KB[c]}</kbd>`;
  $('cmbL').innerHTML = rows.map(([s, n, d]) => `<div class="cr"><span class="seq">${s.split('').map(g).join('')}</span><b>${n}</b><i>${d}</i></div>`).join('');
}
$('cmbBtn').onclick = () => { renderCombos(); $('cmb').hidden = !$('cmb').hidden; };
$('cmbX').onclick = () => { $('cmb').hidden = true; };
$('cmbReset').onclick = () => {
  const b = $('cmbReset');
  if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'متأكد؟ اضغط مرة ثانية'; setTimeout(() => { delete b.dataset.sure; b.textContent = 'ابدأ القصة من جديد'; }, 3000); return; }
  delete b.dataset.sure; b.textContent = 'ابدأ القصة من جديد';
  if (W.fight || G.duel) endWorldFight();
  S.world = null; wsave(); persist(); updQuest(); $('cmb').hidden = true; toast('بدأت القصة من جديد');
};
$('talk').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); interact(); });
$('prompt').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); interact(); });
$('world').onclick = enterWorld; $('toWorld').onclick = enterWorld;
document.addEventListener('keydown', e => {
  if (!G.world || e.target.tagName === 'INPUT' || e.repeat) return;
  if (e.code === 'KeyC') { renderCombos(); $('cmb').hidden = !$('cmb').hidden; }
});


// ---------- الحلقة ----------
const lunar={active:false,loading:false,group:new THREE.Group(),rocks:[],meteors:[],sparks:[],next:5}
const L=lunar
scene.add(L.group);L.group.visible=false
function lunarInit(){
 if(L.ready)return
 L.ready=true
 const add=(g,m,x=0,y=0,z=0,parent=L.group)=>{let o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o}
 const tex=new THREE.TextureLoader().load('moon.png');tex.colorSpace=THREE.SRGBColorSpace
 let dome=new THREE.CylinderGeometry(95,95,430,192,100,true)
 let uv=dome.attributes.uv,p=dome.attributes.position
 for(let i=0;i<uv.count;i++){
 const a=Math.atan2(p.getX(i),-p.getZ(i)),k=Math.abs(a)
 let u=k<.94?k/1.88:.5-.30*Math.abs(Math.sin((k-.94)*Math.PI*2/(Math.PI-.94)))
 uv.setY(i,THREE.MathUtils.clamp(.5+p.getY(i)/86,.001,.999));uv.setX(i,.5+Math.sign(a)*u)
 }
 L.sky=add(dome,new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.BackSide,fog:false,depthWrite:false}),0,-6)
 L.sky.renderOrder=1
 let c=document.createElement('canvas');c.width=c.height=1536
 let a=c.getContext('2d');a.translate(768,768);a.fillStyle='#0c091a';a.fillRect(-768,-768,1536,1536)
 for(let j=0;j<13;j++){
 let n=8+j*6
 for(let i=0;i<n;i++){
 let u=i*2*Math.PI/n+j*.4,v=u+Math.PI*2/n
 a.beginPath();a.arc(0,0,j*60+59,u,v);a.arc(0,0,j*60+1,v,u,true);a.closePath()
 a.fillStyle=['#463754','#3b3451','#493e56','#3c354d','#51425a'][Math.floor(Math.random()*5)];a.fill()
 a.lineWidth=2;a.strokeStyle='#20182f';a.stroke()
 }}
 for(let i=0;i<54000;i++){a.fillStyle=i%2?'#a6a0ca24':'#05021626';a.fillRect(Math.random()*1536-768,Math.random()*1536-768,Math.random()*6,Math.random()*3)}
 for(let r of [95,112,299,530,544,700,736]){
 a.strokeStyle='#fc355b';a.shadowBlur=15;a.shadowColor='#ff1848';a.lineWidth=3;a.beginPath();a.arc(0,0,r,0,7);a.stroke()
 }
 for(let i=0;i<64;i++){a.rotate(Math.PI/32);a.strokeStyle='#ff9666';a.strokeRect(-4,708,8,16)}
 let floorTex=new THREE.CanvasTexture(c);floorTex.colorSpace=THREE.SRGBColorSpace;floorTex.anisotropy=4
 let floor=add(new THREE.CircleGeometry(14,128),new THREE.MeshStandardMaterial({map:floorTex,color:0x9693ab,roughness:.55,emissiveMap:floorTex,emissive:0xff4879,emissiveIntensity:.38}),0,-.018);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
 let stone=new THREE.MeshStandardMaterial({color:0x302238,roughness:.82}),ember=new THREE.MeshBasicMaterial({color:0xff2746})
 add(new THREE.CylinderGeometry(14,11,3,96),stone,0,-1.53)
 for(let i=0;i<28;i++){
 let a=(i+.5)*Math.PI*2/28,r=16+Math.random()*7,x=r*Math.sin(a),z=r*Math.cos(a)
 let h=i%4===0?8:1+Math.random()*3
 if(z<-13&&Math.abs(x)<7)h=.4
 let tower=add(new THREE.CylinderGeometry(.63,1,h+5,6),stone,x,(h-5)/2,z);tower.rotation.z=Math.sin(a*4)*.16
 for(let j of [-.11,.23]){let band=add(new THREE.CylinderGeometry(.79,.79,j<0?.1:.44,6),j<0?ember:stone,0,(h+5)/2+j,0,tower)}
 }
 for(let i=0;i<65;i++){
 let a=Math.random()*6.28,r=15+Math.random()*22
 let rock=add(new THREE.DodecahedronGeometry(.13+Math.random()**3*1.62),stone,Math.sin(a)*r,Math.random()*13-3,Math.cos(a)*r)
 rock.userData.y=rock.position.y;L.rocks.push(rock)
 }
 let pos=[]
 for(let j=0;j<640;j++)pos.push(Math.random()*36-18,Math.random()*13,Math.random()*36-18)
 let sparks=new THREE.BufferGeometry();sparks.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
 L.ash=new THREE.Points(sparks,new THREE.PointsMaterial({color:0xff7254,size:.055,transparent:true,opacity:.8}));L.group.add(L.ash)
 let rim=new THREE.DirectionalLight(0xff224c,1.8);rim.position.set(0,4,-6);L.group.add(rim)
 let fill=new THREE.DirectionalLight(0x8caaff,2.1);fill.position.set(-4,4,2);L.group.add(fill)
 for(let i=0;i<6;i++){
 let mark=add(new THREE.RingGeometry(.94,1,64),new THREE.MeshBasicMaterial({color:0xff4827,side:THREE.DoubleSide}));mark.rotation.x=-Math.PI/2
 let circle=add(new THREE.CircleGeometry(1,64),new THREE.MeshBasicMaterial({color:0xff0026,transparent:true,opacity:.3,depthWrite:false}));circle.rotation.x=-Math.PI/2
 let core=add(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:0x240619,emissive:0x7e1510,flatShading:true}))
 add(new THREE.IcosahedronGeometry(1.015,1),new THREE.MeshBasicMaterial({wireframe:true,color:0xff8c37}),0,0,0,core)
 add(new THREE.ConeGeometry(.88,4,9),new THREE.MeshBasicMaterial({color:0xff471b,transparent:true,opacity:.55}),0,2,0,core)
 core.visible=circle.visible=mark.visible=false;L.meteors.push({mark,circle,core,t:0})
 }
}
async function enterMoon(){
 if(!canGate()||L.loading)return
 L.loading=true;dismissGate();G.lock=1;W.loading=true;toast('يُفتح معبر قمر الدم…')
 try{lunarInit();await getHero('madara');apex.sage=await loadL('sage')}catch(e){toast('تعذر تحميل الساحة');console.error(e);return}
 finally{L.loading=false;W.loading=false;G.lock=0}
 if(!G.world||W.fight||G.duel)return
 L.back=G.pos.clone();L.angle=G.heading;L.next=5;L.active=true;L.group.visible=true;W.g.visible=false
 document.body.classList.add('lunar','reveal')
 COLS={c:[],s:[],b:[],river:false};scene.fog=new THREE.FogExp2(0x553475,.024)
 hemi.color.set(0xb2bbff);hemi.groundColor.set(0x8c4364);key.color.set(0xffe5e0)
 G.pos.set(0,0,4.1);G.vel.set(0,0,0);G.heading=Math.PI;G.hp=G.max;G.en=100;G.lock=1;G.spin=0;G.win=0
 hero.root.position.copy(G.pos);hero.root.rotation.y=G.heading
 camBehind();flash()
 await startVillain('moon')
 $('vcD').textContent='عالم قمر الدم  •  التحدّي الأعلى'
 $('phase').textContent='١  •  صحوة القمر'
}
function leaveMoon(){
 if(!L.active)return
 undress(R.h);L.active=false;L.group.visible=false;W.g.visible=true;COLS=WCOL;scene.fog=WORLD_FOG
 document.body.classList.remove('lunar','reveal')
 key.color.set(0xffd2a0);hemi.color.set(0xffc9a8);hemi.groundColor.set(0x3a2a40)
 for(let m of L.meteors){m.t=0;m.core.visible=m.mark.visible=m.circle.visible=false}
 G.pos.copy(L.back);G.heading=L.angle;G.vel.set(0,0,0);G.y=0;G.air=false;G.spin=0;G.atk=null;G.lock=0;G.win=0;G.loco=''
 hero.root.position.copy(G.pos);camBehind();flash()
}
function moonPhase(){
 let phase=R.hp<=R.max*.30?3:R.hp<=R.max*.66?2:1
 if(phase<=R.phase||R.ko)return
 if(!R.h.retarget&&apex.sage){dress(R.h,'sage',apex.sage);burst(R.pos.clone().setY(1.4),140,0x668aff,9,1);flash();apex.sweep=1.2;apex.timer=1.25}
 R.phase=phase;R.en=100;R.cool=0;R.forceTech=phase===2?'bolt3':'firering';R.techs=phase===2?['bolt3','fire']:['firering','bolt3','fire']
 $('phase').textContent=phase===2?'٢  •  سوسانو':'٣  •  سوسانو والخسوف'
 banner(phase===2?'استيقاظ سوسانو':'الخسوف الأخير','اخرج من الدوائر الحمراء قبل سقوط النيازك','red')
 shockwave();L.next=1.6
}
function moonTick(dt){
 let cine=W.cine;document.body.classList.toggle("reveal",!!cine)
 for(let [i,o] of L.rocks.entries()){o.rotation.y+=dt*.22;o.position.y=o.userData.y+Math.sin(T*.75+i)*.47}
 L.ash.rotation.y=T*.07
 if(!R.on||R.ko||G.ko)return
 moonPhase()
 if(cine){R.h.root.rotation.y=R.heading+Math.sin(cine.t*1.74)*.24;R.h.root.position.y=1.38*(1-THREE.MathUtils.smoothstep(cine.t,1.7,3.6));return}
 if(G.cd>0)return
 L.next-=dt
 if(L.next<=0){
 L.next=[0,8,6.8,5.7][R.phase]
 let n=[0,1,3,6][R.phase]
 for(let i=0;i<n;i++){
 let m=L.meteors[i],r=i?3.65:0,a=i*2.4+T
 let p=G.pos.clone().add(new THREE.Vector3(Math.sin(a)*r,0,Math.cos(a)*r));p.clampLength(0,12)
 m.total=m.t=1.62+i*.21;m.r=2.06
 for(let o of [m.mark,m.circle,m.core]){o.position.copy(p);o.position.y=.046;o.visible=true}
 m.mark.scale.setScalar(m.r)
 }
 toast('نيزك • ابتعد عن الدائرة');sfx('charge')
 }
 for(let m of L.meteors)if(m.t>0){
 m.t-=dt;let f=1-Math.max(0,m.t/m.total)
 m.circle.scale.setScalar(m.r*f);m.core.position.y=1+19*(1-f*f);m.core.rotation.y+=dt*4
 if(m.t<=0){
 m.mark.visible=m.circle.visible=m.core.visible=false
 const p=m.mark.position;ringFx(p,0xff6633,2.4);burst(p,52,0xff4c22,5,1,5);sfx('heavy');G.shake=.48
 if(p.distanceTo(G.pos)<m.r&&G.y<.8&&!G.ko)playerHit(G.pos.clone().sub(R.pos).normalize(),14,true,G.pos.clone().setY(1),R.pos)
 }}
}

const doors=$('doors'),gate=new THREE.Group(),wheel=new THREE.Group()
let destination=null,gateAge=0,choice=0,choices=[]
scene.add(gate);gate.visible=false;gate.add(wheel)
const magic=new THREE.ShaderMaterial({uniforms:{t:{value:0},red:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 v; void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec2 v; uniform float t; uniform float red;
void main(){
 float r=length(v), a=atan(v.y,v.x);
 float u=.5+.5*cos(5.*a-14.*r+t*3.+sin(9.*r+t));
 vec3 c=mix(vec3(.06,.015,.27),vec3(.16,.33,.96),u*u*r)+vec3(.23,.92,1.)*pow(r,7.)+vec3(.38,.18,.78)*pow(u,12.)*.59;
 gl_FragColor=vec4(mix(c,c.bgr*vec3(1.6,.15,.44),red),.84+.16*r);
}`})
gate.add(new THREE.Mesh(new THREE.CircleGeometry(1,80),magic))
const mint=new THREE.MeshBasicMaterial({color:0x8dffff}),violet=new THREE.MeshBasicMaterial({color:0xbb8aff})
for(let r of [1,1.15])wheel.add(new THREE.Mesh(new THREE.TorusGeometry(r,.014,6,80),r===1?mint:violet))
for(let j=0;j<32;j++){
 let a=j*Math.PI/16,o=new THREE.Mesh(new THREE.OctahedronGeometry(j%4?.034:.079),j%4?mint:violet)
 o.position.set(1.076*Math.cos(a),1.076*Math.sin(a),.01);o.rotation.z=a;o.scale.x=1.6;wheel.add(o)
}
function canGate(){return G.world&&!W.fight&&!W.dlg&&!W.cine&&!G.duel&&!G.ko&&!G.lock&&!W.loading&&!G.air&&!G.atk&&!(G.stun>0)}
function closeDoors(){doors.hidden=true;controls.enabled=true}
function openDoors(){
 if(!doors.hidden){closeDoors();return}
 if(!canGate()){toast('افتح البوابة وأنت واقف خارج القتال والحوار');return}
 choices=Object.keys(ZONES).filter(k=>k!=='ruins'||wsave().q>=5)
 choices.unshift('moon');if(questTarget())choices.unshift('goal')
 choice=0;doors.hidden=false;controls.enabled=false
 $('routes').innerHTML=choices.map((k,i)=>'<button data-d="'+i+'">'+(k==='goal'?'✦ المهمة الحالية • '+QT[wsave().q][0]:ZONES[k].name)+'</button>').join('')
 $('routes').children[choices.indexOf('moon')].setAttribute('data-moon','')
 selectRoute(0)
}
function selectRoute(i){
 choice=(i+choices.length)%choices.length
 Array.from($('routes').children).forEach((b,j)=>b.classList.toggle('chosen',j===choice))
 $('routes').children[choice].scrollIntoView({block:'nearest'})
}
function dismissGate(){gate.visible=false;destination=null;$('gateHint').hidden=true}
function travel(d){
 if(d.moon)return enterMoon()
 dismissGate()
 const p=new THREE.Vector3(d.x,0,d.z+(d.gap??1.62))
 for(let i=0;i<4;i++)solid(p,.37)
 G.pos.copy(p);G.heading=Math.atan2(d.x-p.x,d.z-p.z);G.vel.set(0,0,0);G.y=G.vy=G.spin=0;G.str='';G.queue=null
 hero.root.position.copy(p);hero.root.rotation.y=G.heading;camBehind()
 burst(p.clone().setY(1),60,0x78edff,3,.68,-.6);ringFx(p,0xa397ff,2.4);sfx('clone');flash();rumble(.3,.5,170);toast(d.label)
}
function toMission(){
 closeDoors();if(!canGate()){toast('أكمل الحركة أو المواجهة أولًا');return}
 const d=questTarget();if(!d){toast('أنهيت القصة • اختر وجهة من البوابات');return}
 travel({...d,gap:wsave().q===1?2.7:1.65,label:QT[wsave().q][1]})
}
function route(){
 const k=choices[choice];if(k==='goal'){toMission();return}
 closeDoors();if(!canGate())return
 let forward=VRS.on?VRS.fwd.clone():camera.getWorldDirection(new THREE.Vector3());forward.y=0;forward.normalize()
 let best=null
 for(let a of [0,.55,-.55,1.16,-1.16,2,-2,Math.PI]){
 let f=forward.clone().applyAxisAngle(new THREE.Vector3(0,1,0),a)
 if([.72,1.44,2.22].every(l=>{let c=G.pos.clone().addScaledVector(f,l),v=c.clone();solid(v,.45);return v.distanceTo(c)<.06})){best=f;break}
 }
 if(!best){toast('انتقل إلى مساحة أوسع');return}
 hero.root.rotation.y=G.heading=Math.atan2(best.x,best.z)
 gate.position.copy(G.pos).addScaledVector(best,2.22);gate.position.y=1.52;gate.rotation.y=G.heading
 camBehind();gate.visible=true;gateAge=0;magic.uniforms.red.value=k==='moon'?1:0
 destination={moon:k==='moon',...ZONES[k],label:ZONES[k].name,gap:k==='yard'?2.7:1.45}
 $('gateHint').textContent='اعبر البوابة إلى '+destination.label;$('gateHint').hidden=false;sfx('charge')
}
function gateUpdate(dt){
 if(!gate.visible)return
 if(!G.world||W.fight||G.duel||G.ko||W.dlg||gateAge>35){dismissGate();return}
 gateAge+=dt;wheel.rotation.z+=dt*.75;magic.uniforms.t.value=T
 let r=Math.min(1,gateAge*3.6);gate.scale.set(r,1.33*r,1)
 if(gateAge>.3&&canGate()&&Math.hypot(G.pos.x-gate.position.x,G.pos.z-gate.position.z)<.77)travel(destination)
}
$('routes').onclick=e=>{if(e.target.dataset.d!=null){choice=+e.target.dataset.d;route()}}
$('gOpen').onclick=openDoors;$('gClose').onclick=closeDoors
window.addEventListener('keydown',e=>{
 if(!G.world)return
 if(doors.hidden&&!['KeyM','KeyT'].includes(e.code))return
 e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return
 if(e.code==='KeyT')toMission()
 else if(e.code==='KeyM'||e.code==='Escape')openDoors()
 else if(e.code==='Enter'||e.code==='Space')route()
 else if(e.code.startsWith('Arrow'))selectRoute(choice+({ArrowLeft:1,ArrowRight:-1,ArrowDown:2,ArrowUp:-2}[e.code]))
},true)

const clock = new THREE.Timer();
let T = 0;
// The seven founders • district meshes are batched by geometry and colour.
const town={on:false,built:false,g:new THREE.Group(),blocks:[],folks:[],flags:[],tokens:[],sitting:0,stand:false,elev:0,airStep:0,coll:{c:[],s:[],b:[],river:false}}
const inTown=()=>town.on
function buildTown(){
 if(town.built)return
 town.built=true;scene.add(town.g)
 const group=town.g,batches=new Map(),tau=Math.PI*2,cos=Math.cos,sin=Math.sin
 let seed=253
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647),pick=a=>a[Math.floor(rnd()*a.length)]
 const clay=0xe4b07d,red=0xb13128,teal=0x226672,beam=0x673628,dark=0x382932,cream=0xffe7b0
 const cylGeo=new THREE.CylinderGeometry(1,1,1,20),eave=new THREE.CylinderGeometry(.81,1,1,20),leafGeo=new THREE.IcosahedronGeometry(1,1)
 function put(geo,c,x,y,z,w,h,d,a=0,b=0,l=0){
  if(!batches.has(geo))batches.set(geo,[])
  batches.get(geo).push([new THREE.Matrix4().compose(xyz(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(b,a,l,'YXZ')),xyz(w,h,d)),new THREE.Color(c)])
 }
 const box=(...v)=>put(GB.box,...v),cyl=(c,x,y,z,r,h)=>put(cylGeo,c,x,y,z,r,h,r)
 function rod(x,y,z,X,Y,Z,r,col){
  let a=xyz(x,y,z),b=xyz(X,Y,Z),dir=b.clone().sub(a),q=new THREE.Quaternion().setFromUnitVectors(xyz(0,1,0),dir.clone().normalize())
  if(!batches.has(GB.cyl))batches.set(GB.cyl,[])
  batches.get(GB.cyl).push([new THREE.Matrix4().compose(a.lerp(b,.5),q,xyz(r,dir.length(),r)),new THREE.Color(col)])
 }
 function block(x,z,w,d,h,name,round=false){
  const o={x,z,w,d,h,name,round};town.blocks.push(o);return o
 }
 // curved horizon, parallax over the roof line
 let tex=new THREE.TextureLoader().load('ridge.png');tex.colorSpace=THREE.SRGBColorSpace
 const geo=new THREE.SphereGeometry(435,128,60)
 const mural=new THREE.Mesh(geo,new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{...world.u,wall:{value:tex},mountains:{value:((t)=>{t.colorSpace=THREE.SRGBColorSpace;return t})(new THREE.TextureLoader().load('horizon.png'))}},vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 d; uniform sampler2D wall,mountains;uniform vec3 sunDir,sunCol;uniform vec2 grade;
 void main(){vec3 p=normalize(d);float a=atan(p.x,-p.z);float u=a/.86+.5;float v=asin(p.y)/.484+.015;
 vec3 sky=mix(vec3(.44,.76,1.),vec3(.035,.24,.7),smoothstep(.05,.9,p.y));
 vec3 pic=texture2D(wall,vec2(clamp(u,.001,.999),clamp(v,.002,.998))).rgb;
 float edge=smoothstep(.0,.076,min(u,1.-u));
 sky=mix(vec3(.75,.86,1.),vec3(.012,.18,.64),smoothstep(-.08,.49,p.y));
 vec2 q=vec2(a*3.3,p.y*6.);
 float n=.4*sin(q.x*3.+sin(q.y*4.))+.26*sin(6.*q.x+q.y*8.)+.15*cos(12.*q.x-9.*q.y)+.09*sin(25.*q.x+24.*q.y);
 float cloud=smoothstep(.02,.22,n*.36+.09-abs(p.y-.21)*1.19);
 sky=texture2D(mountains,vec2(1.-abs(fract(a/3.14159+.25)*2.-1.),clamp(.242+asin(p.y)*1.04,.001,.999))).rgb;
 float coverage=edge*(1.-smoothstep(.83,1.,v))*smoothstep(-.04,.015,v);
 vec3 c=mix(sky,pic,coverage*(1.-smoothstep(.0,.1,1.-abs(p.x))));
 // تدرّج الغروب: ذهبي عند الأفق، وردي، ثم بنفسجي فوق، مع وهج الشمس
 float hz=1.-smoothstep(-.02,.62,p.y),lum=dot(c,vec3(.3,.59,.11));
 vec3 dusk=mix(vec3(.40,.36,.66),vec3(1.12,.62,.44),smoothstep(0.,.62,hz));dusk=mix(dusk,vec3(1.3,.86,.46),smoothstep(.62,1.,hz));
 c=mix(c,(.25+lum*1.05)*dusk,.66*grade.x);
 vec3 nightC=(.05+lum*.24)*mix(vec3(.10,.15,.36),vec3(.34,.44,.80),hz);c=mix(c,nightC,grade.y*.94);
 vec2 sg=vec2(a*46.,p.y*64.),cell=floor(sg),sf=fract(sg)-.5;float sh=fract(sin(dot(cell,vec2(127.1,311.7)))*43758.5453);
 c+=grade.y*smoothstep(.24,.5,p.y)*step(.93,sh)*smoothstep(.16,.02,length(sf+vec2(fract(sh*91.)-.5,fract(sh*57.)-.5)*.6))*vec3(.8,.88,1.)*fract(sh*17.);
 float s=max(dot(p,sunDir),0.);c+=mix(vec3(1.,.62,.28)*grade.x,vec3(.35,.45,.8)*.5,grade.y)*(pow(s,9.)*.34+pow(s,90.)*.5)+mix(vec3(1.,.9,.66),vec3(.82,.9,1.),grade.y)*smoothstep(.9988,.9994,s);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
 group.add(mural);town.mural=mural
 // Packed earth, worn chalk rings and stone avenue
 const tile=document.createElement('canvas');tile.width=tile.height=1536
 const ctx=tile.getContext('2d');ctx.fillStyle='#ac985d';ctx.fillRect(0,0,1536,1536)
 ctx.save();ctx.translate(768,1088);ctx.scale(8,8)
 function disk(x,z,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,z,r,0,tau);ctx.fill()}
 for(let i=0;i<4300;i++)disk(rnd()*146-73,rnd()*144-110,rnd()*3,pick(['#7c944f','#8f9b50','#889246','#b0a45d']))
 ctx.fillStyle='#c7aa7d';ctx.fillRect(-6,-98,12,118)
 for(let j=-86;j<=-14;j+=12)ctx.fillRect(-59,j-2.7,118,5.4)
 for(let j=-54;j<=54;j+=12)ctx.fillRect(j-2,-91,4,79)
 for(let j=-91;j<-10;j+=.91)for(let i=0;i<7;i++){
  ctx.fillStyle=pick(['#d2b791','#c9ab88','#d9bb9b','#d8b994']);ctx.fillRect(i*1.27-4.8+Math.floor(-j)%2*.56,j,1.22,.86)
 }
 disk(0,0,17,'#c08b61');disk(0,0,14,'#d79966')
 for(let i=0;i<1800;i++)disk(rnd()*28-14,rnd()*26-13,rnd()*.45,'#c5885935')
 for(let r of [1.6,5.9,6.08,10.4,13.1]){ctx.strokeStyle='#ffebc39c';ctx.lineWidth=r===6.08?.045:.12;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke()}
 for(let i=0;i<48;i++){ctx.rotate(tau/48);ctx.fillStyle='#ffe5bb88';ctx.fillRect(-.05,10.4,.1,i%4?.26:.65)}
 for(let i=0;i<75000;i++)disk(rnd()*146-73,rnd()*134-105,rnd()*.073,rnd()<.5?'#ffefc955':'#451f1f39')
 ctx.restore()
 const texturePixels=ctx.getImageData(0,0,1536,1536)
 for(let i=0;i<texturePixels.data.length;i+=4){
 let s=(rnd()-.5)*15
 for(let k=0;k<3;k++)texturePixels.data[i+k]+=s
 }
 ctx.putImageData(texturePixels,0,0)
 let map=new THREE.CanvasTexture(tile);map.anisotropy=8;map.colorSpace=THREE.SRGBColorSpace
 let floor=new THREE.Mesh(new THREE.PlaneGeometry(192,192),new THREE.MeshLambertMaterial({map}));floor.rotation.x=-Math.PI/2;floor.position.z=-40;floor.receiveShadow=true;group.add(floor)
 function tree(x,z,h,fall=false){
  let type= Math.abs(x)>49||z<-80?2:1+(woods.town.length%3)
  if(z===-6.27)type=x>0?3:1
  if(z===7.68)type=1
  woods.town.push({type,x,z,h,fall,ry:(x*7+z)*.8})
  for(let j=0;j<169;j++)rnd()
  if(h>5)town.coll.c.push({x,z,r:h*.04})
 }
 const lawn=new THREE.Mesh(new THREE.PlaneGeometry(660,380),new THREE.MeshLambertMaterial({color:0x90af63}))
 lawn.position.set(114,-.07,-18);lawn.rotation.x=-Math.PI/2;lawn.receiveShadow=true;group.add(lawn)
 for(let side of [-1,1]){
  for(let j=0;j<7;j++){
   const x=side*(11+7*j)
   box(0xc99469,x,3.25,22,7.04,6.5,1.3);box(teal,x,6.64,22,7.2,.54,2);box(beam,x+3.3,3.35,22,.25,6.7,1.66)
   block(x,22,3.5,.65,6.8,'سور القرية')
   for(let y of [1,5.9])box(beam,x,y,22,7.04,.2,1.5)
  }
  const x=side*7
  box(red,x,5.4,22,1.45,10.8,2.25);block(x,22,.8,1.1,11,'البوابة')
  for(let y of [.65,8.8,9.7])box(dark,x,y,22,1.65,.6,2.46)
  for(let j=0;j<11;j++)box(j%2?0x437d66:0x39715f,x-side*j*.29,4.25,23+j*.48,.556,8.5,.58,-side*.54)
  block(x-side*1.44,25.3,1.75,2.63,8.5,'مصراع البوابة')
  for(let y of [.55,7.99,4.25])box(beam,x-side*1.45,y,25.4,.7,.32,6,-side*.54)
  for(let j of [-1,1]){let q=x+1.52*j;rod(q,9.6,23.2,q,8.5,23.2,.04,dark);put(GB.sph,0xea4226,q,8.1,23.2,.44,.68,.44);cyl(beam,q,7.44,23.2,.27,.13)}
  flag(side*9.4,24,7)
  for(let j=0;j<34;j++)tree(side*(12+rnd()*90),38+rnd()*60,5+9*rnd(),j%9===0)
  for(let j=0;j<25;j++)tree(side*(92+10*rnd()),-113+j*6,10+rnd()*5)
  for(let j=0;j<15;j++)tree(side*(5+7*j),-112,10+rnd()*4)
 }
 for(let [y,w,h,d,c] of [[9.5,19,1,2.5,beam],[10.4,21,.88,3.1,red],[11,23,.35,4,dark],[11.6,21,.93,3.4,teal],[12.14,20,.3,2,beam]])box(c,0,y,22,w,h,d)
 for(let side of [-1,1])for(let j=0;j<4;j++)box(teal,side*(10+j*.6),11.66+j*j*.085,22,1,.58,4)
 box(0xe1ad54,0,9.98,23.78,3.7,2.4,.3);box(0x51262a,0,9.98,24,3.46,2.18,.22)
 let plate=document.createElement('canvas');plate.width=384;plate.height=240;let pc=plate.getContext('2d');pc.strokeStyle='#ffdf91';pc.lineWidth=13;pc.lineCap='round';pc.beginPath();pc.moveTo(182,112);pc.bezierCurveTo(209,74,253,165,184,163);pc.bezierCurveTo(105,160,117,50,191,50);pc.lineTo(282,26);pc.lineTo(252,82);pc.bezierCurveTo(309,184,200,219,80,178);pc.lineTo(130,113);pc.stroke()
 const crest=new THREE.Mesh(new THREE.PlaneGeometry(3.38,2.16),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(plate),transparent:true}));crest.position.set(0,9.98,24.15);group.add(crest)
 box(0xc69966,0,-.065,77,10,.1,44);box(0xc69966,117,-.065,0,44,.1,8)
 for(let j=0;j<18;j++){tree(-10+20*(j%2),32+Math.floor(j/2)*7,7+rnd()*4,j%4===0)}
 function flag(x,z,h,a=0){
  rod(x,0,z,x,h,z,.065,beam);box(beam,x,h-.09,z,1.55,.069,.08,a)
  box(red,x,h-1.32,z,1.16,2.35,.049,a)
  for(let j=0;j<4;j++)box(cream,x,h-1.26+(j===0?.36:j===2?-.36:0),z+.04,.52,.066,.06,a,0,(j%2?1:-1)*.785)
  box(cream,x,h-2.31,z,1.17,.055,.07,a)
 }
 const roofs=[0xb53b31,0xb8432a,0x327380,0x26616d,0x607980,0xa14d39]
 function hall(x,z,w,d,stories,c,name,angle=0){
  const H=stories*2.82,ca=cos(angle),sa=sin(angle)
  const b=(color,X,y,Z,W,H,D,ax=0)=>box(color,x+X*ca+Z*sa,y,z-X*sa+Z*ca,W,H,D,angle,ax)
  b(pick([clay,0xf1cb91,0xf4d7a1,0xe5af80]),0,H/2,0,w,H,d)
  for(let k=0;k<stories;k++){
   let y=k*2.82
   b(beam,0,y+.22,0,w+.12,.39,d+.14);b(beam,0,y+2.68,0,w+.22,.24,d+.21)
   for(let side of [-1,1]){
    for(let u=-w/2;u<w/2+.1;u+=w/4)b(beam,u,y+1.47,side*d*.5,.15,2.72,.17)
    for(let i=-1;i<=1;i++){
     let u=i*w*.298,F=side*(d/2+.082)
     b(dark,u,y+1.38,F,w*.228,1.48,.08)
     b(pick([0xf3bf6b,0x638084,0xe8ae61,0x486073]),u,y+1.39,F+side*.05,w*.206,1.32,.055)
     for(let l=-1;l<=1;l++)b(beam,u+l*w*.055,y+1.38,F+side*.09,.054,1.43,.073)
     b(beam,u,y+1.48,F+side*.1,w*.228,.077,.075)
    }
    b(c,0,y+2.65,side*(d*.5+.25),w+.95,.135,1.34,side*.27)
    b(dark,0,y+2.46,side*(d*.5+.87),w+1,.125,.13)
    b(beam,side*w/2,y+1.38,0,.145,2.73,.19)
    b(0x493734,side*(w/2+.02),y+1.48,0,.12,1.18,d*.6)
    for(let j=-3;j<=3;j++)b(0x987053,side*(w/2+.09),y+1.48,j*d*.08,.072,1.21,.091)
   }
  }
  b(beam,0,1.08,d/2+.21,1.62,2.16,.21);b(dark,0,1,d/2+.34,1.36,2,.1)
  for(let l=-2;l<=2;l++)b(c,l*.4,2.05,d/2+.56,.37,.58,.072)
  b(c,0,H+.19,0,w+.96,.42,d+.98);b(dark,0,H-.012,0,w+1,.12,d+1)
  for(let i=-1;i<=1;i+=2)b(c,0,H+.47,i*(d*.5+.34),w+.93,.19,.2)
  for(let i=-w/2;i<=w/2;i+=.42)b(c,i,H+.414,0,.067,.058,d+.95)
  block(x,z,(Math.abs(ca)*w+Math.abs(sa)*d)/2+.19,(Math.abs(ca)*d+Math.abs(sa)*w)/2+.19,H+.42,name)
 }
 function tower(x,z,r,h,c,main=false){
  const levels=Math.round(h/2.88),wall=main?0xc34430:pick([0xedca92,0xf6d295,0xe8a877,0xf9d6a1])
  for(let j=0;j<levels;j++){
   let y=j*h/levels,hh=h/levels,q=r*(1-j*(main?.091:.032))
   cyl(wall,x,y+hh*.5,z,q,hh);cyl(beam,x,y+.17,z,q+.048,.29)
   put(eave,c,x,y+hh-.31,z,q+.68,.78,q+.68)
   cyl(dark,x,y+hh-.72,z,q+.69,.105)
   for(let i=0;i<16;i++){
    let a=tau*i/16
    box(i%3?0x3d4651:0xffd27b,x+q*sin(a),y+hh*.5,z+q*cos(a),q*.215,hh*.34,.13,a)
    box(beam,x+(q+.07)*sin(a),y+hh*.35,z+(q+.07)*cos(a),q*.253,.09,.19,a)
   }
  }
  let rad=r*(1-(levels-1)*(main?.091:.032))
  cyl(c,x,h+.11,z,rad+.28,.21)
  block(x,z,r,r,h+.215,main?'دار المجلس':'برج الحراسة',true)
  if(main){
   for(let u of [-1,1])for(let j=0;j<3;j++)put(GB.cone,cream,x+u*(2+j*.75),h+1.16,z,.39,3.84-j*.6,.39,0,0,-u*.22)
   for(let i=0;i<3;i++)rod(x,10,z+r-.8+i*.12,x,10,z+r-.69+i*.12,[2.05,1.85,1.62][i],[dark,cream,red][i])
   for(let j=0;j<7;j++){let a=tau*j/7;box(cream,x+.85*sin(a),10+.85*cos(a),z+r-.28,.25,1.06,.09,0,0,-a+.68)}
   box(beam,x,1.9,z+r,5,3.8,.8);box(dark,x,1.65,z+r+.44,3.88,3.3,.21)
  }
 }
 town.coreHomes=[];for(let row=0;row<6;row++)for(let side of [-1,1])for(let col=0;col<4;col++){
  const x=side*(10+col*12),z=-20-row*12
  if(row>=3&&col===0)continue
  let roof=pick(roofs)
  if(col===0||col===2&&row%2===0){town.coreHomes.push([x,z,10.4,-side*Math.PI/2]);block(x,z,4.1,5.15,5,'بيوت السوق')}else if((row+col)%3===2)tower(x,z,3.4+rnd(),6+col*1.46+rnd()*3,roof)
  else hall(x,z,7+rnd()*1.4,6+rnd()*1.6,1+Math.floor(rnd()*2)+Number(col>1)+Number(row>2),roof,row<2?'سوق الحرير':'حيّ الحرفيين',-side*Math.PI/2)
  if(rnd()>.35)tree(x+side*4.25,z+4.23,4.1+rnd()*3.84,rnd()>.76)
 }
 town.coreHomes.push([0,-68,32,0]);block(0,-68,15.8,12.45,15.4,'مجلس القرية')
 for(let i=0;i<15;i++){
  let x=(i-7)*6.5,H=9+8*rnd(),z=-86
  cyl(pick([0xf5c480,0xa39081,0xd99262]),x,H*.5,z,2.67,H)
  cyl(pick(roofs),x,H,z,2.95,.57)
  for(let j=1;j<4;j++)cyl(beam,x,H-2.5*j,z,2.74,.17)
  cyl(dark,x+.8,H+.72,z,.21,1.95)
  block(x,z,2.67,2.67,H+.29,'حي الخزانات',true)
 }
 for(let side of [-1,1]){
  for(let i=0;i<3;i++)hall(side*(25+11*i),2,8,8,i+1,pick(roofs),'حيّ السور')
  town.coreHomes.push([side*15,-2,12,-side*Math.PI/2]);block(side*15,-2,4.75,5.95,5.8,'دار الحرس')
  for(let j=0;j<3;j++){
   let z=-1+j*2.8,x=side*10.72
   for(let u of [-1,1])box(beam,x,.81,z+u*.8,.17,1.63,.14)
   for(let h of [.52,1.19])box(beam,x-.08,.5*h+.32,z,.22,.15,2.2)
   for(let l=-2;l<=2;l++){rod(x-side*.22,.1,z+l*.34,x,2.03,z+l*.34,.042,0xc1955f);put(GB.cone,0xb8cbd4,x,2.24,z+l*.34,.092,.45,.092)}
  }
  let x=side*12.82,z=-11
  for(let q of [-1,1])for(let u of [-1,1]){
   box(beam,x+q*1.48,4.46,z+u*1.48,.26,8.92,.26)
   rod(x-q*1.48,.28,z+u*1.48,x+q*1.48,5.94,z+u*1.48,.109,beam)
  }
  for(let y of [3.08,6.12,7.14])box(beam,x,y,z,3.85,.22,3.85)
  put(new THREE.CylinderGeometry(.43,3.5,1.53,4).rotateY(Math.PI/4),teal,x,9.43,z,1,1,1)
  block(x,z,1.72,1.72,10.19,'برج الرماة')
  for(let j=0;j<5;j++)flag(side*6.42,-12-j*10,4.6)
  for(let j=0;j<7;j++){
   const X=side*(4.9+j*.92)
   box(beam,X,.68,-12,.14,1.36,.14)
   if(j<6)for(let y of [.38,.99])box(0x926442,X+side*.46,y,-12,.99,.13,.12)
  }
  for(let i=0;i<3;i++){
   const zz=-22-i*12
   for(let n=-2;n<=2;n++)box(n%2?cream:pick(roofs),side*5.5,2.46,zz+n*.76,2.05,.12,.76,0,0,side*.21)
   box(beam,side*5.5,.54,zz,1.23,1.08,4)
   for(let j=0;j<17;j++)put(GB.ico,pick([0xb43227,0xf3911a,0x9bb937]),side*(5.27+rnd()*.54),1.11,zz+rnd()*3.8-1.9,.16,.18,.16)
   block(side*5.5,zz,.61,2,2.62,'أكشاك السوق')
  }
  for(let j=0;j<5;j++)tree(side*(6.1+2.28*j),10+2*rnd(),6+4*rnd(),j===2)
  tree(side*9.52,-6.27,6.73);tree(side*5.9,-47,7.6,true)
  for(let j=0;j<7;j++)tree(side*(11+5*j),-85,6+4*rnd())
 }
 // Red festival gates, suspended lanterns, residence district
 for(let z of [-51]){
  for(let side of [-1,1]){cyl(red,side*4.23,2.63,z,.203,5.26);cyl(dark,side*4.23,.51,z,.26,1)}
  box(red,0,4.23,z,10.24,.21,.28);box(beam,0,5.18,z,11,.33,.61);box(red,0,4.74,z,.77,.95,.39)
  for(let i=-5;i<=5;i++){
   let x=i*.74,y=3.8+.014*x*x
   rod(x,4.28,z,x,y,z,.018,dark);put(GB.sph,i%2?red:cream,x,y,z,.17,.255,.17)
  }
 }
 for(let z of [-29,-43,-56])for(let j=-11;j<12;j++){
  const x=j*.62,y=4.21+x*x*.023
  rod(x,y,z,x+.62,4.21+(x+.62)**2*.023,z,.021,dark)
  if(j%2===0)put(GB.sph,red,x,y-.23,z,.19,.281,.19)
 }
 for(let side of [-1,1]){
 for(let i=0;i<9;i++){
  let x=side*(13.6+i*4.3),z=13.8
  cyl(beam,x,1.23,z,.12,2.47)
  for(let y of [.4,1.54])box(0x936344,x+side*2.15,y,z,4.38,.16,.14)
 }
 for(let j=0;j<3;j++){
   const x=side*3.9,z=-19.3-12*j
   cyl(0x4b332b,x,1.46,z,.079,2.92)
   put(GB.sph,0xf35424,x,2.66,z,.29,.42,.29)
   cyl(beam,x,3.02,z,.194,.145);cyl(beam,x,2.27,z,.164,.12)
 }
 }
 for(let i=0;i<270;i++){
  let a=rnd()*tau,r=11.6+rnd()*5.8,x=r*cos(a),z=r*sin(a);if(Math.abs(x)<5)continue
  put(GB.ico,pick([0x83a243,0xbdc64e,0x748932]),x,.08,z,.12,.12+rnd()*.36,.11)
 }
 put(leafGeo,0x826f60,-5.6,.044,7.64,1.22,.55,.96,.2)
 // The belt of trees and lower terraces hides the map seam.
 for(let side of [-1,1]){
 for(let i=0;i<36;i++){
 const x=side*(8+i*3.65)
 tree(x,-98-rnd()*12,6+rnd()*11,i%4===0)
 if(i%3===0)tree(x,-127-rnd()*13,17+12*rnd(),false)
 }
 for(let i=0;i<16;i++){
 const x=side*(64+7*i),z=-148-rnd()*46
 put(GB.ico,pick([0x72765e,0x71655a,0x8c795f]),x,-7,z-85,32,19+rnd()*21,32,rnd())
 }
 for(let i=0;i<9;i++){
 let z=-16-i*4.6,x=side*5.1
 cyl(beam,x,1.78,z,.075,3.56);box(beam,x-side*.24,3.49,z,.71,.085,.11)
 put(GB.sph,0xff8037,x-side*.45,3.05,z,.24,.36,.24);cyl(dark,x-side*.45,2.74,z,.139,.08)
 }
 }
 autumn(group)
 tree(-5.6,7.68,8.82)
 // فسحة بدون أشجار قدام أبواب المكاتب المستقلة
 const clear=t=>!Object.values(OFFICES).some(D=>{if(!D.hut)return false;const r=D.turn||0,x=t.x-D.door[0],z=t.z-D.door[1],f=x*Math.sin(r)+z*Math.cos(r);return f>-D.hut[1]-1&&f<8.5&&Math.abs(x*Math.cos(r)-z*Math.sin(r))<4})
 world.build(group,{box,cyl,rod,put,GB,batches,tree,solid:(x,z,r)=>town.coll.c.push({x,z,r,keep:1})})
 const free=t=>t.keep||clear(t)&&world.clear(t)
 woods.town=woods.town.filter(free);town.coll.c=town.coll.c.filter(free);folk.build(group,town.coll.c);scatterTrees(group,woods.town)
 const mat=new THREE.MeshLambertMaterial()
 for(let [g,ls] of batches){
  const m=new THREE.InstancedMesh(g,mat,ls.length);m.userData.city=1
  ls.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)})
  m.receiveShadow=true;m.castShadow=true;m.computeBoundingSphere();group.add(m);lite.adopt(m)
 }
 initLeaf(group);
 for(const [x,z] of [[0,-9],[14.78,-2],[-12.82,-11],[10,-20],[-22,-32],[0,-52],[0,-68]]){
  const m=new THREE.Group(),coin=new THREE.Mesh(new THREE.OctahedronGeometry(.34),new THREE.MeshStandardMaterial({color:0xffcd53,emissive:0xff6900,emissiveIntensity:.61}))
  m.add(coin,new THREE.Mesh(new THREE.TorusGeometry(.48,.023,6,29),new THREE.MeshBasicMaterial({color:0xffee96})))
  m.position.set(x,townFloor(x,z)+1.15,z);group.add(m);town.tokens.push(m)
 }
}
function townFloor(x,z){
 if(offices.on)return 0
 let h=terrainY(x,z)
 if(z<-96&&x<110&&lf.heightside){
  const hill=lf.heightside
  const y=terrainY(125+(x-hill.position.x)*54/hill.scale.x,181+(z-hill.position.z)*54/hill.scale.z)
  h=Math.max(0,(y-16.76)*hill.scale.y/54+hill.position.y)
 }
 for(let o of town.blocks)if(o.round?Math.hypot(x-o.x,z-o.z)<o.w+.14:Math.abs(x-o.x)<o.w+.1&&Math.abs(z-o.z)<o.d+.1)h=Math.max(h,o.h)
 return h
}
function townWalk(){
 if(offices.on){offices.walk(G.pos);if(!G.air)G.y=0;return}
 let p=G.pos
 p.x=THREE.MathUtils.clamp(p.x,-153,360);p.z=THREE.MathUtils.clamp(p.z,p.x<85&&p.x>-148?-292:-125,99)
 for(let o of town.blocks){
  if(G.y>=o.h-.18)continue
  const x=p.x-o.x,z=p.z-o.z,dx=o.w+.34-Math.abs(x),dz=o.d+.34-Math.abs(z)
  if(dx<=0||dz<=0)continue
  if(o.round){let r=Math.hypot(x,z)||.01;if(r<o.w+.34){p.x=o.x+(x||.001)/r*(o.w+.34);p.z=o.z+z/r*(o.w+.34)}}
  else if(dx<dz)p.x+=(x<0?-1:1)*dx;else p.z+=(z<0?-1:1)*dz
 }
 const h=townFloor(p.x,p.z)
 if(!G.air&&G.y>h+.19){G.air=true;G.vy=0;town.airStep=0}
 if(!G.air)G.y=h
}
function climb(){
 if(offices.on)return
 if(!town.on||G.lock||G.atk||G.ko||vortex||G.duel)return
 let look=moveInput();if(look.lengthSq()<.01)look.copy(controls.target).sub(camera.position).setY(0)
 look.normalize()
 let best,score=18
 for(let o of town.blocks){
  let to=xyz(o.x-G.pos.x,0,o.z-G.pos.z),d=to.length(),dot=to.normalize().dot(look)
  if(o.name==='أكشاك السوق'||dot<.16||d<1.5||d>o.w+10||d+(1-dot)*9>=score)continue
  best=o;score=d+(1-dot)*9
 }
 if(!best)return toast('واجه سطح مبنى قريب ثم اضغط للصعود')
 town.leap={a:G.pos.clone(),y:G.y,o:best,t:0}
 G.lock=1;G.heading=Math.atan2(best.x-G.pos.x,best.z-G.pos.z);G.vel.set(0,0,0);G.air=false;G.vy=0
 playOn(hero,G,'jump',{once:true,ts:.73,from:.41,fade:.14});sfx('wind')
}
function townTick(dt){
 if(offices.on){offices.tick(G.pos,T,G.y);const n=offices.near;lf.near=n;$('nearL').textContent=n?'R  •  '+offices.text()+'  △':'';$('townName').textContent=OFFICES[offices.on].label;$('tdist').textContent='';G.lock=W.dlg?1:0;return}
 town.wind?.();leafHUD();
 const p=G.pos,l=town.leap
 if(l){
  const t=Math.min(1,l.t+=dt/1.05),w=sat(t,.14,1)
  p.lerpVectors(l.a,xyz(l.o.x,0,l.o.z),w)
  G.y=l.y+(l.o.h-l.y)*sat(t,0,.57)+Math.sin(t*Math.PI)*3.1
  if(t===1){town.leap=null;G.lock=0;G.loco='';G.y=l.o.h;sfx('land');town.airStep=0}
 }
 if(!opening)folk.tick(Math.min(dt,.1),T,p,G.y,world.t,world.u.grade.value.y,lite.on?lite.eye:camera);if(lite.on)lite.update()
 world.tick(dt,p,G.y,T,town.g.visible&&!vortex&&!opening)
 town.mural.position.copy(p);town.mural.position.y=0
 for(let [j,n] of town.folks.entries()){
  const a=T*.32+j*3.87;n.body.position.set(n.x+.45*Math.sin(a),.035*Math.abs(Math.sin(T*5+j)),n.z+4.9*Math.sin(a))
  n.body.rotation.y=Math.cos(a)>0?0:Math.PI
  n.legs[0].rotation.x=.46*Math.sin(T*5+j);n.legs[1].rotation.x=-n.legs[0].rotation.x
 }
 for(let m of town.tokens){
  m.rotation.y=T*1.95;m.scale.setScalar(town.sitting?0:Math.max(.01,1-sat(p.distanceTo(m.position),20,31)))
  if(m.visible&&Math.hypot(m.position.x-p.x,m.position.z-p.z)<1.38&&Math.abs(m.position.y-G.y-1)<1.45){
    m.visible=false;earn(12);sfx('charge');burst(m.position,30,0xffce55,3,.7)
    if(town.tokens.every(o=>!o.visible)){G.hp=G.max;G.en=100;banner('حارس القمم السبع','جمعت كل الأختام واستعدت الطاقة','gold')}
  }
 }
 const dist=m=>Math.hypot(m.position.x-p.x,m.position.z-p.z)
 const left=town.tokens.filter(m=>m.visible).sort((a,b)=>dist(a)-dist(b)),next=left[0]
 const name=G.y>2?'فوق الأسطح':p.z<-52?'دار المجلس':p.z<-14?'سوق الحرير':Math.abs(p.x)>10?'الثكنات':'ساحة الحرس'
 $('townName').textContent=(p.z<-96&&p.x<110?'حيّ الجبل':p.x<-51&&p.z<-64?'درب الصخر':p.x<-54?'الحي الغربي':p.x>115?'الحي القديم':p.z>22?'بوابة الورق':Math.abs(p.x)>54?'حي النهر':name)+'  ·  '+AR(7-left.length)+' / ٧'
 if(next){
  const a=Math.atan2(next.position.x-p.x,next.position.z-p.z)-Math.atan2(controls.target.x-camera.position.x,controls.target.z-camera.position.z)
  $('needle').style.transform='rotate('+(-a)+'rad)'
  $('tdist').textContent='الختم  '+AR(Math.round(dist(next)))+' م '+(next.position.y-G.y>2?' ↑':'')
 }else $('tdist').textContent='اكتملت الأختام'
 const aim=world.goal(p)
 if(aim){
  const a=Math.atan2(aim.p.x-p.x,aim.p.z-p.z)-Math.atan2(controls.target.x-camera.position.x,controls.target.z-camera.position.z)
  $('needle').style.transform='rotate('+(-a)+'rad)';$('tdist').textContent='المهمة  '+AR(Math.round(aim.d))+' م '+(aim.p.y-G.y>2?' ↑':'')
 }
}
function seated(dt){
 if(moveInput().lengthSq()>.01)town.stand=true
 if(town.stand)town.sitting=Math.max(0,town.sitting-dt*1.44)
 let w=sat(town.sitting,0,1)
 const b=hero.bones
 G.pos.z=5.26+.92*w;hero.root.position.copy(G.pos);hero.root.rotation.y=Math.PI+.13
 hero.mixer.update(dt)
 b.Hips.position.y-=w*.227;hero.root.updateMatrixWorld(true)
 const P=(x,y,z)=>hero.root.localToWorld(xyz(x,y,z))
 rotateWorld(b.Spine1,xyz(-1,0,0),.19*w)
 for(const [key,sg] of [['Right',-1],['Left',1]]){
  joint(b[key+'UpLeg'],b[key+'Leg'],b[key+'Foot'],P(sg*.158,.058,sg===1?.314:.187),xyz(-sg*.31,1,-.38),w)
  const knee=wp(b[key+'Leg'])
  joint(b[key+'Arm'],b[key+'ForeArm'],b[key+'Hand'],knee.add(xyz(.03,.012,-.057)),xyz(-sg,.1,.34),w)
 }
 controls.target.set(.155,2.23,1.35).lerp(G.pos.clone().setY(1.26),1-w)
 camera.position.set(.99,2.16,10.66).lerp(G.pos.clone().add(xyz(0,1.98,5.4)),1-w)
 if(!town.sitting){
  document.body.classList.remove('seated');G.lock=0;controls.enabled=true;G.lastCam.copy(G.pos);G.loco=''
  toast('قفزتان بالمسافة أو ✕  •  واجه مبنى واضغط E أو R3 للصعود')
 }
}
// غروب ذهبي: شمس واطية دافئة، وظل بنفسجي ناعم
const SUN=xyz(-19,13.5,13)
function townLight(){
 town.g.visible=true;dummies.forEach(d=>d.g.visible=true)
 COLS=town.coll;scene.fog=new THREE.FogExp2(0xf2b48c,.0036)
 hemi.color.set(0xffdcc0);hemi.groundColor.set(0x77608c);hemi.intensity=1.42;key.color.set(0xffb066);key.intensity=3.1;rimL.color.set(0x9a9cff);rimL.intensity=.62;bloom.strength=.22
 key.shadow.radius=3.5
 Object.assign(key.shadow.camera,{left:-17,right:17,top:17,bottom:-17,far:69});key.shadow.camera.updateProjectionMatrix();world.light()
}
const world=initOpenWorld({scene,SUN,hemi,key,rimL,bloom,town,wallet:()=>wallet(),persist,earn:n=>earn(n),toast,banner,burst,sfx,AR,floor:townFloor,$,skipped:()=>folk.fresh=true,visit:k=>visit(k)})
const folk=initFolk({lite,W,openDlg,closeDlg(){W.dlg=null;$('dlg').hidden=true},side:()=>wallet().side})
const offices=initOffices({quest:k=>world.quest(k),scene,town,figure,relax,loadL,labelL,openDlg,W,hemi,key,rimL,bloom,townLight,VR:VR_MODE,
 place(x,z,coll,face=Math.PI){
  COLS=coll||town.coll;if(coll)dummies.forEach(d=>d.g.visible=false)
  G.pos.set(x,0,z);G.y=0;town.elev=0;G.air=false;G.vel.set(0,0,0);G.heading=face;document.body.classList.toggle('office',!!coll);G.vy=0;G.atk=null;G.queue=null;G.loco='';G.lock=0
  hero.root.position.copy(G.pos);controls.maxDistance=coll?3.4:12;camBehind()
  if(coll){camera.position.set(x+.75,1.9,z+2.35);controls.target.set(x,1.28,z)}
 }})
function enterTown(){
 if(!hero)return
 enterArena();buildTown();town.on=town.g.visible=true
 Object.assign(town,{stand:false,sitting:0,airStep:0,elev:0,leap:null})
 G.on=true;G.lock=0;G.vel.set(0,0,0);G.heading=Math.PI;G.pos.set(0,0,47);G.lastCam.copy(G.pos);G.bound=405;G.bc.set(0,0,-36);G.stun=0;G.cd=0;G.ko=false;G.block=false;G.spin=0
 G.str='';G.dive=false;controls.enabled=true
 $('toast').classList.remove('show')
 document.body.classList.add('town');$('res').hidden=true
 ARENA_OBJS.forEach(m=>m.visible=false);scene.children[0].visible=false
 townLight()
 camera.fov=55;controls.minDistance=1.6;controls.maxDistance=12;resize()
 dummies.forEach((d,i)=>{let x=(i%2?1:-1)*(i<2?4.46:7.36),z=[-3,-3,2,2,-5,-5][i];placeDummy(d,x,z,0,2)})
 townTick(0);camBehind();camera.position.y=1.52;controls.target.y=1.28;controls.update();leafHUD()
}
function quitTown(){
 if(!town.on)return
 offices.leaveQuiet()
 town.on=town.g.visible=false;town.leap=null;town.sitting=0;G.lock=0;controls.enabled=true
 document.body.classList.remove('town','seated');ARENA_OBJS.forEach(m=>m.visible=true);scene.children[0].visible=true
 rimL.color.set(0x8fb6ff);key.shadow.radius=1;scene.fog=ARENA_FOG;COLS=ACOL;hemi.intensity=.9;hemi.color.set(0xffc9a8);hemi.groundColor.set(0x3a2a40);key.color.set(0xffd2a0);key.intensity=2.6;rimL.intensity=2.2;bloom.strength=.45
 Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,far:20});key.shadow.camera.updateProjectionMatrix()
}
$('rise').onclick=()=>town.stand=true
$('upward').onclick=climb
$('homeTown').onclick=()=>{if(!G.lock&&!G.duel&&!G.atk)enterTown()}
$('cityBtn').onclick=enterTown

// Tree numbers match the supplied archive names; number 2 is the forest tree.
const woods={templates:{},sets:[],town:[],wind:{value:0}}
async function plantAssets(){
 const temp=new GLTFLoader()
 for(let lv of [2,1,0]){
  await Promise.all([1,2,3].map(async type=>{
   let name=type*10+lv
   const model=await temp.loadAsync(typeof TREES==='undefined'?'grove/'+name+'.glb':TREES[name])
   const branch=model.scene,parts=[];branch.updateMatrixWorld(true)
   const bounds=new THREE.Box3().setFromObject(branch,true), height=bounds.max.y-bounds.min.y
   let xmin=1e10,xmax=-1e10,zmin=1e10,zmax=-1e10
   branch.traverse(o=>{
     if(!o.isMesh)return
     const geo=o.geometry.clone().applyMatrix4(o.matrixWorld),src=o.material
     const leaves=/leav|cluster/i.test(src.name)
     const mat=new THREE.MeshLambertMaterial({map:src.map,side:THREE.DoubleSide,color:leaves?0xfffdea:0xf7e2c8,alphaTest:leaves?.39:0})
     if(leaves){mat.emissiveMap=src.map;mat.emissive.setRGB(.52,.67,.41);mat.color.setRGB(1.55,1.7,1.23);mat.alphaTest=.27}
     if(!leaves){
       const p=geo.attributes.position
       for(let j=0;j<p.count;j++)if(p.getY(j)<bounds.min.y+.037*height){
         xmin=Math.min(xmin,p.getX(j));xmax=Math.max(xmax,p.getX(j));zmin=Math.min(zmin,p.getZ(j));zmax=Math.max(zmax,p.getZ(j))
       }
     }else{
       mat.onBeforeCompile=sh=>{
         sh.uniforms.breeze=woods.wind
         sh.vertexShader='uniform float breeze;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
         float gust=sin(breeze*1.53+position.y*3.4+position.x*2.);
         transformed.x+=position.y*position.y*gust*.014;
         transformed.z+=sin(breeze*1.24+position.x*8.)*position.y*.007;`)
       }
       mat.customProgramCacheKey=()=>'softBreeze'
     }
     parts.push({geo,mat,leaves})
   })
   for(const {geo} of parts)geo.translate(-(xmin+xmax)/2,-bounds.min.y,-(zmin+zmax)/2).scale(1/height,1/height,1/height)
   if(lite.on)for(const {mat} of parts)await lite.shrink(mat.map,512)
   woods.templates[name]=parts
  }))
 }
}
function scatterTrees(parent,plants){
 const batches=new Map()
 if(lite.on)for(let type=1;type<=3;type++)woods.templates[type*10+3]??=lite.billboard(woods.templates[type*10],type)
 for(let type=1;type<=3;type++)for(let level=0;level<(lite.on?4:3);level++){
   const name=type*10+level
   const members=woods.templates[name].map(({geo,mat,leaves})=>{
    const inst=new THREE.InstancedMesh(geo,mat,plants.length)
    inst.count=0;inst.frustumCulled=false;inst.receiveShadow=true;inst.castShadow=level!==2
    inst.name='Tree'+name;parent.add(inst);return {inst,leaves}
   })
   batches.set(name,members)
 }
 for(let p of plants){
  const s=p.h;const sy=.9+.16*(.5+.5*Math.sin(p.z))
  p.matrix=new THREE.Matrix4().compose(xyz(p.x,-.064,p.z),new THREE.Quaternion().setFromAxisAngle(xyz(0,1,0),p.ry),xyz(s*sy,s,s*sy))
  p.tint=new THREE.Color(p.fall?0xffad62:p.x%3>1?0xedffa9:0xffffff)
 }
 woods.sets.push({parent,plants,batches,prev:xyz(9999,0,0)})
}
const leafFrustum=new THREE.Frustum(),leafProj=new THREE.Matrix4(),leafBound=new THREE.Sphere()
function updateWoods(){
 woods.wind.value=T
 camera.updateMatrixWorld();leafFrustum.setFromProjectionMatrix(leafProj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
 for(let batch of woods.sets){
  if(!batch.parent.visible||lite.on&&!lite.turned(batch))continue
  const {plants,batches}=batch
  for(let ls of batches.values())for(let {inst} of ls)inst.count=0
  for(let p of plants){
   const d=lite.on?lite.dist(p.x,p.z):Math.hypot(camera.position.x-p.x,camera.position.z-p.z)
   if(d>(p.z<-95?184:116)||d<1.22&&camera.position.y>p.h*.32)continue
   leafBound.center.set(p.x,p.h*.53,p.z);leafBound.radius=p.h*.92
   if(lite.on?!lite.sees(p.x,p.z,p.h*.6):d>18&&!leafFrustum.intersectsSphere(leafBound))continue
   let k=lite.on?(d<7*lite.k?0:d<15*lite.k?1:d<32*lite.k?2:3):d<15?0:d<33?1:2
   for(let {inst,leaves} of batches.get(10*p.type+k)){
    inst.setMatrixAt(inst.count,p.matrix);if(leaves)inst.setColorAt(inst.count,p.tint);inst.count++
   }
  }
  for(let ls of batches.values())for(let {inst} of ls){
    inst.visible=inst.count>0
    if(inst.visible){inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true}
  }
 }
}

const lf={busy:false,actors:[],fx:[],cd:[0,0],loads:{},city:new Float32Array(512*512),battle:null,direct:false}
const wallet=()=>S.leaf??={cash:0,blade:0,owns:[0],flags:{}}
const stops={
 deku:[-2.9,-15,'ميدوريا','تحدّي ديكو',180],
 itachi:[3.2,-28,'إيتاتشي','نزال النار',240],
 kurama:[2.5,-37,'كوراما','مواجهة الوحش',350],
 naruto:[-2.6,14,'ناروتو','سجل المهام',0],
 sasuke:[3.1,7,'ساسكي','تدريب عند النهر',90],
 shop:[-3.45,-22,'سوق السيوف','شراء وتجهيز',0],
 shadow:[-3.2,-43,'اختبار التشونين','مواجهة مقاتل الظل',130],
 momo:[3.1,-52,'موموشيكي','زعيم المدرّجات',220],
 moon:[-3.3,-52,'مادارا','قمر الدم',450],
 east:[76,0,'حي النهر','طريق البلدة القديمة',0],
 old:[241,25,'البلدة القديمة','جولة فوق الأسطح',0],
 gate:[0,47,'البوابة الكبرى','بداية الطريق',0],
 ...Object.fromEntries(Object.entries(OFFICES).map(([k,o])=>[k,[...o.door,o.label,'ادخل المكتب',0]]))
}
const pathL=['naruto','sasuke','shadow','momo','moon']
function goalL(){return pathL.find(k=>!wallet().flags[k])}
function earn(n){wallet().cash+=n;lf.last=n;persist();toast('+'+AR(n)+' ريو   •   الرصيد '+AR(wallet().cash))}
function prize(){let k=L.active?'moon':lf.battle;if(k)wallet().flags[k]=true;earn(k?(stops[k]?.[4]??(k==='neon'?180:100)):R.boss?200:65)}
function loadL(k){return lf.loads[k]??=new GLTFLoader().loadAsync(typeof EXTRA==='undefined'?'leaf/'+k+'.glb':EXTRA[k]).then(async g=>{if(k!=='village'&&k!=='house')await lite.trim(k,g);return lite.slim(g,{swap:k!=='gojo'})})}
function figure(k,asset,height){
 let g=SkeletonUtils.clone(asset.scene),a=new THREE.Group()
 if(k==='momo'){
 let baked=new THREE.Group();g.updateMatrixWorld(true)
 g.traverse(o=>{if(o.isMesh&&!['Object_6','Object_8','Object_10'].includes(o.name)){
 let geo=o.geometry.clone(),p=xyz(),pos=geo.attributes.position
 for(let i=0;i<pos.count;i++){o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);pos.setXYZ(i,p.x,-p.y,-p.z)}
 geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere()
 baked.add(new THREE.Mesh(geo,o.material))
 }})
 g=baked
 }
 a.add(g);g.updateMatrixWorld(true)
 if(k==='sasuke'){
 let o=g.getObjectByName('Object_4');if(o)o.position.copy(o.parent.worldToLocal(wp(o).add(xyz(-.55,0,-.29))))
 }
 
 let b=new THREE.Box3().setFromObject(g,true),c=b.getCenter(xyz()),v=b.getSize(xyz())
 g.position.sub(xyz(c.x,b.min.y,c.z));a.scale.setScalar(height/(k==='house'||k==='six'||k==='shureken'?Math.max(v.x,v.y,v.z):v.y))
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false}})
 return a
}
function labelL(textL){
 let c=document.createElement('canvas');c.width=512;c.height=104;let ctx=c.getContext('2d')
 ctx.fillStyle='#121f2bea';ctx.beginPath();ctx.roundRect(4,2,504,88,28);ctx.fill()
 ctx.fillStyle='#ffd589';ctx.font='bold 48px Arial';ctx.textAlign='center';ctx.fillText(textL,256,62,463)
 ctx.beginPath();ctx.moveTo(241,88);ctx.lineTo(271,88);ctx.lineTo(256,104);ctx.fill()
 let m=new THREE.CanvasTexture(c);m.colorSpace=THREE.SRGBColorSpace
 let tag=new THREE.Sprite(new THREE.SpriteMaterial({map:m,depthWrite:false,toneMapped:false}));tag.scale.set(2.62,.53,1);return tag
}
function terrainY(x,z){let i=Math.round((x-117)*2),j=Math.round((z+143)*2);return i<0||i>=512||j<0||j>=512?0:lf.city[i+j*512]}
function heights(g){
 g.updateMatrixWorld(true)
 g.traverse(o=>{if(!o.isMesh)return
 const p=o.geometry.attributes.position,index=o.geometry.index?.array,vs=[]
 for(let i=0;i<p.count;i++){let v=xyz().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);vs.push([(v.x-117)*2,(v.z+143)*2,v.y])}
 for(let i=0;i<(index?.length??p.count);i+=3){
 let [x,z,y]=vs[index?index[i]:i],[u,v,h]=vs[index?index[i+1]:i+1],[a,b,c]=vs[index?index[i+2]:i+2],d=(v-b)*(x-a)+(a-u)*(z-b)
 if(Math.abs(d)<.0001)continue
 for(let j=Math.max(0,Math.ceil(Math.min(z,v,b)));j<=Math.min(511,Math.max(z,v,b));j++)
 for(let l=Math.max(0,Math.ceil(Math.min(x,u,a)));l<=Math.min(511,Math.max(x,u,a));l++){
 let f=((v-b)*(l-a)+(a-u)*(j-b))/d,t=((b-z)*(l-a)+(x-a)*(j-b))/d
 if(f>=-1e-5&&t>=-1e-5&&f+t<=1.00001)lf.city[j*512+l]=Math.max(lf.city[j*512+l],f*y+t*h+(1-f-t)*c+.025)
 }
 }
 })
}
function relax(k,m){
 if(k==='deku'||k==='itachi'){
 m.traverse(o=>{if(o.isBone&&['L_arm','R_arm','bone_LeftArm','bone_RightArm'].includes(o.name)){let q=o.parent.getWorldQuaternion(new THREE.Quaternion());o.quaternion.premultiply(q.clone().invert().multiply(new THREE.Quaternion().setFromAxisAngle(xyz(0,0,1),(o.name.startsWith('L')||o.name.includes('Left')?-1:1)*(k==='deku'?1.24:.4))).multiply(q))}})
 }
}
function initLeaf(group){
 for(let k of [...pathL,'shop','deku','itachi','kurama']){
 let [x,z,name]=stops[k],tag=labelL(name);group.add(tag);tag.position.set(x,2.54,z)
 const mark=new THREE.Mesh(new THREE.RingGeometry(.83,.925,44),new THREE.MeshBasicMaterial({color:k==='moon'?0xff5478:0xffda80,side:2}))
 mark.rotation.x=-Math.PI/2;mark.position.set(x,.045,z);group.add(mark)
 let info={k,x,z,tag,mark};lf.actors.push(info)
 if(k==='moon'||k==='kurama'){let gate=new THREE.Mesh(new THREE.TorusGeometry(1.26,.065,8,54),new THREE.MeshBasicMaterial({color:0xfc344c}));gate.position.set(x,1.34,z);group.add(gate);continue}
 if(k==='shop'||k==='kurama')continue
 loadL(k).then(asset=>{
 let m=figure(k,asset,k==='momo'?2.08:1.93);m.position.set(x,0,z);group.add(m);info.m=m
 relax(k,m)
 if(k==='shadow'){let mix=info.mix=new THREE.AnimationMixer(m);mix.clipAction(asset.animations.find(a=>a.name==='Idle')).play()}
 }).catch(console.error)
 }
 offices.gates(group,(k,D)=>{
 const mark=new THREE.Mesh(new THREE.RingGeometry(.83,.925,44),new THREE.MeshBasicMaterial({color:0xff9a4a,side:2})),tag=labelL(D.label)
 const r=D.turn||0,x=D.door[0]+1.1*Math.sin(r),z=D.door[1]+1.1*Math.cos(r)
 mark.rotation.x=-Math.PI/2;mark.position.set(x,.045,z);tag.position.set(D.door[0],4.1,D.door[1]);group.add(mark,tag);lf.actors.push({k,x,z,tag,mark})
 if(D.hut){const [w,d,h]=D.hut,o=-d/2-.2,q=Math.abs(Math.sin(r))>.5;town.blocks.push({x:D.door[0]+o*Math.sin(r),z:D.door[1]+o*Math.cos(r),w:(q?d:w)/2,d:(q?w:d)/2,h:h+.6,name:D.label})}
 })
 loadL('shadow').then(a=>{
 lf.patrols=[]
 for(let [x,z,walk] of [[-5.7,19,0],[5.7,19,0],[-2.1,-27,1],[2.1,-34,-1],[71,-20,1],[-74,-20,-1]]){
 const m=figure('shadow',a,1.78),mix=new THREE.AnimationMixer(m)
 let act=mix.clipAction(a.animations.find(t=>t.name===(walk?'Sneak_walk':'Idle')));act.play();act.time=Math.random()*act.getClip().duration
 m.position.set(x,0,z);group.add(m);lf.patrols.push({x,z,walk,m,mix})
 }
 })
 lf.village=loadL('village').then(a=>{let m=a.scene;m.scale.setScalar(54);m.position.set(125,16.76,181);group.add(m);heights(m);lite.trim('village',a);lf.district=m
 // Use the old town mesh a second time along the axis of the main street.
 const heightside=m.clone(true);heightside.name='Hokage Heights';heightside.scale.set(62,78,62)
 heightside.position.set(-158,23.9,6);group.add(heightside);lf.heightside=heightside
 const base=new THREE.Mesh(new THREE.PlaneGeometry(295,255),new THREE.MeshLambertMaterial({color:0x928659}))
 base.position.set(-27,-.12,-214);base.rotation.x=-Math.PI/2;group.add(base)
 
 let highest=0;for(let x=185;x<262;x+=1)for(let z=15;z<62;z+=1){
 let y=terrainY(x,z);if(y>highest&&y<28&&Math.abs(terrainY(x+1,z)-y)<.4&&Math.abs(terrainY(x-1,z)-y)<.4){highest=y;stops.old[0]=x;stops.old[1]=z}}
 folk.settle('old',stops.old[0],stops.old[1],townFloor,[['العم زاهر',1],['حليمة',2],['ماجد',0]])
 const top=[heightside.position.x+(stops.old[0]-125)*heightside.scale.x/54,heightside.position.z+(stops.old[1]-181)*heightside.scale.z/54]
 folk.settle('mountain',...top,townFloor,[['العم سعود',1],['سعاد',2],['مازن',0]])
 })
 lf.homes=loadL('house').then(a=>{
 a.scene.updateMatrixWorld(true)
 let mesh=a.scene.getObjectByName('Object_2'),geo=mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
 geo.computeBoundingBox()
 let b=geo.boundingBox,c=b.getCenter(xyz()),width=b.max.x-b.min.x
 geo.translate(-c.x,-b.min.y,-c.z)
 let houses=town.coreHomes.slice()
 for(let side of [-1,1])for(let x of side<0?[64,87,114,141]:[64,87])for(let z of [-98,-74,-50,-26,16,41]){
 houses.push([side*x,z,14,-side*Math.PI*.5]);town.blocks.push({x:side*x,z,w:5.4,d:6.8,h:6.71,name:'بيت حي النهر'})
 }
 let facades=lf.facades=new THREE.InstancedMesh(geo,new THREE.MeshLambertMaterial({map:mesh.material.map,side:2}),houses.length)
 houses.forEach(([x,z,w,r],i)=>facades.setMatrixAt(i,new THREE.Matrix4().compose(xyz(x,0,z),new THREE.Quaternion().setFromAxisAngle(xyz(0,1,0),r),xyz(w/width,w/width,w/width))))
 facades.castShadow=facades.receiveShadow=true;facades.frustumCulled=false;facades.userData.city=facades.userData.house=1;group.add(facades);lite.houses(facades)
 })
}
function leafHUD(){
 let p=G.pos,k=goalL(),w=wallet(),near=null,best=3.6,feet=[[G.pos.x,townFloor(G.pos.x,G.pos.z),G.pos.z]]
 $('coinsL').textContent=AR(w.cash)+' ريو'
 $('taskL').textContent=k?stops[k][2]+'  •  '+AR(Math.round(Math.hypot(stops[k][0]-p.x,stops[k][1]-p.z)))+' م':'اكتمل عهد المعلّم'
 for(let a of lf.actors){
 let d=Math.hypot(a.x-p.x,a.z-p.z);a.tag.visible=a.mark.visible=d<22
 if(d<best&&G.y<2){near=a.k;best=d}
 if(a.m){a.m.visible=d<lite.range(47)&&(!lite.on||d<(a.k==='shadow'?26:34)*lite.k&&lite.sees(a.x,a.z,2));if(a.m.visible&&lite.on)feet.push([a.x,0,a.z]);a.m.rotation.y=turnTo(a.m.rotation.y,Math.atan2(p.x-a.x,p.z-a.z),Math.min(1,(T-(a.t??T))*5));a.m.position.y=a.k==='momo'?.24*(1+Math.sin(T*2)):0
 a.m.scale.y=(a.h0??=a.m.scale.y)*(1+.003*Math.sin(T*2.7+a.x));a.mix?.update(Math.min(.06,T-(a.t??T)));a.t=T}
 }
 for(let {m,mix,x,z,walk} of lf.patrols||[]){
 m.visible=Math.hypot(p.x-x,p.z-z)<lite.range(31)&&(!lite.on||lite.sees(x,z,7))
 if(!m.visible)continue;if(lite.on)feet.push([x,0,m.position.z])
 m.position.z=z+walk*6*Math.sin(T*.35);m.rotation.y=walk?(walk*Math.cos(T*.35)>0?0:Math.PI):Math.atan2(p.x-x,p.z-z)
 mix.update(Math.min(.06,T-(m.userData.prevT??T)));m.userData.prevT=T
 }
 if(lite.on)lite.shades(offices.on?[]:feet)
 if(!near&&folk.near&&!W.dlg){near='folk';stops.folk=[folk.near.x,folk.near.z,folk.near.name,'كلّم '+folk.near.name,0]}
 lf.near=near;$('nearL').textContent=near?'R  •  '+stops[near][3]+'  △':''
}
function shut(){$('journal').querySelector('pre')?.remove();$('journal').hidden=true;controls.enabled=true;document.activeElement?.blur()}
function panel(title,desc,list){
 if(lf.busy||vortex||town.leap)return
 $('journal').scrollTop=0;for(let k in keys)keys[k]=false
 $('journal').hidden=false;controls.enabled=false;$('titleL').textContent=title+'    •    '+AR(wallet().cash)+' ريو';$('textL').textContent=desc
 let links=$('linksL');links.replaceChildren()
 for(let [name,note,fn] of list){let b=document.createElement('button'),s=document.createElement('small');b.textContent=name;s.textContent=note;b.append(s);b.onclick=()=>{shut();fn()};links.append(b)}
 links.querySelector('button')?.focus()
}
function book(){
 let w=wallet(),g=goalL()
 panel('رحلات قرية الورق',g?'المهمة التالية  ◂  '+stops[g][3]+'   •   اختر وجهتك للانتقال مباشرة':'أنهيت المهام الخمس. تقدر تعيد أي مواجهة وتكسب ريو.',
 [...Object.entries(stops).filter(([k])=>k!=="folk").map(([k,[x,z,n,s,r]])=>[(w.flags[k]?'✓  ':'')+n,s+(r?'  +'+AR(r)+' ريو':''),()=>visit(k)]),
 ['مدينة النيون المحرّمة','ساحة أسطورية • اختر خصمك',()=>setTimeout(neonMenu,0)],['وادي الصقور','معسكرات ومهمات إضافية',()=>enterWorld()],['سجل المصادر','المجسّمات وحقوق المصممين',creditsL]])
}
function creditsL(){panel('مصادر المجسّمات','نماذج مرفوعة من المستخدم. عُدّلت المقاييس والوضعيات وخامات بعض البيئات للعبة.',[['عودة','الرحلات',book]]);let pre=document.createElement('pre');pre.textContent="game/leaf/exam.glb {'author': 'jmartinez20592 (https://sketchfab.com/JMARTZ504)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/chunin-exams-final-stage-896cb83064484d0c96a085ce1883590e', 'title': 'Chunin Exams Final Stage'}\ngame/leaf/field.glb User supplied attachment\ngame/leaf/house.glb {'author': '3D KING FF (https://sketchfab.com/3DKINGFF)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/naruto-town-house-1-40a3e24f7db642fb8a6762404d0699fe', 'title': 'Naruto Town House 1'}\ngame/leaf/kurama.glb {'author': '777dotstudio (https://sketchfab.com/777dotstudio)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/kurama-animation-7dec04d4a593410092e90baf5dc9fb9b', 'title': 'Kurama animation'}\ngame/leaf/momo.glb {'author': 'KenRan (https://sketchfab.com/kenranbam)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/momoshiki-chakra-fruit-boruto-manga-049c0d717c124607b0d6e03a842c60a9', 'title': 'Momoshiki (Chakra Fruit) \u2014 Boruto Manga'}\ngame/leaf/naruto.glb {'author': 'Meta Headz (https://sketchfab.com/MetaHeadz)', 'license': 'CC-BY-NC-4.0 (http://creativecommons.org/licenses/by-nc/4.0/)', 'source': 'https://sketchfab.com/3d-models/naruto-35d26667e16144a3aa73f5d2ab096654', 'title': 'Naruto'}\ngame/leaf/sasuke.glb {'author': 'wendyyim (https://sketchfab.com/jiong_2000)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/adult-uchiha-sasuke-1c8403648388413ea7f355349f8f6ab5', 'title': 'Adult Uchiha Sasuke'}\ngame/leaf/shadow.glb User supplied attachment\ngame/leaf/shureken.glb User supplied attachment\ngame/leaf/six.glb User supplied attachment\ngame/leaf/village.glb {'author': 'kyrox (https://sketchfab.com/kyroxffx)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/naruto-hiddenly-village-bd95c17d67c44756b4fa5097bce9a547', 'title': 'Naruto hiddenly village'}\nModels supplied by the user. Adaptations include conversions from FBX, texture compression for the field, arena and village, rescaling, procedural skinning and poses. Source filenames listed in game/leaf. All other assets and code from the supplied Seven-Hills-Grove project except new gameplay, generated landscape, and additions for this edition.\ngame/leaf/sage.glb {'author': 'itadorisenpai76 (https://sketchfab.com/itadorisenpai76)', 'license': 'CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)', 'source': 'https://sketchfab.com/3d-models/jump-force--uchiha-madara---3d-model-by-misakimo-d60bca8d94df482bbea228e59ab3faca', 'title': 'jump_force__uchiha_madara___3d_model_by_misakimo'}\ngame/leaf/deku.glb and itachi.glb adapted from uploaded FBX packs, user supplied. Jump Force Madara adapted with texture compression and in-game pose retargeting.\nGojo — Tripo GLB, user supplied. Runtime rig.\n";$('linksL').after(pre)}
function shop(msg=''){
 let w=wallet()
 panel('حدّاد السوق',msg||'اختر سيفًا لتجهيزه. كل ختم في القرية يعطيك ١٢ ريو.',[
 ...['فولاذ الورق','نصل البرق','شفق النار','بدر البنفسج'].map((n,i)=>{
 let price=[0,80,200,380][i],has=w.owns.includes(i)
 return [n,(w.blade===i?'مجهّز':has?'تجهيز':AR(price)+' ريو')+'  •  ضرر +'+AR(i*15)+'٪',()=>{
 if(!has&&w.cash<price)return shop('تحتاج '+AR(price-w.cash)+' ريو إضافية')
 if(!has){w.cash-=price;w.owns.push(i)}w.blade=i;persist();shop('جهّزت '+n)
 }]
 }),['شوريكن سداسي',w.six?'مجهّز  •  ضرر ٢٤':'٦٠ ريو  •  ضرر ٢٤',()=>{if(!w.six&&w.cash>=60){w.cash-=60;w.six=true;persist()}shop(w.six?'الشوريكن السداسي مجهّز':'رصيدك ما يكفي')}],['رجوع','الرحلات',book]])
}
function warpL(x,z){if(offices.leaveQuiet())townLight();G.pos.set(x,0,z);G.y=townFloor(x,z);town.elev=G.y;G.air=false;G.vel.set(0,0,0);G.heading=Math.PI;G.vy=0;G.atk=null;G.queue=null;G.loco='';hero.root.position.copy(G.pos).setY(G.y);camBehind();if(x>117||z<-96){camera.position.y=G.y+4;controls.target.y=G.y+.8}leafHUD()}
async function visit(k){
 if(!town.on||G.lock||vortex||lf.busy)return
 if(k==='exit'){offices.leave();toast('قرية الورق');return}
 if(k==='talk')return offices.talk()
 if(k==='folk')return folk.talk(world.t)
 if(offices.has(k)){
  if(offices.on===k)return
  lf.busy=true;toast('نفتح '+OFFICES[k].label+'…')
  try{await offices.enter(k);banner(OFFICES[k].label,OFFICES[k].note,'gold')}catch(e){console.error(e);toast('تعذّر فتح المكتب')}finally{lf.busy=false}
  return
 }
 if(k==='moon')return challenge(k)
 if(k==='old')await lf.village
 if(['deku','itachi','kurama'].includes(k))return challenge(k);let [x,z,n,s,r]=stops[k];warpL(x,z+(r||k==='shop'||k==='naruto'?2.7:0))
 if(k==='shop')return shop()
 if(k==='naruto'){
 let w=wallet();if(!w.flags.naruto){w.flags.naruto=true;earn(30)}
 return panel('ناروتو','يا بوروتو، قابل ساسكي عند ساحة الحرس وتدرّب معه، ثم اختبر قوتك في المدرّجات. اجمع أختام الأسطح واشترِ نصلًا قبل مواجهة مادارا.',[['لقاء ساسكي','الميدان النهري',()=>visit('sasuke')],['الرحلات','كل الوجهات',book]])}
 if(r)panel(n,k==='sasuke'?'ساسكي  ◂  صدّ أول ضربة، تحرّك للجانب ثم ردّ بسلسلة سيف. جرّب الشوريكن إذا ابتعدت.':'استعدّ للمواجهة في ساحة التشونين.',[[s,'فوز  +'+AR(r)+' ريو',()=>challenge(k)],['تأجيل','العودة للشارع',()=>{}]])
}
function suit(k,asset){
 if(k==='deku'||k==='itachi'){lf.wear=dress(R.h,k,asset);return}
 if(k==='kurama'){
 let m=lf.wear=figure(k,asset,3.5);R.h.root.add(m);R.h.model.visible=false;m.position.set(-.78,0,-1.55);lf.foxMix=new THREE.AnimationMixer(m);if(asset.animations.length)lf.foxMix.clipAction(asset.animations[0]).play();return
 }
 let h=R.h,m=figure(k,asset,1),wear=lf.wear=new THREE.Group()
 h.model.visible=false;h.root.add(wear)
 if(k==='shadow'){wear.add(m);let mixer=new THREE.AnimationMixer(m);lf.shadow={mixer,asset};return}
 h.mixer.update(.01);h.root.updateMatrixWorld(true);m.updateMatrixWorld(true)
 const keys=['Hips','Spine','Spine2','Head','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot','RightHand'],bones=keys.map(key=>h.bones[key]||h.bones.Hips)
 const skeleton=new THREE.Skeleton(bones,bones.map(b=>b.matrixWorld.clone().invert().multiply(h.root.matrixWorld)))
 lf.skeleton=skeleton
 const hand=h.root.worldToLocal(wp(h.bones.RightHand))
 if(k==='sasuke'){
 let palm=new THREE.Mesh(new THREE.SphereGeometry(.042,10,10),new THREE.MeshStandardMaterial({color:0x2b2631}))
 let arm=new THREE.Mesh(new THREE.CylinderGeometry(.042,.057,1,12),palm.material)
 wear.add(palm,arm);lf.hand={palm,arm}
 }
 m.traverse(o=>{
 if(!o.isMesh)return
 let geo=o.geometry.clone(),pos=geo.attributes.position,ind=[],weights=[],p=xyz()
 for(let i=0;i<pos.count;i++){
 o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld);let {x,y,z}=p,leg=x>0?4:7
 let a=0,b=1,t=sat(y,.48,.62)
 if(k==='sasuke'&&o.name==='Object_4'){a=b=10;let v=.72-y;p.set(hand.x+x-.19,hand.y+v*.37,hand.z+v*.93+z+.115)}
 else if(y<.48&&(o.name==='Object_3'||k==='momo'&&Math.abs(x)<.145)){
 if(y<.15){a=leg+2;b=leg+1;t=sat(y,.05,.14)}
 else if(y<.36){a=leg+1;b=leg;t=sat(y,.22,.32)}
 else{a=leg;b=0;t=sat(y,.36,.48)}
 }else if(y>.74){a=2;b=3;t=sat(y,.75,.874)}
 else if(y>.62){a=1;b=2;t=sat(y,.62,.74)}
 pos.setXYZ(i,p.x,p.y,p.z);ind.push(a,b,0,0);weights.push(1-t,t,0,0)
 }
 geo.computeVertexNormals();geo.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(ind,4));geo.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4))
 let obj=new THREE.SkinnedMesh(geo,o.material);obj.castShadow=true;obj.frustumCulled=false;obj.bind(skeleton,new THREE.Matrix4());wear.add(obj)
 })
}
function dropStage(){
 if(!lf.battle)return
 clearLeafFX();undress(R.h);lf.foxMix=null;scene.remove(lf.stage);lf.wear?.removeFromParent();if(lf.skeleton){lf.skeleton.dispose();lf.wear.children.forEach(m=>m.geometry.dispose())}lf.shadow=lf.skeleton=lf.wear=null
 if(lf.hand){lf.hand.palm.material.dispose();lf.hand=null}R.h.model.visible=true;R.techs=null;lf.battle=null;document.body.classList.remove('missionL');ARENA_OBJS.forEach(m=>m.visible=true);scene.children[0].visible=true;scene.background=lf.prevSky;COLS=ACOL;hemi.intensity=.9;scene.fog=ARENA_FOG;bloom.strength=.45
}
async function challenge(k){
 if(lf.busy||vortex)return
 lf.busy=true;shut();toast('تجهيز ساحة '+stops[k][2]+'…')
 try{
 if(k==='moon'){
 await enterWorld();if(!G.world)throw Error('world')
 await enterMoon();lf.direct=L.active;if(!lf.direct)throw Error('moon')
 return}
 let [asset,area]=await Promise.all([loadL(k),loadL(k==='sasuke'?'field':'exam'),getHero(Object.keys(HEROES).find(id=>id!==hero.id))])
 enterArena();await startDuel()
 lf.prevSky=scene.background;lf.battle=k;R.boss=false;R.techs=k==='sasuke'?['bolt','fire']:k==='momo'?['bolt3','firering']:['fire']
 if(k==='itachi')R.techs=['firering','fire','bolt'];R.hp=R.max={deku:190,itachi:290,kurama:410,sasuke:110,shadow:165,momo:245}[k];G.bound=k==='sasuke'?9:14
 $('rn').textContent=k==='shadow'?'مقاتل الظل':stops[k][2];updBars()
 ARENA_OBJS.forEach(m=>m.visible=false)
 COLS={c:[],s:[],b:[],river:false}
 let env=lf.stage=area.scene;env.scale.setScalar(k==='sasuke'?.127:.072);env.position.set(0,-.018,k==='sasuke'?-11:0)
 if(k==='sasuke'){let water=env.getObjectByName('Material081_1');if(water)water.material=new THREE.MeshLambertMaterial({color:0x4eaebe,side:2,transparent:true,opacity:.88})}
 scene.background=new THREE.Color(0xa6dafa);scene.children[0].visible=false
 scene.add(env);scene.fog=new THREE.FogExp2(0xc9e1ed,.008);hemi.intensity=1.76;bloom.strength=.13
 suit(k,asset);document.body.classList.add('missionL');toast(stops[k][3])
 }catch(e){console.error(e);enterTown();toast('تعذّر فتح الساحة')}
 finally{lf.busy=false}
}
function clearLeafFX(){resetV();clearApex();for(let f of lf.fx)scene.remove(f.obj);lf.fx=[];lf.epoch=(lf.epoch||0)+1}
async function cast(fox=false){
 let i=+!!fox,k=i?'kurama':wallet().six?'six':'shureken',epoch=lf.epoch
 if(!G.on||G.ko||G.lock||G.cd>0||R.ko&&G.duel||vortex||lf.busy||!$('journal').hidden||lf.cd[i]>0||W.dlg||W.cine||G.stun>0)return
 lf.cd[i]=i?20:1.25
 let asset=await loadL(k);if(epoch!==lf.epoch)return
 let obj=figure(k,asset,i?6.7:.48),from=G.pos.clone().setY(G.y+1.2),dir=heroFwd()
 let ds=targets().filter(d=>!d.dead&&Math.hypot(d.x-from.x,d.z-from.z)<24).sort((a,b)=>Math.hypot(a.x-from.x,a.z-from.z)-Math.hypot(b.x-from.x,b.z-from.z))
 if(ds[0])dir.set(ds[0].x-from.x,0,ds[0].z-from.z).normalize()
 let fx={obj,from,dir,i,t:0,hit:new Set(),k}
 if(i){
 obj.position.copy(from).addScaledVector(dir,-3).addScaledVector(xyz(dir.z,0,-dir.x),4);obj.position.y=G.y
 obj.rotation.y=Math.atan2(dir.x,dir.z);fx.mix=new THREE.AnimationMixer(obj);if(asset.animations.length)fx.mix.clipAction(asset.animations[0]).play()
 burst(from,68,0xff9532,6,.7);sfx('charge')
 }else{obj.position.copy(from);obj.rotation.x=.4;sfx('wind');obj.traverse(o=>{if(o.isMesh&&k==='six'){o.material.metalness=.2;o.material.color.set(0x668399)}})}
 lf.fx.push(fx);scene.add(obj)
}
function leafFrame(dt){if(G.on)vFrame(dt);
 if(G.on&&hero?.id==='deku'){
 apex.cd=apex.cd.map(c=>Math.max(0,c-dt));apex.power=Math.max(0,apex.power-dt)
 if(apex.power>0){if(Math.random()<.5)zap(wp(hero.bones.LeftHand),wp(hero.bones.RightHand),green,.1,.38);burst(wp(hero.bones.LeftHand),3,green,1.4,.33,0);burst(wp(hero.bones.RightHand),3,green,1.4,.33,0);if(Math.random()<.15)ringFx(G.pos.clone().setY(G.y+.08),green,1.22)}
 }
 if(!G.on)return
 if(lf.hand){let {palm,arm}=lf.hand,h=R.h,el=h.root.worldToLocal(wp(h.bones.RightForeArm)),p=h.root.worldToLocal(wp(h.bones.RightHand))
 palm.position.copy(p);arm.position.copy(el).lerp(p,.5);arm.scale.y=el.distanceTo(p);arm.quaternion.setFromUnitVectors(xyz(0,1,0),p.sub(el).normalize())}
 if(lf.shadow){
 let a=lf.shadow,n=R.ko?'Die':R.atk?'1h_Sword_combo':R.vel.length()>.35?'Run':'Idle'
 if(n!==a.n){a.cur?.fadeOut(.13);a.cur=a.mixer.clipAction(a.asset.animations.find(c=>c.name===n));a.cur.reset().fadeIn(.13).play();a.n=n}a.mixer.update(dt)
 }
 let blade=hero?.katana?.blade,level=wallet().blade
 if(blade&&blade.userData.level!==level){blade.userData.level=level;blade.children[0].material.color.set([0xa7c3db,0x22beff,0xff6633,0xb18aff][level]);blade.children[1].material.emissive.set([0xaee5ff,0x00dfff,0xff5511,0xa044ff][level]);blade.scale.y=1+level*.04}
 for(let i=0;i<2;i++){let cd=lf.cd[i]=Math.max(0,lf.cd[i]-dt);$(i?'foxL':'starL').textContent=(i?'6  كوراما':'Q  شوريكن')+(cd?'  '+AR(Math.ceil(cd)):'')}
 for(let f of [...lf.fx]){
 let {obj,dir,from,i,hit}=f;f.t+=dt
 if(i){
 f.mix.update(dt)
 if(f.t>.64&&f.t<1.36){let p=from.clone().addScaledVector(dir,(f.t-.64)*29);burst(p,12,0xff7722,5,.45);fxDamage('p',p.x,p.z,3.6,48,true,6,'giant',hit,p,false)}
 }else{obj.position.addScaledVector(dir,dt*23);obj.rotation.y+=dt*34
 fxDamage('p',obj.position.x,obj.position.z,.83,f.k==='six'?24:14,false,2,'blast',hit,obj.position,false)}
 if(f.t>(i?2.6:1.1)||!i&&hit.size){scene.remove(obj);lf.fx.splice(lf.fx.indexOf(f),1)}
 }
}
$('nearL').onclick=()=>lf.near&&visit(lf.near)
$('openL').onclick=book;$('shopL').onclick=()=>visit('shop');$('moonL').onclick=()=>visit('moon');$('closeL').onclick=shut
$('returnL').onclick=()=>{if(!G.ko&&!R.ko&&!vortex)enterTown()}
$('starL').onclick=()=>cast();$('foxL').onclick=()=>cast(true)
window.addEventListener('keydown',e=>{
 if(lf.busy){e.stopImmediatePropagation();return}
 if(!$('journal').hidden){if(e.code==='Escape'||e.code==='KeyM'||e.code==='KeyG')shut();e.stopImmediatePropagation();return}
 if(!G.on)return
 const fn=({KeyG:mapBook,KeyQ:()=>cast(),Digit6:()=>cast(true),Numpad6:()=>cast(true)})[e.code]||(town.on&&({KeyM:book,KeyP:()=>visit('shop'),Digit7:()=>visit('moon'),Numpad7:()=>visit('moon'),KeyR:()=>lf.near&&visit(lf.near)})[e.code])
 if(fn){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)fn()}
},true)

// Retarget the supplied skeletons by solving each limb in world space.
const apex={cd:[0,0,0,0],power:0,fx:[],timer:0,cycle:0}
// Bind the Tripo A-pose in normalized model space before mounting it.
function bindSix(group){
 let src;group.traverse(o=>{if(o.isMesh)src=o})
 const geo=src.geometry, pos=geo.attributes.position, joints=[]
 function joint(parent,name,x,y,z){
   let b=new THREE.Bone();b.name=name;b.id6=joints.length
   b.anchor=xyz(x,y,z).multiplyScalar(.001);b.position.copy(b.anchor)
   if(parent){parent.add(b);b.position.sub(parent.anchor)}
   joints.push(b);return b
 }
 const hip=joint(null,'pelvis',0,488,0),sp=joint(hip,'spine001_149',0,565,0),neck=joint(sp,'spine004_94',0,829,0)
 joint(neck,'spine006_92',0,901,20)
 const limbs=[-1,1].map(s=>{
  const l=s>0,a=l?'L':'R'
  let arm=joint(sp,l?'upper_armL_118':'upper_armR_143',s*99,781,-14)
  let el=joint(arm,l?'forearmL_117':'forearmR_142',s*153,653,l?-38:-24)
  let hand=joint(el,l?'handL_116':'handR_141',s*203,532,l?-3:15)
  let tip=joint(hand,l?'f_index01L_97':'f_index01R_122',s*215,477,l?1:21)
  let thigh=joint(hip,l?'thighL_156':'thighR_161',s*64,479,0)
  let shin=joint(thigh,l?'shinL_155':'shinR_160',s*91,267,-5)
  let ankle=joint(shin,l?'footL_154':'footR_159',(l?108:-85),55,-34)
  joint(ankle,l?'toeL_152':'toeR_157',(l?115:-92),21,64)
  let digits=['index','middle','ring','pinky'].map((n,j)=>{
   let d=joint(hand,'f_'+n+'01'+a+'_tripo',s*216,477,(l?22:44)-j*16)
   joint(d,n+a+'End',s*219,435,(l?22:44)-j*16);return d
  })
  return {arm,el,hand,thigh,shin,ankle,digits}
 })
 if(!geo.attributes.skinIndex){
  const ids=new Uint16Array(pos.count*4),weights=new Float32Array(pos.count*4)
  for(let j=0;j<pos.count;j++){
   let x=Math.abs(pos.getX(j))*1000,y=pos.getY(j)*1000,z=pos.getZ(j)*1000
   let {arm,el,hand,thigh,shin,ankle,digits}=limbs[+(pos.getX(j)>0)]
   let a=hip,b=sp,t=(y-510)/117
   if(y>415&&y<843&&x>Math.max(83,89+(714-y)*.28)){
    if(y>710){a=sp;b=arm;t=Math.min((x-83)/36,(826-y)/74)}
    else if(y>585){a=arm;b=el;t=(655-y+.4*(x-153))/62+.5}
    else if(y>500){a=el;b=hand;t=(555-y)/44}
    else if(x>199){a=hand;b=digits[THREE.MathUtils.clamp(Math.round(((pos.getX(j)>0?22:44)-z)/16),0,3)];t=(472-y)/13}
    else{a=b=hand;t=0}
   }else if(y>790){a=sp;b=neck;t=(y-811)/52}
   else if(y<490){a=hip;b=thigh;t=Math.min((490-y)/122,(x+3)/52)
    if(y<360){a=thigh;b=shin;t=(338-y)/132}
    if(y<120){a=shin;b=ankle;t=(91-y)/57}
   }
   t=THREE.MathUtils.smoothstep(t,0,1)
   ids[j*4]=a.id6;ids[j*4+1]=b.id6;weights[j*4]=1-t;weights[j*4+1]=t
  }
  geo.setAttribute('skinIndex',new THREE.BufferAttribute(ids,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(weights,4))
 }
 const mesh=new THREE.SkinnedMesh(geo,src.material.clone())
 mesh.material.normalScale.setScalar(.65);mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true
 src.parent.add(mesh);src.removeFromParent();mesh.add(hip);mesh.updateMatrixWorld(true);mesh.bind(new THREE.Skeleton(joints))
}

function dress(h,k,asset){
 const m=figure(k,asset,1),bones={},chain=[]
 if(k==='gojo')bindSix(m)
 m.traverse(o=>{if(o.isBone)bones[o.name]=o})
 h.root.add(m);h.model.visible=false
 function link(key,to,a,b){
 let j=bones[a],c=bones[b]
 if(j&&c&&h.bones[key]&&h.bones[to])chain.push([j,c,h.bones[key],h.bones[to],j.quaternion.clone()])
 }
 const gj=k==='gojo'
 if(gj){m.traverse(o=>{if(/^Object_(139|140|166|167)$/.test(o.name))o.visible=false})}
 const dk=k==='deku',it=k==='itachi'
 if(gj)link('Spine','Neck','spine001_149','spine004_94');else link('Spine','Neck',dk?'spine':it?'bone_Spine':'SPINE1_023',dk?'neck':it?'bone_Neck':'NECK_026')
 for(let s of ['Left','Right']){
 let a=s[0],l=a==='L'
 let [u,v,w,x,y,z]=gj?(l?['upper_armL_118','forearmL_117','handL_116','thighL_156','shinL_155','footL_154']:['upper_armR_143','forearmR_142','handR_141','thighR_161','shinR_160','footR_159']):dk?['arm','elbow','hand','leg','knee','ankle'].map(j=>a+'_'+j):it?['Arm','ForeArm','Hand','LegUpper','Leg','Toe'].map(j=>'bone_'+s+j):l?['SHOULDER_L_060','ELBOW_L_061','WRIST_L_063','THIGH_L_07','CLANK_L_08','TOE1_L_09']:['SHOULDER_R_085','ELBOW_R_086','WRIST_R_088','THIGH_R_015','CLANK_R_016','TOE1_R_017']
 link(s+'Arm',s+'ForeArm',u,v);link(s+'ForeArm',s+'Hand',v,w)
 link(s+'UpLeg',s+'Leg',x,y);link(s+'Leg',s+'Foot',y,z)
 }
 let arms=[]
 if(k==='sage'){
 let g=m.children[0];m.scale.setScalar(1/4.93);g.position.set(0,.005,0)
 for(let n of [266,271]){
 let o=m.getObjectByName('Object_'+n)
 if(o){
 o.visible=false;g.updateMatrixWorld(true)
 let geom=o.geometry.clone(),pos=geom.attributes.position,v=xyz(),inv=g.matrixWorld.clone().invert()
 for(let i=0;i<pos.count;i++){
 o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld).applyMatrix4(inv)
 pos.setXYZ(i,v.x,v.y,v.z)
 }
 geom.computeVertexNormals();geom.computeBoundingSphere()
 let part=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({color:0x407fff,emissive:0x1746bc,transparent:true,opacity:.68,depthWrite:false,side:2}))
 part.frustumCulled=false;g.add(part);arms.push(part)
 }
 }
 }
 let fingers=Object.values(bones).filter(o=>/^[RL]_(index|middle|ring|little)finger_[ABC]$/.test(o.name)).map(o=>[o,o.quaternion.clone()])
 h.retarget={m,chain,arms,k,bones,fingers,tip:bones.R_indexfinger_C_end}
 return m
}
function poseRig(h){
 let r=h?.retarget;if(!r)return
 if(r.k==='gojo')r.m.position.y=0;let q=new THREE.Quaternion(),par=q.clone()
 for(let [j,c,a,b,rest] of r.chain){
 j.quaternion.copy(rest)
 let source=wp(c).sub(wp(j)).normalize(),target=wp(b).sub(wp(a)).normalize()
 par.copy(j.parent.getWorldQuaternion(q));q.setFromUnitVectors(source,target)
 j.quaternion.premultiply(par.clone().invert().multiply(q).multiply(par))
 }
 if(r.k==='gojo')gojoMotion(h,r);if(r.k==='deku'){
 const facing=h===hero?G.heading:R.heading,charge=h===hero?G.atk?.ofa===0:apex.move?.type==='finger'
 const front=xyz(Math.sin(facing),0,Math.cos(facing))
 for(let [j,rest] of r.fingers){
 j.quaternion.copy(rest)
 if(!j.children.length)continue
 let extending=charge&&j.name.startsWith('R_index')
 let amt=extending&&h===hero?1-sat(G.atk.t,.16,.33):extending?0:1
 let curl=front.clone().multiplyScalar(1-amt).addScaledVector(xyz(0,-1,0),amt).normalize()
 aimBone(j,j.children[0],curl,extending?.93:.49)
 }
 }
 if(r.k==='sage'){
 let strike=apex.sweep>0
 r.arms.forEach((o,i)=>{o.visible=(strike?i===0:i===1);o.material.opacity=strike?.73:.46+.11*Math.cos(T*5);o.scale.set(strike?.54:.41,1,strike?.92:.62);o.position.y=.7+Math.sin(T*3)*.21})
 }
}
function undress(h){
 let r=h?.retarget;if(!r)return
 r.m.removeFromParent();h.model.visible=true;r.arms.forEach(o=>{o.geometry.dispose();o.material.dispose()});h.retarget=null
}
function mapBook(){if(G.atk?.limit===4)return;
 if(!G.on||lf.busy||vortex||town.leap||G.ko||G.duel&&R.ko||W.cine||W.dlg||W.loading)return
 if(!$('journal').hidden)return shut()
 closeDoors()
 let entries=[['بوابة الورق','العودة للمدينة',()=>go('gate')],...Object.entries(OFFICES).map(([k,o])=>[o.label,o.note,()=>go(k)]),['مادارا','قمر الدم  •  7',()=>go('moon')],['معركة العظماء','غوجو ضد مادارا • مشاهدة',()=>{shut();watchBattle()}],['مدينة النيون المحرّمة','اختر خصمك: غوجو، مادارا، إيتاشي…',()=>setTimeout(neonMenu,0)],['كوراما','نار وكرة طاقة',()=>go('kurama')],['ميدوريا','تحدّي ديكو',()=>go('deku')],['إيتاتشي','ساحة التشونين',()=>go('itachi')],['ساسكي','تدريب النهر',()=>go('sasuke')],['مقاتل الظل','اختبار التشونين',()=>go('shadow')],['موموشيكي','المدرجات',()=>go('momo')],['البلدة القديمة','فوق الأسطح',()=>go('old')],['مبنى المجلس','وسط القرية',()=>go('hall')],['سوق السيوف','تجهيز وشراء',()=>go('shop')],['ناروتو','ابدأ المهام',()=>go('naruto')],['حي النهر','الطريق الشرقي',()=>go('east')],['الحي الغربي','البيوت الجديدة',()=>go('west')],['ساحة الدمى','تدريب حر',()=>go('arena')],['نزال حر','مواجهة سريعة',()=>go('duel')],...Object.entries(ZONES).map(([k,z])=>[z.name,'وادي الصقور',()=>go('w:'+k)])]
 if(town.on)entries.splice(1,0,['حيّ الجبل','أسطح القرية القديمة خلف المجلس',async()=>{shut();await lf.village;const a=lf.heightside;if(a&&town.on)warpL(a.position.x+(stops.old[0]-125)*a.scale.x/54,a.position.z+(stops.old[1]-181)*a.scale.z/54)}])
 if(!VR_MODE&&town.on){
 entries.splice(1,0,['عرض القرية','إعادة الافتتاحية',()=>{shut();warpL(0,47);beginIntro()}])
 if(location.protocol!=='file:')entries.splice(2,0,['نزال خاص ١ ضد ١','خادم Node • بوروتو وديكو',()=>{location.search='?duel'}])
 }
 if(town.on)entries.unshift(...world.entries(shut,panel,mapBook))
 panel('انتقال فوري   •   L2',G.duel?'اختيار وجهة ينهي النزال الحالي دون مكافأة.':'اختر وجهة  •  الأسهم للتنقّل  •  × للتأكيد  •  ○ للرجوع',entries)
}
async function go(k){
 if(lf.busy)return
 shut();if(G.duel||G.world||!town.on)enterTown()
 if(k==='arena')return enterArena()
 if(k==='duel')return startDuel()
 if(k.startsWith('w:')){
 lf.busy=true
 try{await enterWorld();if(G.world){let z=ZONES[k.slice(2)];travel({...z,label:z.name,gap:k==='w:yard'?2.7:1.6})}}finally{lf.busy=false}
 return}
 if(k==='west')return warpL(-127,8);if(k==='hall')return warpL(0,-48)
 if(['deku','itachi','kurama','moon','sasuke','shadow','momo'].includes(k))return challenge(k)
 return visit(k)
}
async function switchL(id){
 if(lf.busy||!town.on||G.atk||vortex||town.leap)return
 let x=G.pos.x,z=G.pos.z
 lf.busy=true
 try{await setHero(id);enterTown();warpL(x,z);persist();toast(hero.H.name+' جاهز')}finally{lf.busy=false}
}
const green=0x28ff9b
function smash(i){
 if(!G.on||G.atk||G.ko||G.lock||G.cd>0||G.stun>0||vortex||G.duel&&R.ko||apex.cd[i]>0)return
 let d=nearestTarget(heroFwd(),22),face=d?Math.atan2(d.x-G.pos.x,d.z-G.pos.z):G.heading
 let a=playOn(hero,G,i===0?'cast_a_spell':i===3?'front_kick_01':'box_01',{from:i===0?1.84:.22,once:true,ts:i===0?1.6:i===3?1.85:i===2?.08:.32,fade:.08})
 G.atk={ofa:i,A:{chain:9},a,face,t:0,d};G.block=false;G.str='';G.queue=null
 apex.cd[i]=[2,5,12,4][i];sfx('charge')
}
function smashTick(k,dt){
 let i=k.ofa,t=k.t+=dt,release=[.34,.92,.74,.39][i]
 G.heading=turnTo(G.heading,k.face,dt*17)
 const hand=wp(hero.bones[i===0?'RightHand':'LeftHand']),f=heroFwd()
 if(t<release){
 burst(hand,4,green,1.5,.22,0);zap(hand,hand.clone().add(xyz(Math.random()-.5,Math.random()-.5,Math.random()-.5)),green,.09,.16)
 if(i===1&&t>.68)k.a.timeScale=1.36
 if(i===3)G.pos.addScaledVector(f,dt*8)
 if(i===0)aimBone(hero.bones.RightArm,hero.bones.RightForeArm,f.clone(),.8)
 }else if(!k.done){
 k.done=true;k.a.timeScale=2.2
 if(i===2){apex.power=8;toast('فول كاول • ٨ ثوانٍ');burst(G.pos.clone().setY(1),75,green,5,.7);ringFx(G.pos,green,4)}
 else if(i===0){let tip=hero.retarget?.tip?wp(hero.retarget.tip):hand;spawnOrbAt(tip,f,green,'p',24,24);ringFx(tip,green,.95)}
 else{
 let p=G.pos.clone().addScaledVector(f,i===1?2:1.4).setY(1)
 fxDamage('p',p.x,p.z,i===1?3.05:2.15,i===1?48:31,true,7,'giant',new Set(),p,true)
 ringFx(p,green,i===1?4:2.5);burst(p,86,green,8,.5);sfx('heavy');G.shake=.78;rumble(.8,.6,220)
 }
 }
 if(t>release+.29){G.atk=null;G.loco='';G.queue=null}
}
function luminous(color,r){
 let o=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),new THREE.MeshBasicMaterial({color}))
 for(let j=0;j<3;j++){
 let ring=new THREE.Mesh(new THREE.TorusGeometry(r*1.14,r*.042,6,40),new THREE.MeshBasicMaterial({color:0xffffff}))
 ring.rotation.set(j,1+j*.54,j);o.add(ring)
 }
 return o
}
function mouth(m){
 let o; m.traverse(n=>{if(!o&&/^HeadPos/i.test(n.name))o=n})
 return o?wp(o).add(xyz(0,-.68,.5).applyAxisAngle(xyz(0,1,0),m.parent.rotation.y)):m.localToWorld(xyz(0,.44,.5))
}
function clearApex(){
 for(let o of apex.fx){scene.remove(o);o.traverse(n=>{n.geometry?.dispose();n.material?.dispose()})}
 apex.fx=[];apex.timer=0;apex.cycle=0;apex.move=null;apex.power=0;apex.sweep=0;apex.cd.fill(0)
}
function warning(p,r){
 let o=new THREE.Mesh(new THREE.RingGeometry(.91,1,48),new THREE.MeshBasicMaterial({color:0xff4422,transparent:true,opacity:.88,side:2}))
 o.rotation.x=-Math.PI/2;o.position.copy(p).setY(.065);o.scale.setScalar(r);scene.add(o);apex.fx.push(o);return o
}
function enemySkill(dt){
 let k=lf.battle,isFox=k==='kurama',isD=k==='deku',sage=L.active&&R.phase>=2
 if(!G.duel||!R.on||R.ko||G.ko||G.cd>0||G.lock||!(isFox||isD||sage))return
 if(isFox){R.heading=Math.atan2(G.pos.x-R.pos.x,G.pos.z-R.pos.z);R.h.root.rotation.y=R.heading;lf.foxMix?.update(dt)}
 apex.sweep=Math.max(0,apex.sweep-dt)
 if(!apex.move){
 if((apex.timer-=dt)>0||R.stun>0||R.down>0||R.atk)return
 let big=apex.cycle++%2===1,aim=G.pos.clone().setY(1)
 let type=sage?'arm':isFox?big?'orb':'fire':big?'punch':'finger'
 let radius={arm:3.2,orb:3.1,fire:2.1,punch:2.4,finger:1}[type]
 let a=apex.move={t:0,type,radius,aim,marker:warning(aim,radius),wait:sage?1.22:big?1.38:.92}
 if(isD||sage){R.stun=a.wait+.24;R.vel.set(0,0,0);a.pose=playOn(R.h,R,big&&isD?'box_01':'cast_a_spell',{once:true,from:big&&isD?.22:1.35,ts:big&&isD?.19:.78})}
 if(isFox||type==='finger'){a.ball=luminous(big?0x40ceff:isFox?0xff6514:green,1);scene.add(a.ball);apex.fx.push(a.ball)}
 toast(({arm:'سوسانو • ابتعد عن العلامة',fire:'نَفَس النار • تحرّك جانبًا',orb:'كرة كوراما • غادر الدائرة',finger:'ديلاوير • تفادَ المقذوف',punch:'ديترويت • ابتعد عن القبضة'})[type]);sfx('charge')
 }
 let a=apex.move,t=a.t+=dt,w=a.wait,fire=a.type==='fire'
 if(t<w){
 let p=isFox?mouth(lf.wear):wp(R.h.bones.RightHand)
 if(a.ball){a.ball.position.copy(p);a.ball.scale.setScalar((.1+.9*t/w)*(fire?.47:isFox?1.42:.27));a.ball.rotation.y+=dt*6}
 burst(p,4,isD?green:sage?0x628fff:fire?0xff7422:0x47eaff,1.4,.36,0)
 if(sage)apex.sweep=.51
 if(a.type==='punch'&&t>w-.28){a.pose.timeScale=1.5;R.pos.lerp(a.aim.clone().setY(0),Math.min(1,dt*9));clampB(R.pos)}
 return
 }
 let u=Math.min(1,(t-w)/(fire?.54:a.ball?.52:.1))
 if(a.ball){
 a.from??=a.ball.position.clone()
 a.ball.position.lerpVectors(a.from,a.aim,u);a.ball.rotation.z+=dt*9
 if(fire){for(let j=0;j<10;j++)burst(a.from.clone().lerp(a.aim,u*j/10),4,j%2?0xff4111:0xffb335,2.2,.24,0)}
 else burst(a.ball.position,7,isD?green:0x60dfff,2,.3,0)
 }
 let spot=a.ball?.position||a.aim
 let hit=G.pos.distanceTo(spot.clone().setY(0))<(u>=1?a.radius:fire?1.1:1)&&G.y<1.65
 if(hit&&!a.hit&&(a.ball||u===1)){
 a.hit=true;playerHit(G.pos.clone().sub(R.pos).normalize(),sage?26:fire?18:isD&&a.ball?14:29,true,G.pos.clone().setY(1),R)
 }
 if(u===1){
 let color=isD?green:sage?0x668aff:fire?0xff6321:0x4bdfff
 burst(a.aim,90,color,7,.72);ringFx(a.aim,color,a.radius*1.3);sfx('heavy');G.shake=.44
 for(let o of apex.fx){scene.remove(o);o.traverse(n=>{n.geometry?.dispose();n.material?.dispose()})}
 apex.fx=[];apex.move=null;apex.timer=isFox?1.36:sage?4.5:2.2
 }
}

$('travelX').onclick=mapBook;$('heroX').onclick=()=>panel('تبديل البطل','اختر المقاتل للعب به في القرية والعوالم الأخرى.', ['gojo','boruto','deku','saqr','raad'].map(id=>[HEROES[id].name,HEROES[id].title,()=>switchL(id)]))
const voidState={cd:[0,0,0,0,0],shield:0,time:0,ai:2,seq:0,shot:null,beat:0,actors:[],drags:[],rival:null,freeze:0}
const vNames=['الأزرق','الأحمر','البنفسجي','اللانهائية','الفراغ']
const vNotes=['جذب','صدمة دفع','دمج الطاقتين','حاجز','توسيع المجال']
const vColors=[0x168cff,0xff274d,0xa344ff,0x68fff8,0xadc9ff]
const vDelay=[4,5,10,13,20]
const vGroup=new THREE.Group();scene.add(vGroup)
// Radial corona with a dark core for attraction and a white core for repulsion.
function sixCore(color,i){
 const o=new THREE.Group()
 const shell=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
 transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 uniforms:{tone:{value:new THREE.Color(color)},phase:{value:0}},
 vertexShader:`varying vec2 uv0;void main(){uv0=uv;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}`,
 fragmentShader:`uniform vec3 tone;uniform float phase;varying vec2 uv0;
 void main(){vec2 p=uv0-.5;float r=length(p),a=atan(p.y,p.x);
 float spiral=pow(.5+.5*sin(7.*a+40.*r-phase*6.),5.);
 float e=.009/(abs(r-.143-.009*sin(5.*a-phase*5.))+.004);
 float f=(.15+spiral)*exp(-11.*abs(r-.14))+e;
 gl_FragColor=vec4((tone+.08)*f+vec3(.32)*pow(e,2.),smoothstep(.087,.13,r)*(1.-smoothstep(.26,.49,r)));}`
 }))
 shell.scale.setScalar(7);shell.frustumCulled=false;shell.renderOrder=7
 let core=new THREE.Mesh(new THREE.SphereGeometry(.83,32,24),new THREE.MeshBasicMaterial({color:i===0?0x030d35:i===1?0xffddd2:0xf6dcff}))
 o.add(core,shell);o.userData.corona=shell.material
 for(let n=0;n<3;n++){
 let curve=[];for(let j=0;j<=64;j++){let a=j*Math.PI/32,r=1.24+.09*Math.sin(5*a+n);curve.push(xyz(Math.cos(a)*r,Math.sin(a)*r,Math.sin(3*a)*.12))}
 let arc=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve),64,.018,5,false),new THREE.MeshBasicMaterial({color:n?color:0xffffff}))
 arc.rotation.set(n*1.2,.3+n,.2);o.add(arc)
 }
 return o
}

const vGlobes=vColors.slice(0,3).map((color,i)=>{
 let m=sixCore(color,i);m.visible=false;vGroup.add(m)
 let l=new THREE.PointLight(color,2.8,3);m.add(l);return m
})
let veil=new THREE.Mesh(new THREE.SphereGeometry(1,48,28),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
 vertexShader:'varying vec3 n;varying vec3 e;void main(){vec4 v=modelViewMatrix*vec4(position,1.);e=-v.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*v;}',
 fragmentShader:'varying vec3 n;varying vec3 e;uniform float clock;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(e))),3.);float q=.5+.5*sin(n.y*39.-clock*6.);gl_FragColor=vec4(.24,.85,1.,.035+f*.67+.07*q);}' }))
veil.visible=false;vGroup.add(veil)
const abyss=new THREE.Group();scene.add(abyss);abyss.visible=false
const horizonV=new THREE.Mesh(new THREE.SphereGeometry(80,72,48),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{vTime:{value:0}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform float vTime;
 float h(vec2 p){return fract(sin(dot(p,vec2(32.41,47.73)))*14973.73);}
 void main(){
 vec3 p=normalize(d);float a=atan(p.x,-p.z);vec2 q=vec2(a,asin(p.y)-.24);
 q.x=mod(q.x+1.570796,3.141592)-1.570796;
 float r=length(q),w=atan(q.y,q.x),t=vTime;
 float e=abs(r-.183-.003*sin(w*13.+t*3.));
 float f=.00093/(e+.00053)+.008/(e+.012);
 float rays=h(vec2(floor(w*540.),1.))*pow(.5+.5*sin(w*72.+t*1.7+r*3.),5.);
 vec3 col=mix(vec3(.12,.34,.95),vec3(.61,.15,.96),.5+.5*sin(w*2.+t*.32));
 vec3 c=vec3(.0007,.001,.006)+col*(f*.79+rays*.31*exp(-r*2.1))+vec3(1.)*pow(f,3.);
 c*=smoothstep(.164,.181,r);
 float line=abs(q.y+.014*sin(15.*r+t)+.04*sin(q.x*2.3+t*.26));
 c+=vec3(.35,.57,1.)*(.001/(line+.001))*smoothstep(.187,.222,r);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`}))
horizonV.renderOrder=-5;abyss.add(horizonV)
let st=[]
for(let i=0;i<4100;i++){let p=xyz(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(6+Math.random()*49);st.push(...p.toArray())}
let starsV=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(st,3)),new THREE.PointsMaterial({size:.044,color:0xc1dfff,fog:false,transparent:true,opacity:.86}))
abyss.add(starsV)
function resetV(){
 Object.assign(voidState,{cd:[0,0,0,0,0],shield:0,time:0,ai:2,seq:0,shot:null,beat:0,actors:[],drags:[],rival:null,freeze:0})
 abyss.visible=veil.visible=false;vGlobes.forEach(o=>o.visible=false)
 document.body.classList.remove('void','seal');$('voidHUD').hidden=true
}
function showVoid(){
 const v=voidState,seal=hero?.id==='gojo'&&G.atk?.limit===4&&G.atk.t>.19&&G.atk.t<1.22
 document.body.classList.toggle('seal',!!seal)
 if(!seal&&v.time<=0){
 if(VRS.on)VRS.render()
 else {
 const zoom=G.atk?.limit===2?4*Math.sin(Math.min(1,G.atk.t/1.43)*Math.PI):G.atk?.ofa===1?3:0
 const aim=G.on&&!G.ko&&!W.cine&&!vortex&&!G.world&&!G.lock&&!matchMedia('(prefers-reduced-motion: reduce)').matches?hero.ninja*3.8-zoom:0
 v.lens=THREE.MathUtils.lerp(v.lens||0,aim,.12)
 const base=camera.fov;camera.fov+=v.lens;camera.updateProjectionMatrix();composer.render();camera.fov=base;camera.updateProjectionMatrix()
 }
 return}
 const old=camera.position.clone(),q=camera.quaternion.clone(),fog=scene.fog,hidden=[]
 if(seal){
 let b=hero.retarget.bones,head=wp(b.spine006_92),f=heroFwd(),side=xyz(f.z,0,-f.x)
 let target=head.clone().lerp(wp(b.handR_141),.25);target.y+=.06
 camera.position.copy(target).addScaledVector(f,1.03-.33*sat(G.atk.t,.19,1.22)).addScaledVector(side,-.18)
 camera.lookAt(target)
 }
 if(v.time>0||seal&&G.atk.t>.69){
 let keep=new Set([hero.root,R.on?R.h.root:null,abyss,vGroup,...dummies.map(d=>d.g),...v.actors.map(a=>a.h?.root)])
 for(let o of scene.children)if(o.visible&&!o.isLight&&!keep.has(o)){hidden.push(o);o.visible=false}
 for(let o of v.actors)if(o.h?.root.parent===W.g){scene.attach(o.h.root);o.voidParent=true}
 scene.fog=null;abyss.visible=true;abyss.position.copy(camera.position);abyss.rotation.y=seal?G.heading:Math.atan2(camera.position.x-controls.target.x,camera.position.z-controls.target.z)+.17
 horizonV.material.uniforms.vTime.value=T;starsV.rotation.y=T*.048;starsV.rotation.z=T*.025
 }
 if(VRS.on)VRS.render();else composer.render()
 for(let o of v.actors)if(o.voidParent){W.g.attach(o.h.root);delete o.voidParent}
 hidden.forEach(o=>o.visible=true);scene.fog=fog;abyss.visible=false;camera.position.copy(old);camera.quaternion.copy(q)
}
function castV(i){
 let v=voidState
 if(!G.on||G.lock||G.ko||G.cd>0||(G.stun>0&&i!==3)||G.air||G.duel&&R.ko||vortex||lf.busy||!$('journal').hidden)return
 if(G.atk){if(i===5&&G.atk.limit===5)G.atk.chain=true;else if(i<5&&G.atk.limit!=null&&v.cd[i]<=0)G.atk.next=i;return}
 if(i<5&&v.cd[i]>0)return toast(vNames[i]+'  •  '+AR(Math.ceil(v.cd[i]))+' ث')
 const d=nearestTarget(heroFwd(),i===5?4:26)
 let face=d?Math.atan2(d.x-G.pos.x,d.z-G.pos.z):G.heading
 let hand=i===5?(T-(v.last||-10)<.82?(v.beat+1)%3:0):0
 if(i===5){v.last=T;v.beat=hand}else v.cd[i]=vDelay[i];if(i===3){v.shield=4.5;G.stun=0}
 let a=playOn(hero,G,i===5?hand===1?'box_02':'box_01':'cast_a_spell',{from:i===5?hand===1?.59:.22:1.15,once:true,ts:i===5?1.75:.66,fade:.11})
 G.atk={a,limit:i,hand,t:0,A:{chain:9},face,hit:new Set()};G.str='';G.queue=null;G.loco=''
 if(i!==5)sfx('charge')
}
function gojoMotion(h,r){
 let b=r.bones,head=h.root.rotation.y,dir=(x,y,z)=>xyz(x,y,z).normalize().applyAxisAngle(xyz(0,1,0),head)
 let k=h===hero?G.atk:lf.battle==='gojo'?voidState.rival:null
 let i=k?.limit,t=k?.t||0
 for(let [s,arm,el,hand,leg,toe] of [['R',b.upper_armR_143,b.forearmR_142,b.handR_141,b.footR_159,b.toeR_157],['L',b.upper_armL_118,b.forearmL_117,b.handL_116,b.footL_154,b.toeL_152]]){
 let sign=s==='L'?1:-1;leg.quaternion.identity();hand.quaternion.identity()
 aimBone(leg,toe,dir(.13*sign,-.32,1),.92)
 let index=b[s==='R'?'f_index01R_122':'f_index01L_97']
 if(i==null){for(let d of hand.children)d.quaternion.identity();continue}
 let u=dir(sign*.41,-.88,.45),l=dir(-sign*.23,.76,.84),p=dir(0,.26,1)
 if(i===4&&s==='L'){u=dir(.21,-1,.12);l=dir(.15,-1,.34);p=l.clone()}if(i===4&&s==='R'){u=dir(-.19,-.47,.89);l=dir(.3,.98,-.16);p=dir(.06,1,.04)}
 if(i===2||i===3){let z=sat(t,.35,1.13);u=dir(sign*(.87-z*.55),-.36,.4+z*.48);l=dir(-sign*z*.67,.37,1);p=l.clone()}
 if(i===0&&s==='L'||i===1&&s==='R'){u=dir(sign*.22,-.22,1);l=dir(-sign*.24,.31,1);p=dir(0,.09,1)}
 if(i===5&&s===(k.hand===1?'R':'L')){let w=sat(t,0,.17)*(1-sat(t,.23,.39));u=dir(sign*(1-w+.1),-.42*(1-w),.23+1.1*w);l=dir(-sign*.19,.68*(1-w),1);p=l.clone()
 if(k.hand===2){u=dir(sign*.38,-.94+.93*w,.38+w);l=dir(-sign*.36,-.52+1.21*w,1);p=l.clone()}}
 let w=sat(t,0,i===5?.075:.24)
 aimBone(arm,el,u,w);aimBone(el,hand,l,w);aimBone(hand,index,p,w)
 for(let name of ['index','middle','ring','pinky']){
 let finger=Object.values(b).find(o=>o.name.startsWith('f_'+name+'01'+s+'_'))
 if(!finger?.children.length)continue
 let open=i===4&&s==='R'&&['index','middle'].includes(name)
 finger.quaternion.identity()
 let point=open?dir(name==='middle'?.36:-.36,1,name==='middle'?-.08:.12):i<4&&name==='index'?p.clone():i===4&&s==='L'?p.clone():dir(-sign*.32,-.78,.65)
 aimBone(finger,finger.children[0],point,w*.96)
 }
 }
 let min=Math.min(wp(b.footL_154).y,wp(b.footR_159).y)
 if(!G.air&&i!==5&&!(h===hero?G.ko:R.ko))r.m.position.y+=THREE.MathUtils.clamp((h.root.position.y+.092-min)/h.root.scale.y,-.15,.15)
}
function vPulse(i,p,scale){
 let m=vGlobes[i];m.userData.corona.uniforms.phase.value=T;m.visible=true;m.position.copy(p);m.scale.setScalar(scale);m.rotation.set(T*3,T*5,T*1.7)
}
function vStrike(k,dt){
 const v=voidState,t=k.t+=dt,i=k.limit,rel=[.62,.49,1.21,.42,.86,.18][i]
 G.heading=turnTo(G.heading,k.face,dt*14)
 let f=heroFwd(),p=G.pos.clone().setY(1.32+G.y),b=hero.retarget.bones
 if(i===5&&k.hand===2&&t<rel){let fist=wp(b.handL_116);burst(fist,4,0xff2851,1,.16);zap(fist,p,0xbe1851,.15,.07)}
 if(i===5&&t<rel){let d=nearestTarget(f,3.7);if(d&&Math.hypot(d.x-p.x,d.z-p.z)>1.24)G.pos.addScaledVector(f,dt*4.55)}
 if(t<rel){
 if(i<3)for(let j of i===2?[0,1]:[i]){
 let hand=wp(b[j?'handR_141':'handL_116'])
 if(i===2){
 let merge=sat(t,.52,1.21)
 hand.addScaledVector(xyz(f.z,0,-f.x),(j?-1:1)*.43*(1-merge));hand.y+=.2*Math.sin(t*6+j*Math.PI)
 if(j===1&&t>.72)zap(vGlobes[0].position,hand,0xce91ff,.11,.08)
 }
 if(i===2)hand.lerp(p.clone().addScaledVector(f,1),sat(t,.52,1.21))
 vPulse(j,hand,.08+.22*t/rel);burst(hand,2,vColors[j],.62,.21,0)
 }
 if(i===4&&t<.21)burst(wp(b.handR_141),4,0x98eaff,.33,.13)
 }else if(!k.done){
 k.done=true;vGlobes.forEach(o=>o.visible=false)
 if(i===4){
 v.time=6;v.actors=targets().filter(d=>!d.dead&&Math.hypot(d.x-G.pos.x,d.z-G.pos.z)<24)
 for(let d of v.actors){if(d.h){d.atk=null;d.down=0;d.inv=0;d.guard=0;d.vel.set(0,0,0);d.stun=6.05}}
 flash();sfx('break');rumble(.9,.85,400)
 }else if(i===3){sfx('charge')}
 else if(i===2){v.shot={from:p.addScaledVector(f,.9),f,t:0,hit:new Set()};sfx('blast');G.shake=.47}
 else if(i===5){
 let q=p.addScaledVector(f,1.18),fin=k.hand===2
 fxDamage('p',q.x,q.z,fin?1.72:1.3,fin?29:14,fin,fin?4:.5,fin?'giant':'punch',k.hit,q,false)
 if(fin){
 G.shake=.46;rumble(.8,.68,160);sfx('heavy')
 for(let j=0;j<8;j++){
 let a=j*Math.PI/4
 zap(q,q.clone().addScaledVector(xyz(f.z,0,-f.x),1.55*Math.sin(a)).addScaledVector(f,1.1).add(xyz(0,1.2*Math.cos(a),0)),j%2?0xff1644:0x6714ec,.29,.23)
 }
 ringFx(q,0xff1644,2.15)
 }
 burst(q,fin?45:14,0x8ae9ff,3,.28);sfx('whoosh')
 }else{
 let q=p.clone().addScaledVector(f,i===0?2:1)
 for(let d of targets()){
 let l=Math.hypot(d.x-p.x,d.z-p.z)
 if(d.dead||l>(i===0?14:8)||(d.x-p.x)*f.x+(d.z-p.z)*f.z<-.2)continue
 let a=xyz(d.x,1,d.z),dir=a.clone().sub(p).setY(0).normalize()
 zap(q,a,vColors[i],.33,.4);hitTarget(d,dir,i===0?21:39,i===0?.15:5,a,'giant')
 if(d.pos&&!d.ko&&!d.dead){d.atk=null;d.stun=Math.max(d.stun,.55);d.vel.set(0,0,0);v.drags.push({d,to:i===0?q.clone().setY(0):d.pos.clone().addScaledVector(dir,4.8),t:.42})}
 }
 ringFx(q,vColors[i],i===0?2.4:5);burst(q,82,vColors[i],7,.48);sfx('heavy');G.shake=.38
 }
 }
 if(t>rel+(i===4?.48:i===5?.23:.27)){
 G.atk=null;G.loco='';if(k.next!=null)castV(k.next);else if(k.chain&&k.hand!==2)castV(5)
 }
}
function vFrame(dt){
 const v=voidState
 v.cd=v.cd.map(c=>Math.max(0,c-dt));v.shield=Math.max(0,v.shield-dt)
 if(G.atk?.limit==null&&!v.shot&&!v.rival)vGlobes.forEach(o=>o.visible=false);if(G.ko||G.duel&&R.ko){v.time=0;v.actors=[]}
 veil.visible=v.shield>0
 if(veil.visible){veil.position.copy(G.pos).setY(G.y+1);veil.scale.set(1.02,1.32,1.02);veil.material.uniforms.clock.value=T}
 for(let drag of v.drags){
 let {d,to}=drag;drag.t-=dt
 if(!d.dead&&!d.ko){d.pos.lerp(to,1-Math.exp(-dt*9));solid(d.pos,.4);clampB(d.pos);d.x=d.pos.x;d.z=d.pos.z}
 }
 v.drags=v.drags.filter(a=>a.t>0)
 if(v.shot){
 let a=v.shot,s=a.t+=dt,q=a.from.clone().addScaledVector(a.f,20*s)
 vPulse(2,q,1.03);
 if((s%0.09)<dt){ringFx(q,0xa45bff,2.5);zap(q,q.clone().addScaledVector(a.f,-2.6).add(xyz(Math.sin(s*45),Math.cos(s*45),0)),0xc6a4ff,.24,.16)}
 burst(q,8,0xa547ff,3,.32,0)
 fxDamage('p',q.x,q.z,2.05,76,true,7,'giant',a.hit,q,false)
 if(s>1.28){v.shot=null;vGlobes[2].visible=false}
 }
 if(v.time>0){
 v.time=Math.max(0,v.time-dt)
 for(let d of v.actors)if(d.h&&!d.dead&&!d.ko){d.down=0;d.inv=0;d.h.root.position.copy(d.pos);d.x=d.pos.x;d.z=d.pos.z;d.stun=v.time+.05;d.atk=null;d.guard=0;d.vel.set(0,0,0)}
 if(v.time===0){flash();v.actors=[]}
 }
 $('voidHUD').hidden=!v.time&&!v.shield
 $('voidHUD').firstElementChild.textContent=v.time?'الفراغ اللانهائي':'اللانهائية'
 $('voidHUD').lastElementChild.style.transform='scaleX('+(v.time?v.time/6:v.shield/4.5)+')'
 document.body.classList.toggle('void',v.time>0)
}

// A real camera pass over the assets, with no automatic viewpoint changes in XR.
let opening=null
function finishIntro(){
 const o=opening;if(!o)return
 opening=null;o.release?.();o.el.remove();document.body.classList.remove('opening')
 controls.enabled=true;camera.fov=o.fov;camera.updateProjectionMatrix()
 camera.position.copy(o.eye);controls.target.copy(o.to);camera.lookAt(o.to);controls.update()
}
function beginIntro(){
 if(VR_MODE||!town.on||opening)return
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return toast('تقليل الحركة مفعّل')
 const el=document.createElement('div');el.id='film'
 el.innerHTML='<div><small>قرية الورق</small><strong>ظلال الجبل</strong></div><button>تخطّي ◀</button>'
 document.body.append(el);document.body.classList.add('opening');controls.enabled=false
 const o=opening={el,eye:camera.position.clone(),to:controls.target.clone(),fov:camera.fov,t:0}
 el.querySelector('button').onclick=finishIntro
 if(window.INTRO_FILM){
  const video=o.media=document.createElement('video');video.playsInline=true;video.muted=true;video.src=window.INTRO_FILM
  el.prepend(video)
  let timer
  o.release=()=>{
   clearTimeout(timer); video.onended=video.onerror=video.ontimeupdate=null
   video.pause();video.removeAttribute('src');video.load();video.remove();sound.remove()
   o.release=null;o.media=null
  }
  const fallback=()=>{if(opening===o&&o.media===video){o.release();o.t=0}}
  const watchdog=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(document.hidden)watchdog();else fallback()},12000)}
  video.onended=()=>{if(opening===o)finishIntro()}
  video.onerror=fallback;video.ontimeupdate=watchdog;watchdog()
  video.play().catch(fallback)
  const sound=document.createElement('button');sound.style.right='5%';sound.style.left='auto';sound.textContent='تشغيل الصوت'
  sound.onclick=()=>{video.muted=!video.muted;sound.textContent=video.muted?'تشغيل الصوت':'كتم الصوت'};el.append(sound)
 }
}
window.addEventListener('keydown',e=>{if(opening){e.stopImmediatePropagation();e.preventDefault();finishIntro()}},true)
function filmFrame(dt){
 const o=opening
 if(VRS.on||!town.on||navigator.getGamepads?.()?.[0]?.buttons.some(b=>b.pressed))return finishIntro()
 if(o.media)return
 if(!lf.heightside&&o.t===0){o.wait=(o.wait||0)+dt;if(o.wait<1.6){renderer.render(scene,camera);return}}
 o.t+=Math.min(.36,dt);const t=o.t
 if(t>7.2)return finishIntro()
 const a=sat(t,0,4.3),b=sat(t,4.3,7.2)
 if(t<4.3){
 camera.position.set(-6+7*a,18-11*a,15-20*a)
 camera.lookAt(0,19-9*a,-93);camera.fov=43-4*a
 }else{
 camera.position.copy(xyz(-4,3.4,54).lerp(o.eye,b));camera.lookAt(xyz(0,2.4,39).lerp(o.to,b));camera.fov=44+11*b
 }
 camera.updateProjectionMatrix();o.el.style.setProperty('--fade',Math.min(1,t*2,(7.2-t)*2,Math.abs(t-4.3)*5))
 updateWoods();composer.render()
}
function autumn(group){
 const leaves=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshLambertMaterial(),154),obj=new THREE.Object3D()
 leaves.frustumCulled=false;group.add(leaves)
 for(let j=0;j<154;j++)leaves.setColorAt(j,new THREE.Color([0xf8a338,0xb63414,0xe67726,0xf3be65][j%4]))
 town.wind=()=>{
 for(let j=0;j<154;j++){
  const h=1-((T*.093+(j*.618)%1)%1),z=(j*31.05)%104-63
  obj.position.set(8*Math.sin(12*j)+3.4*Math.sin(T*.79+j),.08+h*10,z+2*Math.sin(j+T*.44))
  obj.scale.set(.041,.009,.076);obj.rotation.set(j+T,2*T+j,3*j+.88*T);obj.updateMatrix();leaves.setMatrixAt(j,obj.matrix)
 }
 leaves.instanceMatrix.needsUpdate=true
 }
 town.wind()
}

const _sh = new THREE.Vector3();

// ---------- مدينة النيون المحرّمة: ساحة قتال تختار فيها خصمك ----------
const NEON_STORY = 'قبل ألف سنة، بعد آخر حرب نينجا، بنى شيوخ الشاكرا مدينة من الزجاج والنيون فوق أرض المعركة نفسها، وختموا فيها أرواح كل الأساطير اللي سقطت. يقولون إن أبراجها تشرب طاقة كل مقاتل يطيح فيها، وعشان كذا أنوارها ما تنطفي أبداً. ما يدخلها إلا اللي يتحدى أسطورة، وما يطلع منها إلا واحد.';
const NEON_FOES = {
  gojo: { name: 'غوجو ساتورو', note: 'اللانهائية • الأقوى', hp: 340, techs: ['bolt3', 'firering'], rim: 0x6fb8ff, base: 'gojo', dress: 'gojo' },
  madara: { name: 'مادارا أوتشيها', note: 'شبح قمر الدم', hp: 420, techs: ['firering', 'fire', 'bolt3'], rim: 0xff365c, base: 'madara' },
  itachi: { name: 'إيتاشي أوتشيها', note: 'نار الأماتيراسو', hp: 300, techs: ['firering', 'fire', 'bolt'], rim: 0xff4040, base: 'raad', dress: 'itachi' },
  deku: { name: 'ميدوريا', note: 'ون فور أول', hp: 280, techs: ['bolt', 'fire'], rim: 0x28ff9b, base: 'deku', dress: 'deku' },
  boruto: { name: 'بوروتو', note: 'نينجا العاصفة', hp: 260, techs: ['bolt', 'bolt3'], rim: 0x7fd6ff, base: 'boruto' },
  raad: { name: 'رعد', note: 'نينجا الرعد', hp: 220, techs: ['bolt'], rim: 0xb78cff, base: 'raad' },
  saqr: { name: 'صقر', note: 'سيّاف الحجر', hp: 220, techs: ['fire'], rim: 0x5fd4ff, base: 'saqr' },
};
const NEON = { opp: 'gojo', city: null, loading: null, lights: [] };
function neonMenu() {
  panel('🌃 مدينة النيون المحرّمة', NEON_STORY + '   •   اختر الأسطورة اللي تبي تتحداها:',
    [...Object.entries(NEON_FOES).filter(([k]) => k !== 'gojo' || true).map(([k, f]) => [f.name, f.note + '  •  صحة ' + AR(f.hp), () => enterNeon(k)]),
     ['عودة', 'الرحلات', book]]);
}
function loadNeonCity() {
  if (NEON.loading) return NEON.loading;
  const lite = LOW_VR || matchMedia('(pointer:coarse)').matches;
  const ld = new GLTFLoader(), draco = new DRACOLoader();
  // نسخة الموقع فيها مجلد draco جنب الصفحة، ونسخة التطوير تاخذه من jsdelivr
  draco.setDecoderPath(document.querySelector('script[src="game.js"]') ? 'draco/' : 'three/addons/libs/draco/gltf/');
  ld.setDRACOLoader(draco);
  NEON.loading = ld.loadAsync(lite ? 'city/neon-lite.glb' : 'city/neon.glb').then(g => {
    const grp = new THREE.Group(), m = g.scene;
    // الشارع الرئيسي يصير على طول محور z، ونقطة القتال في وسطه
    m.scale.setScalar(8); m.rotation.y = Math.PI / 2; grp.add(m); grp.position.set(1.6, 0, 16);
    m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; const mt = o.material; if (mt?.emissive && mt.emissiveIntensity !== undefined) mt.emissiveIntensity = Math.max(mt.emissiveIntensity, 1.4); } });
    // أرضية أسفلت لامعة بخطوط نيون (المدينة ما فيها أرض تحت الشارع)
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
    x.fillStyle = '#100c18'; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) { x.fillStyle = Math.random() < 0.5 ? '#1a1526' : '#0a0810'; x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2); }
    x.strokeStyle = '#ff2bd6'; x.lineWidth = 6; x.shadowColor = '#ff2bd6'; x.shadowBlur = 18; x.beginPath(); x.moveTo(40, 0); x.lineTo(40, 512); x.moveTo(472, 0); x.lineTo(472, 512); x.stroke();
    x.strokeStyle = '#2bf3ff'; x.shadowColor = '#2bf3ff'; x.setLineDash([40, 40]); x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 512); x.stroke();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 12); tex.anisotropy = 8;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(13, 240), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.6, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.35 }));
    road.rotation.x = -Math.PI / 2; road.position.y = 0.004; road.receiveShadow = true;
    const base = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x07050c, roughness: 0.9 }));
    base.rotation.x = -Math.PI / 2; base.position.y = -0.02;
    const holder = new THREE.Group(); holder.add(grp, road, base);
    // أضواء نيون حول ساحة القتال
    [[0xff2bd6, -5, 2], [0x2bf3ff, 5, -2], [0x8a4bff, 0, -9]].forEach(([col, px, pz]) => { const l = new THREE.PointLight(col, 18, 26, 1.6); l.position.set(px, 4, pz); holder.add(l); });
    // جزيئات مطر خفيف
    const n = LOW_VR ? 500 : 1500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 30, Math.random() * 22, (Math.random() - 0.5) * 40], i * 3);
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: 0x9fdcff, size: 0.05, transparent: true, opacity: 0.6, depthWrite: false })); rain.name = 'neonRain'; holder.add(rain);
    NEON.city = holder; return holder;
  });
  NEON.loading.catch(() => { NEON.loading = null; });
  return NEON.loading;
}
async function enterNeon(opp) {
  if (lf.busy || vortex) return;
  const F = NEON_FOES[opp] || NEON_FOES.gojo; NEON.opp = opp in NEON_FOES ? opp : 'gojo';
  lf.busy = true; shut(); toast('نفتح مدينة النيون المحرّمة…');
  try {
    const baseId = F.base, extra = F.dress ? loadL(F.dress) : null;
    const [city, data] = await Promise.all([loadNeonCity(), getHero(baseId), extra]);
    if (town.on) enterArena();
    await startDuel();
    // نبدّل الخصم بالأسطورة اللي اخترتها
    if (R.h) scene.remove(R.h.root);
    let h;
    if (HEROES[baseId] && baseId !== hero.id) {
      h = cache[baseId].built || (cache[baseId].built = buildHero(baseId, data));
      Object.values(h.acts).forEach(a => a.stop()); h.cur = null; h.ninja = 0;
      if (F.dress && !h.retarget) dress(h, F.dress, await extra);
      styleHero(h, baseId); h.root.scale.setScalar(S.heights[baseId] || HEROES[baseId].h);
    } else {
      h = cloneChar(baseId, { rim: F.rim, rimK: 0.9 });
      if (F.dress) dress(h, F.dress, await extra);
    }
    setRim(h, F.rim); scene.add(h.root);
    lf.prevSky = scene.background; lf.battle = 'neon'; lf.stage = city;
    Object.assign(R, { h, id: baseId, hp: F.hp, max: F.hp, techs: F.techs.slice(), boss: false });
    R.pos.set(0, 0, -3.4); R.heading = 0; R.x = R.pos.x; R.z = R.pos.z; h.root.position.copy(R.pos); h.root.rotation.y = 0;
    playOn(h, R, 'idle', { loco: 'idle', fade: 0 });
    G.bound = 5.6; G.bc.set(0, 0, 0);
    ARENA_OBJS.forEach(m => m.visible = false); scene.children[0].visible = false; dummies.forEach(d => (d.g.visible = false));
    COLS = { c: [], s: [], b: [], river: false };
    scene.add(city); scene.background = new THREE.Color(0x07040f);
    scene.fog = new THREE.FogExp2(0x1a0d2e, 0.011); hemi.intensity = 0.7; bloom.strength = 0.62;
    $('rn').textContent = F.name; updBars();
    document.body.classList.add('missionL');
    banner('مدينة النيون المحرّمة', 'أنت ضد ' + F.name, 'gold');
    setTimeout(() => toast('أبراجها تشرب طاقة كل مقاتل يطيح… ما يطلع منها إلا واحد'), 3800);
  } catch (e) { console.error(e); toast('تعذّر فتح مدينة النيون، جرّب مرة ثانية'); if (G.duel) endDuel(); enterTown(); }
  finally { lf.busy = false; }
}
function neonTick(dt) {
  const r = NEON.city?.parent && NEON.city.getObjectByName('neonRain'); if (!r) return;
  const p = r.geometry.attributes.position, a = p.array;
  for (let i = 1; i < a.length; i += 3) { a[i] -= dt * 14; if (a[i] < 0) a[i] += 22; }
  p.needsUpdate = true;
}

// ---------- مشاهدة معركة العظماء: غوجو ضد مادارا، القتال تلقائي والكاميرا سينمائية ----------
const WATCH = { on: false, starting: false, next: 0, combo: 0, blockT: 0, side: 1, sideT: 0, dom: false, shot: 0, shotT: 0, ang: 0, cam: new THREE.Vector3(), tgt: new THREE.Vector3(), snap: true, slowT: 0, over: 0, leapT: 0, lastPhase: 1 };
window.__watchOn = false;
const wv = new THREE.Vector3(), wv2 = new THREE.Vector3();
async function watchBattle() {
  if (WATCH.starting || lf.busy || vortex) return;
  WATCH.starting = true; shut?.();
  try {
    if (hero?.id !== 'gojo') { toast('نجهّز غوجو…'); await setHero('gojo'); }
    WATCH.on = window.__watchOn = true; WATCH.dom = false; WATCH.over = 0; WATCH.snap = true; WATCH.shot = 0; WATCH.shotT = 3.5; WATCH.lastPhase = 1;
    document.body.classList.add('watching'); $('watchHud').hidden = false; $('watchEnd').hidden = true;
    await challenge('moon');
    if (!L.active || !R.on) throw Error('moon');
    R.hp = R.max = 520; G.max = G.hp = 100; G.heals = 6; updBars();
    $('vcD').textContent = 'معركة العظماء'; $('vcN').textContent = 'غوجو  ✕  مادارا';
    banner('معركة العظماء', 'غوجو ساتورو ضد مادارا أوتشيها', 'gold');
  } catch (e) { console.warn(e); stopWatch(true); toast('ما قدرنا نفتح ساحة المعركة، جرّب مرة ثانية'); }
  finally { WATCH.starting = false; }
}
function stopWatch(goHome) {
  WATCH.on = window.__watchOn = false; G.joy.x = G.joy.y = 0; G.sprintHeld = G.blockHeld = false; G.slow = 1;
  document.body.classList.remove('watching'); $('watchHud').hidden = true; $('watchEnd').hidden = true;
  if (goHome) { if (W.fight) endWorldFight(); enterTown(); }
}
// وين الخطر: علامة ضربة مادارا أو النيازك
function watchDanger() {
  let best = null, bd = 1e9;
  if (apex.move?.aim) { const a = apex.move, d = Math.hypot(a.aim.x - G.pos.x, a.aim.z - G.pos.z); if (d < a.radius + 1.6) { best = a.aim; bd = d; } }
  for (const m of L.meteors) if (m.t > 0 && m.circle.visible) { const p = m.circle.position, r = m.circle.scale.x || 2, d = Math.hypot(p.x - G.pos.x, p.z - G.pos.z); if (d < r + 1.4 && d < bd) { best = p; bd = d; } }
  return best;
}
function watchLeap() { // يطير فوق ويضرب الأرض
  if (G.air || G.atk || G.stun > 0 || G.ko || G.cd > 0) return;
  jump(); if (!G.air) return; G.vy = 12.5; G.dive = true; WATCH.leapT = T; watchShot(4, 1.6);
}
function watchPilot(dt) {
  if (!WATCH.on) return;
  if (WATCH.slowT > 0) { WATCH.slowT -= dt; if (WATCH.slowT <= 0) G.slow = 1; }
  // المعركة خلصت ورجعنا للقرية: نرجّع التحكم لك ونخلي زر الإعادة
  if (!L.active || !R.on) { if (!WATCH.starting) { if (!WATCH.over) WATCH.over = 1; if (WATCH.over === 1) { WATCH.over = 2; G.slow = 1; document.body.classList.remove('watching'); $('watchEnd').hidden = false; } } return; }
  G.joy.x = G.joy.y = 0; G.sprintHeld = false; G.blockHeld = false;
  if (R.ko || G.ko) { if (!WATCH.over) { WATCH.over = 1; setTimeout(() => { if (WATCH.on) $('watchEnd').hidden = false; }, 2600); banner(R.ko ? 'غوجو انتصر' : 'مادارا انتصر', R.ko ? 'اللانهائية ما تنكسر' : 'قمر الدم أقوى الليلة', 'gold'); } return; }
  if (G.cd > 0 || G.lock) return;
  // مادارا يتحول (سوسانو): لقطة قريبة وبطء
  if (R.phase !== WATCH.lastPhase) { WATCH.lastPhase = R.phase; watchShot(2, 2.6); watchSlow(0.35, 1.2); }
  const to = wv.copy(R.pos).sub(G.pos).setY(0), d = to.length() || 0.01; to.divideScalar(d);
  const perp = wv2.set(-to.z, 0, to.x);
  if (T > WATCH.sideT) { WATCH.side = Math.random() < 0.5 ? -1 : 1; WATCH.sideT = T + 1.5 + Math.random() * 2; }
  const move = new THREE.Vector3(); let sprint = false;
  const danger = watchDanger();
  if (danger) { move.set(G.pos.x - danger.x, 0, G.pos.z - danger.z).normalize().addScaledVector(perp, 0.5 * WATCH.side); sprint = true; }
  else if (d > 7.5) { move.copy(to); sprint = true; }
  else if (d > 3) move.copy(to).multiplyScalar(0.45).addScaledVector(perp, 0.8 * WATCH.side);
  else if (d < 1.3) move.copy(to).multiplyScalar(-0.6);
  // الصد: مادارا يضرب وهو قريب
  if (R.atk && d < 3.2 && WATCH.blockT <= 0 && !G.atk && Math.random() < dt * 6) WATCH.blockT = 0.45 + Math.random() * 0.3;
  if (WATCH.blockT > 0) { WATCH.blockT -= dt; G.blockHeld = true; move.set(0, 0, 0); sprint = false; }
  // القرارات
  const v = voidState, ready = i => v.cd[i] <= 0;
  if (!G.atk && !G.air && !G.blockHeld && T > WATCH.next) {
    WATCH.next = T + 0.3 + Math.random() * 0.45;
    const r = Math.random();
    if (G.hp < G.max * 0.35 && G.heals > 0 && r < 0.5) useHeal();
    else if (R.phase >= 2 && !WATCH.dom && ready(4)) { castV(4); WATCH.dom = true; watchShot(5, 4.5); watchSlow(0.4, 1); }
    else if (ready(3) && (danger || G.hp < G.max * 0.55) && r < 0.45) { castV(3); watchShot(1, 2); }
    else if (d < 2.6) { if (r < 0.22) watchLeap(); else { castV(5); WATCH.combo = 2 + Math.floor(Math.random() * 3); } }
    else if (d < 10 && ready(2) && r < 0.3) { castV(2); watchShot(3, 3); watchSlow(0.45, 0.8); }
    else if (d < 9 && ready(0) && r < 0.55) castV(0);
    else if (d < 7 && ready(1) && r < 0.55) castV(1);
    else if (d < 6.5 && r < 0.25) watchLeap();
  }
  if (WATCH.combo > 0 && G.atk?.limit === 5 && G.atk.t > 0.18 && !G.atk.chain) { castV(5); WATCH.combo--; }
  // نحول الاتجاه لعصا تحكم نسبةً للكاميرا (نفس حساب moveInput)
  if (move.lengthSq() > 1e-4) {
    move.normalize();
    const cf = VRS.on ? VRS.fwd.clone() : new THREE.Vector3().subVectors(controls.target, camera.position).setY(0).normalize();
    const cr = new THREE.Vector3(-cf.z, 0, cf.x);
    G.joy.y = -move.dot(cf); G.joy.x = move.dot(cr); G.sprintHeld = sprint;
  }
}
function watchSlow(k, t) { G.slow = k; WATCH.slowT = t; }
function watchShot(i, t) { if (WATCH.shot !== i) WATCH.snap = true; WATCH.shot = i; WATCH.shotT = t || 3 + Math.random() * 2; }
// الكاميرا: لقطات تتبدل، تتبع الاثنين وتقرب وقت الحركات الكبيرة
function watchCam(dt) {
  if (!WATCH.on || !L.active || !R.on) return;
  WATCH.shotT -= dt;
  if (WATCH.shotT <= 0) { const pick = [0, 0, 1, 2, 3, 4]; let n; do n = pick[Math.floor(Math.random() * pick.length)]; while (n === WATCH.shot && Math.random() < 0.7); watchShot(n, 3.5 + Math.random() * 2.5); }
  const gy = (G.y || 0), mid = new THREE.Vector3().addVectors(G.pos, R.pos).multiplyScalar(0.5); mid.y = 1.3 + gy * 0.5;
  const to = new THREE.Vector3().subVectors(R.pos, G.pos).setY(0); const sep = to.length() || 1; to.divideScalar(sep);
  const side = new THREE.Vector3(-to.z, 0, to.x);
  const pos = new THREE.Vector3(), tgt = mid.clone();
  WATCH.ang += dt * 0.22;
  switch (WATCH.shot) {
    case 1: // ورا غوجو
      pos.copy(G.pos).addScaledVector(to, -3.2).addScaledVector(side, 1.2).setY(1.9 + gy); tgt.copy(R.pos).setY(2.1); break;
    case 2: // ورا مادارا (أطول)
      pos.copy(R.pos).addScaledVector(to, 3.6).addScaledVector(side, -1.4).setY(3.1); tgt.copy(G.pos).setY(1.3 + gy); break;
    case 3: // زاوية واطية بطولية
      pos.copy(mid).addScaledVector(side, sep * 0.6 + 4.2).setY(0.45); tgt.y = 1.9 + gy * 0.6; break;
    case 4: // من فوق (الطيران)
      pos.copy(mid).addScaledVector(side, 5).addScaledVector(to, -2).setY(7.5 + gy); tgt.y = 1 + gy; break;
    case 5: // المجال: يدور قريب حول غوجو
      pos.set(G.pos.x + Math.sin(WATCH.ang * 3) * 3.4, 1.7, G.pos.z + Math.cos(WATCH.ang * 3) * 3.4); tgt.copy(G.pos).setY(1.5); break;
    default: { // تدور حولهم من بعيد
      const r = 6.5 + sep * 0.8; pos.set(mid.x + Math.sin(WATCH.ang) * r, 2.8 + Math.sin(WATCH.ang * 0.7) * 0.8, mid.z + Math.cos(WATCH.ang) * r); }
  }
  // ما ننزل تحت الأرض ولا نطلع برا الساحة كثير
  pos.y = Math.max(0.35, pos.y); const pr = Math.hypot(pos.x, pos.z); if (pr > 17) { pos.x *= 17 / pr; pos.z *= 17 / pr; }
  if (VRS.on) { // في النظارة: لقطات ثابتة بدون حركة عشان ما تدوخ
    if (WATCH.snap) { WATCH.cam.copy(pos); WATCH.tgt.copy(tgt); WATCH.snap = false; }
    WATCH.tgt.lerp(tgt, 1 - Math.exp(-dt * 2));
  } else if (WATCH.snap) { WATCH.cam.copy(pos); WATCH.tgt.copy(tgt); WATCH.snap = false; }
  else { const k = 1 - Math.exp(-dt * 3.2); WATCH.cam.lerp(pos, k); WATCH.tgt.lerp(tgt, 1 - Math.exp(-dt * 5)); }
  camera.position.copy(WATCH.cam); controls.target.copy(WATCH.tgt); camera.lookAt(WATCH.tgt);
}
{
  const hudW = document.createElement('div'); hudW.id = 'watchHud'; hudW.hidden = true;
  hudW.innerHTML = '<b>👑 معركة العظماء</b><span>غوجو ✕ مادارا</span><button type="button" id="watchCamB">🎥 لقطة ثانية</button><button type="button" id="watchSlowB">🐢 بطيء</button><button type="button" id="watchExit">خروج</button><div id="watchEnd" hidden><button type="button" id="watchAgain">↻ شاهدها مرة ثانية</button></div>';
  document.body.appendChild(hudW);
  const st = document.createElement('style');
  st.textContent = `#watchHud{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:8;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;background:#140b16e0;border:1px solid #f2b84b88;border-radius:16px;padding:8px 14px;color:#fff;font:15px Tajawal,Tahoma,sans-serif;max-width:94vw}
#watchHud[hidden]{display:none}#watchHud b{color:#f2b84b;font:700 18px "Reem Kufi",Tajawal,sans-serif}#watchHud button{min-height:42px;padding:0 12px;border-radius:10px;border:1px solid #ffffff33;background:#ffffff14;color:#fff;font:700 14px Tajawal,Tahoma,sans-serif;cursor:pointer}
#watchHud button.on{background:#f2b84b;color:#1d1206}#watchEnd{flex-basis:100%;display:flex;justify-content:center}#watchEnd[hidden]{display:none}#watchAgain{background:linear-gradient(90deg,#f2b84b,#e0703e)!important;color:#1d1206!important;min-height:48px!important;font-size:16px!important}
body.watching #hud .top,body.watching #techbar,body.watching #heal,body.watching #pw,body.watching #joy,body.watching #pads,body.watching #help,body.watching #toolsL,body.watching #ledger,body.watching #stormHud{display:none!important}
#watchBtn{width:100%;margin-top:8px;min-height:52px;font-size:17px;background:linear-gradient(90deg,#3b1d6e,#a0213c);color:#fff}#neonBtn{width:100%;margin-top:8px;min-height:52px;font-size:17px;background:linear-gradient(90deg,#ff2bd6,#2b6bff);color:#fff}`;
  document.head.appendChild(st);
  $('watchCamB').onclick = () => watchShot((WATCH.shot + 1) % 5, 6);
  $('watchSlowB').onclick = e => { const on = !e.currentTarget.classList.contains('on'); e.currentTarget.classList.toggle('on', on); G.slow = on ? 0.45 : 1; WATCH.slowT = on ? 1e9 : 0; };
  $('watchExit').onclick = () => stopWatch(true);
  $('watchAgain').onclick = async () => { stopWatch(true); await new Promise(r => setTimeout(r, 400)); watchBattle(); };
  // زر في لوحة البطل
  const wb = document.createElement('button'); wb.className = 'btn'; wb.id = 'watchBtn'; wb.type = 'button'; wb.textContent = '👑 مشاهدة معركة العظماء';
  wb.onclick = () => watchBattle();
  const anchor = $('trailerBtn') || $('world'); anchor?.insertAdjacentElement('afterend', wb);
  const nb = document.createElement('button'); nb.className = 'btn'; nb.id = 'neonBtn'; nb.type = 'button'; nb.textContent = '🌃 مدينة النيون المحرّمة';
  nb.onclick = () => { if (!town.on && !G.on) enterTown(); setTimeout(neonMenu, 0); }; wb.insertAdjacentElement('afterend', nb);
  addEventListener('keydown', e => { if (WATCH.on && e.code === 'Escape') { e.stopImmediatePropagation(); stopWatch(true); } }, true);
}

renderer.setAnimationLoop(() => {
  clock.update(); const rawDt = clock.getDelta(), dt = Math.min(0.05, rawDt); T += dt; if (lite.on) lite.frame(rawDt, window.__vrSession?.frameRate || 72); probe?.(rawDt); window.__q?.frame(rawDt, VRS.on, !!(hero && G.on && !opening && !lf.busy && $('journal').hidden && doors.hidden));
  if(opening){town.wind?.();filmFrame(rawDt);return}
  pollPad();if(VRS.on)VRS.update();if(lf.busy||!$('journal').hidden||!doors.hidden){if(VRS.on)VRS.render();return}leafFrame(dt);gateUpdate(dt);window.__storm?.update(dt);if(lf.battle==='neon')neonTick(dt);
  if (G.on && hero) {
    watchPilot(dt);
    arenaUpdate(dt);
    controls.update();
    watchCam(dt);
  } else {
    controls.update();
    if (hero) {
      hero.mixer.update(dt);
      const isN = S.move === 'ninja';
      hero.ninja += ((isN ? 1 : 0) - hero.ninja) * Math.min(1, dt * 6);
      ninjaOverlay(hero, hero.ninja, T);
    }
    // الأرض تتحرك تحت القدمين وقت المشي والجري
    const mv = { walk: 0.55, run: 1.9, ninja: 2.6 }[S.move] || 0;
    groundTex.offset.y += dt * mv * 0.5;
    // خطوط السرعة
    const sOn = S.move === 'ninja' ? 0.55 : S.move === 'run' ? 0.25 : 0;
    speed.m.opacity += (sOn - speed.m.opacity) * Math.min(1, dt * 4);
    if (speed.m.opacity > 0.01) {
      speed.data.forEach((d, i) => {
        d.z += dt * 18; if (d.z > 6) { d.z = -8; d.x = (Math.random() - 0.5) * 5; d.y = 0.2 + Math.random() * 2.4; }
        const p = speed.pos; p.set([d.x, d.y, d.z, d.x, d.y, d.z - d.l], i * 6);
      });
      speed.lines.geometry.attributes.position.needsUpdate = true;
    }
    const aOn = S.move === 'cast' ? 1 : 0;
    aura.k += (aOn - aura.k) * Math.min(1, dt * 3);
  }
  // الطاقة
  aura.m.opacity = aura.k * (G.on ? 0.5 : 0.75); aura.light.intensity = aura.k * (G.on ? 1.6 : 3.5); ringMat.opacity = aura.k * 0.7;
  ring.scale.setScalar(1 + Math.sin(T * 4) * 0.06);
  if (aura.k > 0.01) {
    const ht = (hero && hero.root.scale.x) || 1.8;
    for (let i = 0; i < aura.n; i++) {
      const s = aura.seed; const ph = (s[i * 3 + 1] + T * 0.45) % 1;
      const a = s[i * 3] + T * (1.6 + s[i * 3 + 2]) + ph * 3;
      const r = s[i * 3 + 2] * (1 - ph * 0.5) * (ht / 1.8);
      aura.pos.set([Math.cos(a) * r, ph * ht * 1.1, Math.sin(a) * r], i * 3);
    }
    aura.pts.geometry.attributes.position.needsUpdate = true;
  }
  motes.rotation.y += dt * 0.02;
  // الفوانيس تنطفي برا الساحة: نخفيها بدل شدة صفر عشان ما تكلف كرت الشاشة
  for (const l of lanternLights) { const on = !(G.world||town.on); if (l.visible !== on) l.visible = on; if (on) l.intensity = 5 + Math.sin(T * 7 + l.position.x) * 0.6; }
  // اهتزاز الكاميرا مع الضربات
  G.shake = Math.max(0, G.shake - dt * 2.2);
  const sh = G.shake * G.shake * 0.22;
  _sh.set(Math.sin(T * 53) * 0.6 + Math.sin(T * 31) * 0.4, Math.sin(T * 47 + 1) * 0.6 + Math.sin(T * 29) * 0.4, Math.sin(T * 41 + 2) * 0.6 + Math.sin(T * 37) * 0.4).multiplyScalar(sh * 0.5);
  camera.position.add(_sh);
  if(G.world) W.panorama.position.set(camera.position.x,camera.position.y+49,camera.position.z);
  if(hero){bladeStep();if(G.atk?.ofa===0&&G.atk.t<.44){
 let dir=heroFwd();aimBone(hero.bones.RightArm,hero.bones.RightForeArm,dir,.94);aimBone(hero.bones.RightForeArm,hero.bones.RightHand,dir,.94)
 }poseRig(hero)}if(R.on)poseRig(R.h)
 if(town.on&&town.sitting){key.position.set(-14,21,10);key.target.position.set(0,0,0)}
  // Lift the orbit for upward looks, keeping the rendered viewpoint above ground.
  updateWoods();const townEye=camera.position.clone()
  if(town.on&&!town.sitting&&!vortex){
    const dest=controls.target
    let delta=townEye.clone().sub(dest)
    for(let i=1;i<=26;i++){
      let p=dest.clone().addScaledVector(delta,i/26)
      if(offices.on?offices.out(p):townFloor(p.x,p.z)>p.y-.45){
       camera.position.copy(dest).addScaledVector(delta,Math.max(.21,(i-1)/26))
       if(!offices.on)camera.position.y+=.19
       break
      }
    }
  }
  const lift=G.on&&!W.cine?Math.max(0,.34-camera.position.y):0
  camera.position.y+=lift
  if(vortex?.cosmic){if(VRS.on)VRS.renderSky(cosmos.sky,cosmos.cam.position);else renderer.render(cosmos.sky,cosmos.cam)}else showVoid()
  camera.position.y-=lift;camera.position.copy(townEye)
  camera.position.sub(_sh);
});

// ---------- الجودة التلقائية ----------
window.__q = initQuality({ renderer, scene, composer, bloom, shadowLight: key, resize, toast, $ });
// ---------- تحكم اليد بالكاميرا ----------
window.__hand = initHandControl({ G, $, toast, startAttack, slotTech, startUlt, jump, canAct: () => G.on, storm: () => window.__storm, onDialog: () => { if (W.dlg) { nextDlg(); return true; } return false; } });
// قبضة العاصفة: إشارات اليد تكسّر القرية (بالكاميرا أو يدين الـVR)
window.__storm = initStorm({ scene, camera, renderer, G, $, toast, low: LOW_VR, getHero: () => hero, heroId: () => S.hero, heroName: () => HEROES[S.hero]?.name || '',
  handOn: () => !!window.__hand?.on, vrRig: () => VRS.rig, floor: (x, z) => town.on ? townFloor(x, z) : G.pos.y,
  cityParts: () => { if (!town.on) return []; lite.release(); const a = []; for (const o of town.g.children) if (o.userData.city) a.push(o); return a; },
  anim: k => { try { if (G.on && hero && !G.atk) startAttack(k); } catch (e) {} } });
if (VR_MODE) window.__vr = initVR({ renderer, scene, camera, G, getHero: () => hero, $, toast, startAttack, slotTech, startUlt, jump, useHeal, interact, nextDlg, W, inWorld: () => G.world,
  travel: () => mapBook(), shadowLight: key, heroPanel: () => $('heroX').click(),
  talkTown: () => { if (town.on && !G.world && lf.near) { visit(lf.near); return true; } return false; },
  nearName: () => G.world ? (W.near && !W.dlg ? W.near.label : '') : offices.on ? offices.text() : (town.on && lf.near ? stops[lf.near][2] + ' • ' + stops[lf.near][3] : '') });
// ---------- البداية ----------
if(new URLSearchParams(location.search).has('duel')&&!VR_MODE){
 renderer.setAnimationLoop(null);renderer.setPixelRatio(1);renderer.shadowMap.enabled=false;controls.enabled=false
 await versus({THREE,canvas,scene,camera,renderer,frame(dt){T+=dt;clothFlow.value.set(T,0)},async load(){
  const [arena,skin,bo,de]=await Promise.all([loadL('exam'),loadL('deku'),getHero('boruto'),getHero('deku')])
  for(const o of scene.children)if(!o.isLight)o.visible=false
  scene.background=new THREE.Color(0xa9d8ef);scene.fog=new THREE.FogExp2(0xe4cfb4,.011)
  arena.scene.scale.setScalar(.072);arena.scene.position.y=-.018;scene.add(arena.scene)
  const boruto=buildHero('boruto',bo),deku=buildHero('deku',de);dress(deku,'deku',skin)
  for(const h of [boruto,deku]){h.root.scale.setScalar(h.H.h);h.root.visible=false;scene.add(h.root);h.outlines.forEach(m=>m.visible=false)
   const light=h.spark=new THREE.Mesh(new THREE.IcosahedronGeometry(.19,2),new THREE.MeshBasicMaterial({color:h===deku?0x39ffc0:0x4bbaff,wireframe:true}));scene.add(light);light.visible=false
  }
  return {boruto,deku}
 },pose(h,a,t,dt,i){
   let age=(t-a.attack)/1000,active=age<.51,clip=active?(a.move===2?'box_02':'box_01'):a.axis?'run':'idle'
   if(h.last!==clip||h.swing!==a.attack){playOn(h,{},clip,{fade:.09,from:active?.2:0,ts:active?1.75:1});h.last=clip;h.swing=a.attack}
   h.mixer.update(dt);guardOverlay(h,a.guard?1:0)
   if(h.id==='boruto'){
    h.netSlash=active?{a:{time:1.32+age*(a.move===2?2:3.2)},A:{edge:a.move===2?2:0,hit:1.93,from:1.23}}:null
    swordPose(h,true)
   }else{R.heading=h.root.rotation.y;poseRig(h)}
   h.root.rotation.z=(t-a.hit<180?.18:0)+(a.hp?0:1.34)
   h.spark.visible=active&&a.move===2
   if(h.spark.visible){h.spark.position.set(h.root.position.x+(i?-1:1)*(.48+age*9),1,0);h.spark.rotation.set(T*8,T*16,0);h.spark.scale.setScalar(1+age*3)}
 }})
}else{
try {
  await Promise.all([plantAssets(),setHero(HEROES[S.hero] ? S.hero : 'saqr', true)]);
} catch (e) {
  $('bootp').textContent = 'تعذر تحميل البطل: ' + e.message;
  throw e;
}
$('boot').remove();
if (location.search.includes('world')) enterWorld();
else if (location.search.includes('arena')) enterArena();
else enterTown();
if (/[?&]watch\b/.test(location.search)) setTimeout(watchBattle, 900);
}
}
