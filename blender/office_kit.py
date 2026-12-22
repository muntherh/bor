# أدوات بناء المكاتب. الإحداثيات بنظام three.js (متر، y أعلى، الأرض y=0) وتتحول لـBlender عند الإنشاء.
# خامات PBR مبلّطة على UV0، والضوء المخبوز (مع AO) على UV1 ويُحمل في خانة occlusion داخل الـGLB.
import bpy, bmesh, math, os, random, time
import numpy as np
from mathutils import Matrix, Vector, Euler

R = random.Random(11); N = np.random.default_rng(11)
PARTS = {}; MATS = {}; IMGS = {}; OBJ = {}
LM_RANGE = 4.0   # يقابل lightMapIntensity = 4π في اللعبة
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out'); os.makedirs(OUT, exist_ok=True)

def B(p): return (p[0], -p[2], p[1])
def lin(h):
    c = [((h >> s) & 255) / 255 for s in (16, 8, 0)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def srgb(x): x = np.clip(x, 0, 1); return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)
def smooth(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------- خامات رقمية (بلاطات تتكرر بدون حواف) ----------
def fft_noise(h, w, sx, sy):
    f = np.fft.fft2(N.standard_normal((h, w))); fy = np.fft.fftfreq(h)[:, None]; fx = np.fft.fftfreq(w)[None]
    n = np.real(np.fft.ifft2(f * np.exp(-2 * np.pi ** 2 * ((fx * sx) ** 2 + (fy * sy) ** 2)))); return n / n.std()
def image(name, rgb, data=False):
    h, w = rgb.shape[:2]; a = np.ones((h, w, 4), np.float32); a[..., :3] = np.clip(rgb, 0, 1)
    i = bpy.data.images.new(name, w, h, alpha=False)
    if data: i.colorspace_settings.name = 'Non-Color'
    i.pixels.foreach_set(a[::-1].ravel()); i.update()
    i.filepath_raw = os.path.join(OUT, name + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); IMGS[name] = i; return i
def hexa(*hs): return np.array([[(h >> s & 255) / 255 for s in (16, 8, 0)] for h in hs])
def normal(name, height, k):
    dx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * k; dy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * k
    n = np.stack([-dx, dy, np.ones_like(dx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True); return image(name, n * .5 + .5, True)
def wood_tex(name, s, a, b):
    g = .6 * fft_noise(s, s, s / 9, 1.2) + .5 * fft_noise(s, s, s / 5, 5) + .25 * fft_noise(s, s, s / 40, .7)
    t = smooth(g, -1.6, 1.6)[..., None]; c = hexa(a, b); return image(name, c[0] * (1 - t) + c[1] * t)
def plank_tex(name, s, rows, a, b):
    g = .6 * fft_noise(s, s, s / 10, 1.1) + .5 * fft_noise(s, s, s / 6, 4); y = np.arange(s); row = y * rows // s
    tint = np.zeros((s, s)); gap = np.zeros((s, s)); ph = s / rows; e = np.minimum(y % ph, ph - y % ph)
    gap += (1 - smooth(e, .4, 2.4))[:, None]; x = np.arange(s)
    for r in range(rows):
        m = row == r; j = sorted([N.integers(0, s), (N.integers(0, s) + s // 2) % s]); v = N.normal(0, .8, 2)
        seg = (x >= j[0]) & (x < j[1]); tint[m] = np.where(seg, v[0], v[1])
        g[m] = np.roll(g[m], N.integers(0, s), 1)
        for q in j: d = np.abs((x - q + s / 2) % s - s / 2); gap[m] = np.maximum(gap[m], 1 - smooth(d, .4, 2.2))
    t = smooth(g * .75 + tint * .75, -2, 2)[..., None]; c = hexa(a, b)
    image(name, (c[0] * (1 - t) + c[1] * t) * (1 - .72 * gap[..., None]))
    normal(name + '_n', g * .07 - gap * 1.2, 1.1)
def plaster_tex(name, s, a, b):
    g = fft_noise(s, s, 40, 40) * .6 + fft_noise(s, s, 3, 3) * .35 + fft_noise(s, s, 1, 9) * .25
    t = smooth(g, -2, 2)[..., None]; c = hexa(a, b); image(name, c[0] * (1 - t) + c[1] * t)

# ---------- خامات ----------
def mat(name, color=0xffffff, tex=None, nrm=None, rough=.7, metal=0, emit=0, unlit=False, both=False, tint=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal; m.use_backface_culling = not both
    col = (*lin(color), 1); p.inputs['Base Color'].default_value = col; src = None
    if tex:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = IMGS[tex]; u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'UVMap'; nt.links.new(u.outputs[0], t.inputs[0]); src = t.outputs[0]
        if tint is not None:
            x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
            nt.links.new(src, x.inputs[6]); x.inputs[7].default_value = (*lin(tint), 1); src = x.outputs[2]
        nt.links.new(src, p.inputs['Emission Color' if unlit else 'Base Color'])
        if unlit: p.inputs['Base Color'].default_value = (0, 0, 0, 1)
    if nrm:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = IMGS[nrm]; k = nt.nodes.new('ShaderNodeNormalMap'); k.uv_map = 'UVMap'
        nt.links.new(t.outputs[0], k.inputs['Color']); nt.links.new(k.outputs[0], p.inputs['Normal'])
    if emit:
        if not tex: p.inputs['Emission Color'].default_value = col
        p.inputs['Emission Strength'].default_value = emit
    m['emit'] = emit; MATS[name] = m; return m

# ---------- أشكال ----------
def add(group, m, verts, faces, uvs, M=None, smoothf=False):
    g = PARTS.setdefault(group, dict(v=[], f=[], uv=[], m=[], s=[])); o = len(g['v']); M = M or Matrix()
    g['v'] += [tuple(M @ Vector(v)) for v in verts]
    for f, u in zip(faces, uvs): g['f'].append([i + o for i in f]); g['uv'].append(u); g['m'].append(m); g['s'].append(smoothf)
def at(x, y, z, ry=0, rx=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()
def box(group, m, c, s, ry=0, rx=0, rz=0, bev=0, base=None, scale=1.0, skip=''):
    """skip: أوجه ما تنشاف (n=-z s=+z e=+x w=-x t=فوق b=تحت)"""
    w, h, d = (q / 2 for q in s); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=1, affect='EDGES')
    bm.normal_update(); grain = max(range(3), key=lambda i: s[i]); off = (R.random() * 3, R.random() * 3)
    dirs = dict(n=(0, 0, -1), s=(0, 0, 1), e=(1, 0, 0), w=(-1, 0, 0), t=(0, 1, 0), b=(0, -1, 0)); fs, us = [], []
    for f in bm.faces:
        if any(f.normal.dot(Vector(dirs[k])) > .99 for k in skip): continue
        ax = max(range(3), key=lambda i: abs(f.normal[i])); q = [i for i in range(3) if i != ax]
        if q[1] == grain: q.reverse()
        fs.append([v.index for v in f.verts]); us.append([(v.co[q[0]] / scale + off[0], v.co[q[1]] / scale + off[1]) for v in f.verts])
    M = at(*c, ry, rx, rz); add(group, m, [v.co.copy() for v in bm.verts], fs, us, (base or Matrix()) @ M); bm.free()
def lathe(group, m, prof, M=None, seg=16, smoothf=True, scale=1.0):
    """prof: [(نصف قطر, ارتفاع)] من تحت لفوق، والسطح يطالع برّا"""
    v, f, u = [], [], []; L = 0
    for k, (r, y) in enumerate(prof):
        if k: L += math.dist(prof[k - 1], (r, y))
        for i in range(seg): a = 2 * math.pi * i / seg; v.append((r * math.sin(a), y, r * math.cos(a)))
        if k:
            for i in range(seg):
                j = (i + 1) % seg; a, b, c, d = (k - 1) * seg + i, (k - 1) * seg + j, k * seg + j, k * seg + i; U = [i / seg, (i + 1) / seg]; L0 = L - math.dist(prof[k - 1], (r, y))
                q = [(a, (U[0], L0)), (b, (U[1], L0)), (c, (U[1], L)), (d, (U[0], L))]
                if prof[k - 1][0] < 1e-6: q.pop(1)
                elif r < 1e-6: q.pop(2)
                f.append([x[0] for x in q]); u.append([x[1] for x in q])
    add(group, m, v, f, u, M, smoothf)
def rod(group, m, a, b, r, seg=8, r2=None, cap=False):
    a, b = Vector(a), Vector(b); d = b - a; q = Vector((0, 1, 0)).rotation_difference(d.normalized()).to_matrix().to_4x4(); r2 = r if r2 is None else r2
    p = [(r, 0), (r2, d.length)]
    if cap: p = [(0, 0)] + p + [(0, d.length)]
    lathe(group, m, p, Matrix.Translation(a) @ q, seg, not cap)
def poly(group, m, pts, M=None, uv=None, flip=False):
    f = list(range(len(pts))); f = f[::-1] if flip else f; add(group, m, pts, [f], [[uv(pts[i]) if uv else (pts[i][0], pts[i][1]) for i in f]], M)
def ringstrip(group, m, inner, outer, z0, z1, M=None, seg=48, c=(0, 0)):
    """إطار دائري سميك على مستوى xy: وجه أمامي وخلفي وحافة داخلية وخارجية"""
    v, f, u = [], [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg; C, S = math.cos(a), math.sin(a)
        for r, z in ((inner, z0), (inner, z1), (outer, z1), (outer, z0)): v.append((c[0] + r * C, c[1] + r * S, z))
    for i in range(seg):
        j = (i + 1) % seg; t0, t1 = i * 2 * math.pi * outer / seg, (i + 1) * 2 * math.pi * outer / seg
        for k in range(4): n = (k + 1) % 4; f.append([i * 4 + k, i * 4 + n, j * 4 + n, j * 4 + k]); u.append([(t0, k * .2), (t0, k * .2 + .2), (t1, k * .2 + .2), (t1, k * .2)])
    add(group, m, v, f, u, M)

def build(group):
    g = PARTS[group]; me = bpy.data.meshes.new(group); me.from_pydata([B(v) for v in g['v']], [], g['f'])
    names = list(dict.fromkeys(g['m']));
    for n in names: me.materials.append(MATS[n])
    me.polygons.foreach_set('material_index', [names.index(x) for x in g['m']]); me.polygons.foreach_set('use_smooth', g['s'])
    uv = me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv', [c for f in g['uv'] for p in f for c in p])
    me.validate(); o = bpy.data.objects.new(group, me); bpy.context.scene.collection.objects.link(o); OBJ[group] = o; return o
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)

# ---------- خَبز ----------
def setup(samples):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = samples; c.max_bounces = 6; c.diffuse_bounces = 5; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; dev = 'CPU'
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'ONEAPI'):
            try: p.compute_device_type = t
            except TypeError: continue
            p.refresh_devices(); g = [d for d in p.devices if d.type == t]
            if g:
                for d in p.devices: d.use = d.type == t
                c.device = 'GPU'; dev = t; break
    except Exception as e: print('gpu', e)
    print('DEVICE', dev, flush=True)
def unwrap(o):
    me = o.data; lm = me.uv_layers.new(name='lm'); me.uv_layers.active = lm
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, area_weight=0, correct_aspect=True, scale_to_bounds=False)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0022); bpy.ops.object.mode_set(mode='OBJECT')
def px(img):
    a = np.empty(img.size[0] * img.size[1] * 4, np.float32); img.pixels.foreach_get(a)
    return a.reshape(img.size[1], img.size[0], 4)


def denoise(img, tmp):
    """OpenImageDenoise من compositor حق Blender"""
    sc = bpy.data.scenes.new('dn'); sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
    sc.render.resolution_x, sc.render.resolution_y = img.size; sc.render.resolution_percentage = 100
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
    nt = bpy.data.node_groups.new('dn', 'CompositorNodeTree'); sc.compositing_node_group = nt
    nt.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    i = nt.nodes.new('CompositorNodeImage'); i.image = img; d = nt.nodes.new('CompositorNodeDenoise'); o = nt.nodes.new('NodeGroupOutput')
    nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True, scene=sc.name)
    r = bpy.data.images.load(tmp); r.colorspace_settings.name = img.colorspace_settings.name
    out = px(r).copy(); bpy.data.images.remove(r); bpy.data.scenes.remove(sc); os.remove(tmp)
    return out
def bake(group, size, samples):
    t0 = time.time(); o = OBJ[group]; unwrap(o); sc = bpy.context.scene; sc.cycles.samples = samples
    i = bpy.data.images.new(group + '_lm', size, size, float_buffer=True, alpha=False); i.colorspace_settings.name = 'Linear Rec.709'
    for m in o.data.materials:
        nt = m.node_tree; n = nt.nodes.new('ShaderNodeTexImage'); n.name = 'BAKE'; n.image = i; nt.nodes.active = n
    sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'})
    a = px(i)[..., :3]
    print('LIGHT', group, 'mean', a[a.sum(-1) > 0].mean().round(3), 'p99', np.percentile(a, 99).round(3)); a = denoise(i, os.path.join(OUT, group + '_dn.exr'))[..., :3]
    img = image(group + '_light', srgb(a[::-1] / LM_RANGE), True)
    for m in o.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BAKE'])
    print('BAKED', group, size, 'sec', round(time.time() - t0), flush=True); return img
def attach(group, img):
    """خامة مستقلة لكل مجموعة، وخريطة الضوء في خانة occlusion على UV1"""
    gt = bpy.data.node_groups.get('glTF Material Output')
    if not gt: gt = bpy.data.node_groups.new('glTF Material Output', 'ShaderNodeTree'); gt.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
    me = OBJ[group].data
    for k, m in enumerate(me.materials):
        c = m.copy(); c.name = f'{group}-{m.name}'; me.materials[k] = c; nt = c.node_tree; p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        if m['emit']: p.inputs['Emission Strength'].default_value = 1; continue
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; u = nt.nodes.new('ShaderNodeUVMap'); u.uv_map = 'lm'; nt.links.new(u.outputs[0], t.inputs[0])
        g = nt.nodes.new('ShaderNodeGroup'); g.node_tree = gt; nt.links.new(t.outputs[0], g.inputs['Occlusion'])
def export(path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in OBJ.values(): o.select_set(True); o.data.uv_layers.active_index = 0
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_cameras=False, export_lights=False)
def render(path, pos, look, fov=60, w=1280, h=720, samples=64):
    sc = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(fov)
    cam.data.clip_start = .05; cam.location = B(pos); cam.rotation_euler = (Vector(B(look)) - Vector(B(pos))).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = w, h; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = 90; sc.render.filepath = path; bpy.ops.render.render(write_still=True); print('RENDER', path, flush=True)
def lamp(kind, pos, power, color, look=None, **k):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = lin(color)
    for a, b in k.items(): setattr(l, a, b)
    o = bpy.data.objects.new('l', l); o.location = B(pos); bpy.context.scene.collection.objects.link(o)
    if look: o.rotation_euler = (Vector(B(look)) - Vector(B(pos))).to_track_quat('-Z', 'Y').to_euler()
