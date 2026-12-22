// يبسّط مجسّمات النظارة: يكتب فهارس مثلثات أقل فقط (game/lite/lite.bin) وما يلمس ملفات GLB الأصلية.
// التشغيل: node tools/simplify.mjs
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const JOBS = { village: [.45], gojo: [.3], naruto: [.34], sasuke: [.34], deku: [.3], itachi: [.6], shadow: [.42], momo: [.42], sage: [.25], boruto: [.22], madara: [.2] };
const SIZE = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }, N = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function glb(b) { const l = b.readUInt32LE(12); return { j: JSON.parse(b.toString('utf8', 20, 20 + l)), bin: b.subarray(28 + l) }; }
function read({ j, bin }, i) {
  const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = N[a.type], s = SIZE[a.componentType], st = v.byteStride || n * s, o0 = (v.byteOffset || 0) + (a.byteOffset || 0), out = new Float64Array(a.count * n);
  const get = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = bin[get](o0 + k * st + c * s);
  return out;
}
// تقليص الأضلاع بمقياس Quadric: كل رأس يندمج في رأس موجود، والدرزات (UV/نورمال) والحواف المفتوحة محفوظة.
export function simplify(pos, attrs, index, ratio, loose = false) {
  const nv = pos.length / 3, key = new Map(), P = new Int32Array(nv), W = new Int32Array(nv), wk = new Map();
  let lo = 1e9, hi = -1e9; for (const v of pos) { lo = Math.min(lo, v); hi = Math.max(hi, v); } const eps = (hi - lo) * 2e-5 || 1;
  for (let i = 0; i < nv; i++) {
    const a = Math.round(pos[i * 3] / eps) + ',' + Math.round(pos[i * 3 + 1] / eps) + ',' + Math.round(pos[i * 3 + 2] / eps); if (!key.has(a)) key.set(a, i); P[i] = key.get(a);
    let b = a; for (const [d, n] of attrs) for (let c = 0; c < n; c++) b += ',' + d[i * n + c].toFixed(3); if (!wk.has(b)) wk.set(b, i); W[i] = wk.get(b);
  }
  let T = []; for (let i = 0; i < index.length; i += 3) { const t = [W[index[i]], W[index[i + 1]], W[index[i + 2]]]; if (P[t[0]] !== P[t[1]] && P[t[1]] !== P[t[2]] && P[t[0]] !== P[t[2]]) T.push(t); }
  const goal = Math.max(4, Math.round(index.length / 3 * ratio)), q = new Map(), alive = new Uint8Array(T.length).fill(1), of = new Map();
  let live = T.length;
  const cross = (a, b, c) => { const x = pos[b * 3] - pos[a * 3], y = pos[b * 3 + 1] - pos[a * 3 + 1], z = pos[b * 3 + 2] - pos[a * 3 + 2], u = pos[c * 3] - pos[a * 3], v = pos[c * 3 + 1] - pos[a * 3 + 1], w = pos[c * 3 + 2] - pos[a * 3 + 2]; return [y * w - z * v, z * u - x * w, x * v - y * u]; };
  const addQ = (p, n, o, w) => { const d = -(n[0] * pos[o * 3] + n[1] * pos[o * 3 + 1] + n[2] * pos[o * 3 + 2]), e = [n[0], n[1], n[2], d], Q = q.get(p) || q.set(p, new Float64Array(10)).get(p); let k = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) Q[k++] += w * e[i] * e[j]; };
  const cost = (Q, p) => { const e = [pos[p * 3], pos[p * 3 + 1], pos[p * 3 + 2], 1]; let k = 0, s = 0; for (let i = 0; i < 4; i++) for (let j = i; j < 4; j++) s += (i === j ? 1 : 2) * Q[k++] * e[i] * e[j]; return Math.abs(s); };
  // الصورة لازم تبقى مكانها: نقارن UV النقطة المحذوفة بـUV نفس المكان على المثلث الجديد
  const uv = attrs.find(a => a[1] === 2)?.[0], TOL = .006;
  const fits = (u, next) => {
    if (!uv) return true; const best = new Map();
    for (const [i, m] of next) {
      const old = T[i].find(w => P[w] === u), n = cross(...m), nn = n[0] ** 2 + n[1] ** 2 + n[2] ** 2, b = [0, 1, 2].map(k => { const c = cross(u, m[(k + 1) % 3], m[(k + 2) % 3]); return (c[0] * n[0] + c[1] * n[1] + c[2] * n[2]) / nn; });
      const out = Math.max(0, ...b.map(v => -v)), c = b.map(v => Math.max(0, v)), t = c[0] + c[1] + c[2] || 1; let e = 0; for (let k = 0; k < 2; k++) e += Math.abs(uv[old * 2 + k] - (c[0] * uv[m[0] * 2 + k] + c[1] * uv[m[1] * 2 + k] + c[2] * uv[m[2] * 2 + k]) / t);
      const r = best.get(old); if (!r || out < r[0]) best.set(old, [out, e]);
    }
    for (const [, e] of best.values()) if (e > TOL) return false; return true;
  };
  const edges = new Map();
  T.forEach((t, i) => {
    const n = cross(...t), l = Math.hypot(...n) || 1e-20, u = n.map(v => v / l);
    for (let k = 0; k < 3; k++) { const a = P[t[k]], b = P[t[(k + 1) % 3]]; addQ(a, u, t[0], l); (of.get(a) || of.set(a, new Set()).get(a)).add(i); const e = a < b ? a + '_' + b : b + '_' + a, x = edges.get(e); if (x) x.n++; else edges.set(e, { a, b, n: 1, u, l }); }
  });
  const open = new Set();
  for (const e of edges.values()) if (e.n === 1) { open.add(e.a); open.add(e.b); const d = [0, 1, 2].map(c => pos[e.b * 3 + c] - pos[e.a * 3 + c]), n = [d[1] * e.u[2] - d[2] * e.u[1], d[2] * e.u[0] - d[0] * e.u[2], d[0] * e.u[1] - d[1] * e.u[0]], l = Math.hypot(...n) || 1; const m = n.map(v => v / l); addQ(e.a, m, e.a, e.l * 6); addQ(e.b, m, e.a, e.l * 6); }
  for (let pass = 0; pass < 60 && live > goal; pass++) {
    const list = [], seen = new Map();
    for (let i = 0; i < T.length; i++) if (alive[i]) for (let k = 0; k < 3; k++) { const a = P[T[i][k]], b = P[T[i][(k + 1) % 3]], e = a < b ? a + '_' + b : b + '_' + a; seen.set(e, [a, b, (seen.get(e)?.[2] || 0) + 1]); }
    for (const [a, b, n] of seen.values()) for (const [u, v] of [[a, b], [b, a]]) { if (open.has(u)) continue; const Q = q.get(u); list.push([cost(Q, v) + 1e-14 * Math.hypot(pos[u * 3] - pos[v * 3], pos[u * 3 + 1] - pos[v * 3 + 1], pos[u * 3 + 2] - pos[v * 3 + 2]), u, v]); }
    list.sort((x, y) => x[0] - y[0]); const lock = new Set(); let did = 0; const cap = Math.max(20, (live - goal) * .6);
    for (const [, u, v] of list) {
      if (live <= goal || did > cap) break; if (lock.has(u) || lock.has(v)) continue;
      const tu = [...of.get(u)].filter(i => alive[i]), map = new Map(), die = [];
      for (const i of tu) { const t = T[i], iu = t.findIndex(w => P[w] === u), iv = t.findIndex(w => P[w] === v); if (iv >= 0) { die.push(i); if (!map.has(t[iu])) map.set(t[iu], t[iv]); } }
      let ok = die.length > 0; const next = [];
      // النسخة البعيدة: نتجاوز الدرزات ونختار أقرب UV
      if (loose && ok) { const vs = new Set(); for (const i of of.get(v)) if (alive[i]) for (const w of T[i]) if (P[w] === v) vs.add(w); for (const i of tu) { const w = T[i].find(w => P[w] === u); if (map.has(w)) continue; let best = 1e9; for (const c of vs) { let d = 0; for (const [a, n] of attrs) for (let k = 0; k < n; k++) d += Math.abs(a[w * n + k] - a[c * n + k]); if (d < best) { best = d; map.set(w, c); } } } }
      for (const i of tu) { if (die.includes(i)) continue; const t = T[i], iu = t.findIndex(w => P[w] === u), to = map.get(t[iu]); if (to === undefined) { ok = false; break; } const m = t.slice(); m[iu] = to; const n0 = cross(...t), n1 = cross(...m), l0 = Math.hypot(...n0), l1 = Math.hypot(...n1); if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < .3 * l0 * l1 || l1 < 1e-16) { ok = false; break; } next.push([i, m]); }
      if (!ok || !fits(u, next)) continue;
      for (const i of die) { alive[i] = 0; live--; } for (const [i, m] of next) { T[i] = m; of.get(v).add(i); for (const w of m) lock.add(P[w]); }
      const Q = q.get(u), R = q.get(v); for (let k = 0; k < 10; k++) R[k] += Q[k]; lock.add(u); lock.add(v); did++;
    }
    if (!did) break;
  }
  return T.filter((_, i) => alive[i]).flat();
}
// كل مجسّم في خيط لحاله، أربعة خيوط كحد أقصى
function run(name) {
  const levels = JOBS[name], f = 'game/leaf/' + name + '.glb', G = glb(fs.existsSync(f) ? fs.readFileSync(f) : Buffer.from(JSON.parse(fs.readFileSync('game/assets/' + name + '.json')).glb, 'base64'));
  return levels.map((ratio, lv) => {
    const out = {}; let was = 0, now = 0;
    G.j.meshes.forEach((m, mi) => m.primitives.forEach((p, pi) => {
      const pos = read(G, p.attributes.POSITION), at = [['NORMAL', 3], ['TEXCOORD_0', 2]].filter(([k]) => p.attributes[k] != null).map(([k, n]) => [read(G, p.attributes[k]), n]);
      const ix = p.indices != null ? read(G, p.indices) : Float64Array.from({ length: pos.length / 3 }, (_, i) => i), t = ix.length / 3; was += t;
      if (t < 300 || p.mode != null && p.mode !== 4) { now += t; return; }
      const r = simplify(pos, at, ix, ratio, lv > 0); now += r.length / 3; out[mi + '_' + pi] = pos.length / 3 > 65535 ? Uint32Array.from(r) : Uint16Array.from(r);
    }));
    return { out, log: name + ' ' + ratio + ' ' + (was | 0) + ' -> ' + (now | 0) };
  });
}
if (!isMainThread) parentPort.on('message', n => parentPort.postMessage([n, run(n)]));
else if (process.argv[1]?.endsWith('simplify.mjs')) {
  const queue = Object.keys(JOBS).sort((a, b) => ({ boruto: 0, madara: 1, sage: 2, village: 3, gojo: 4 }[a] ?? 9) - ({ boruto: 0, madara: 1, sage: 2, village: 3, gojo: 4 }[b] ?? 9)), res = {};
  await Promise.all([1, 2, 3, 4].map(() => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url)); const next = () => { const n = queue.shift(); if (n) w.postMessage(n); else { w.terminate(); ok(); } }; w.on('message', ([n, r]) => { res[n] = r; next(); }); w.on('error', no); next(); })));
  const head = {}, chunks = []; let at = 0;
  for (const name of Object.keys(JOBS)) head[name] = res[name].map(({ out, log }) => { console.log(log); const h = {}; for (const [k, A] of Object.entries(out)) { if (at % 4) { const pad = 4 - at % 4; chunks.push(Buffer.alloc(pad)); at += pad; } h[k] = [at, A.length, A.BYTES_PER_ELEMENT === 4 ? 1 : 0]; chunks.push(Buffer.from(A.buffer)); at += A.byteLength; } return h; });
  fs.mkdirSync('game/lite', { recursive: true }); fs.writeFileSync('game/lite/lite.bin', Buffer.concat(chunks)); fs.writeFileSync('game/lite/lite.json', JSON.stringify(head)); console.log('lite.bin', (at / 1e6).toFixed(2) + 'MB');
}
