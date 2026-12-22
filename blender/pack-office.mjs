// node blender/pack-office.mjs maple   يضغط الملف الخام ويطبع الأرقام ويفشل لو تعدّى الميزانية
import { spawnSync } from 'node:child_process'; import { readFileSync } from 'node:fs';
const n = process.argv[2]; if (!/^[a-z]+$/.test(n || '')) { console.error('اكتب اسم المكتب'); process.exit(1); }
const out = `game/offices/${n}.glb`, r = spawnSync('npx', ['--yes', '@gltf-transform/cli@4.5.1', 'optimize', `blender/out/${n}-raw.glb`, out, '--compress', 'draco', '--texture-compress', 'webp', '--texture-size', '1024', '--simplify', 'false', '--palette', 'false', '--join', 'false', '--instance', 'false'], { shell: true, encoding: 'utf8' });
if (r.status) { console.error(r.stdout, r.stderr); process.exit(1); }
const b = readFileSync(out), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))); let tris = 0, draws = 0;
for (const m of j.meshes) for (const p of m.primitives) { draws++; tris += j.accessors[p.indices].count / 3; }
const mb = b.length / 1048576; console.table({ [n]: { tris, draws, textures: j.images.length, MB: +mb.toFixed(2) } }); if (tris > 80000 || mb > 5) process.exit(1);
console.log(j.materials.filter(m => !m.occlusionTexture).map(m => m.name).join(', '), '| uv1:', j.materials.filter(m => m.occlusionTexture?.texCoord === 1).length);
