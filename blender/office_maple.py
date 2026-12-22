# مكتب القيقب: غرفة قائد دائرية بتصميم أصلي (ورق قيقب وهلال، بدون أي شعار من عمل آخر).
# blender -b --factory-startup --python blender/office_maple.py -- [preview|bake] [samples]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from office_kit import *
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
MODE = a[0] if a else 'bake'; SAMPLES = int(a[1]) if len(a) > 1 else 160
bpy.ops.wm.read_factory_settings(use_empty=True); rad = math.radians; pi = math.pi
RAD, EAVE, APEX, CH = 5.0, 4.2, 5.7, -4.2       # قطر الغرفة ١٠ م، والجدار الخلفي مسطح عند z=-4.2
WY, WR = 2.2, 1.72                              # النافذة الدائرية

# ---- خامات ----
plank_tex('floor', 1024, 12, 0x6e3a20, 0xa9643a); wood_tex('wood', 512, 0x9a562c, 0xd08a50); plaster_tex('plaster', 512, 0xd9b98a, 0xf0dcb4)
def rug():
    s = 512; y, x = np.mgrid[0:s, 0:s] / (s / 2) - 1; r = np.hypot(x, y); t = np.arctan2(y, x); c = np.zeros((s, s, 3)); P = hexa(0xc9622a, 0xf0dcb4, 0x5a2430, 0xe39a3c); c[:] = P[0]
    for lo, hi, k in ((.93, 1.5, 2), (.88, .93, 3), (.70, .73, 1), (.30, .33, 1), (0, .10, 3)): c[(r >= lo) & (r < hi)] = P[k]
    w = (r > .75) & (r < .86) & (np.sin(t * 28) > 0); c[w] = P[1]; p = r < .30 * (.62 + .38 * np.abs(np.cos(t * 2.5))); c[p & (r > .1)] = P[1]
    image('rug', c * (1 + .07 * fft_noise(s, s, .8, .8)[..., None] * .5 + .05 * np.sin(np.arange(s) * 1.6)[None, :, None]))
def view():
    """سماء غروب مرسومة رقميًا، وأسفل الصورة ٤ تدرّجات لألوان التلال والأسطح"""
    H, W, sk = 1024, 1024, 768; im = np.zeros((H, W, 3)); y = np.linspace(1, 0, sk)[:, None]; x = np.linspace(0, 1, W)[None]
    P = hexa(0xffd27a, 0xff9a52, 0xd9667a, 0x5b4a8c); s = np.zeros((sk, W, 3))
    for c in range(3): s[..., c] = np.interp(y, [0, .3, .62, 1], P[:, c])
    d = np.hypot((x - .66) * 1.33, y - .33); s += np.exp(-d * 6)[..., None] * np.array([.5, .32, .08]); 
    n = .7 * fft_noise(sk, W, 95, 22) + .45 * fft_noise(sk, W, 32, 9) + .25 * fft_noise(sk, W, 9, 4); k = smooth(n, .25, 1.5) * smooth(y, .28, .5)
    lit = smooth(np.roll(n, 9, 0) - n, -.5, .7)[..., None]; cl = hexa(0x9a5a86)[0] * (1 - lit) + hexa(0xffc08a)[0] * lit; s = s * (1 - .8 * k[..., None]) + cl * .8 * k[..., None]
    s[np.broadcast_to(d < .035, s.shape[:2])] = (1, .96, .8); im[:sk] = s
    u = np.linspace(0, 1, W)[None, :, None]
    for i, (p, q) in enumerate(((0x8a5f8e, 0xe9a083), (0x5c4a74, 0xc77f78), (0x3c4a52, 0x8a6a62), (0x8e3a34, 0x4a2a3a))): c = hexa(p, q); im[sk + i * 64:sk + i * 64 + 64] = c[0] * (1 - u) + c[1] * u
    image('view', im)
rug(); view()
mat('floor', tex='floor', nrm='floor_n', rough=.42); mat('beam', tex='wood', tint=0x5a4038, rough=.55); mat('wood', tex='wood', rough=.5); mat('panel', tex='wood', tint=0xd87848, rough=.42)
mat('plaster', tex='plaster', rough=.95); mat('paper', 0xecdcb8, rough=.9); mat('red', 0xa8281f, rough=.6); mat('iron', 0x2b2422, rough=.45, metal=.6); mat('gold', 0xd9a441, rough=.3, metal=.8)
mat('clay', 0x4a3a44, rough=.3); mat('glaze', 0xc2703a, rough=.25); mat('leaf', 0xd8431f, rough=.7, both=True); mat('leaf2', 0xf08a2c, rough=.7, both=True); mat('cloth', 0x8a3a2c, rough=.95); mat('rug', tex='rug', rough=1)
mat('shoji', 0xffdc9c, emit=1.5); mat('lantern', 0xffc070, emit=7); mat('sky', tex='view', emit=1.1, unlit=True, both=True)

W, P, F = 'walls', 'props', 'floor'
pol = lambda a, r=RAD: (r * math.sin(a), r * math.cos(a))
# ---- أرض وسجاد ----
seg = 72; pts = []
for i in range(seg): x, z = pol(2 * pi * i / seg, RAD + .05); pts.append((x, 0, max(z, CH - .05)))
poly(F, 'floor', pts, uv=lambda p: (p[0] / 2, p[2] / 2))
poly(F, 'rug', [(1.55 * math.sin(2 * pi * i / 56), .014, .75 + 1.55 * math.cos(2 * pi * i / 56)) for i in range(56)], uv=lambda p: (p[0] / 3.1 + .5, (p[2] - .75) / 3.1 + .5))

# ---- الأضلاع: باب عند +z، ست خانات كل جهة، ونافذة دائرية خلفية ----
door = rad(11.5); back = pi - math.acos(-CH / RAD); step = (back - door) / 6; corners = {s: [s * (door + i * step) for i in range(7)] for s in (-1, 1)}
def bay(s, i):
    p, q = pol(corners[s][i]), pol(corners[s][i + 1]); c = ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); w = math.dist(p, q); ry = math.atan2(-c[0], -c[1])
    d = (q[0] - p[0], q[1] - p[1]); n = (-d[1], d[0]); n = n if n[0] * -c[0] + n[1] * -c[1] > 0 else (d[1], -d[0]); return at(c[0], 0, c[1], math.atan2(*n)), w   # +z المحلي = داخل الغرفة
def wallrect(M, w, y0, y1, m='plaster'): poly(W, m, [(-w / 2, y0, 0), (w / 2, y0, 0), (w / 2, y1, 0), (-w / 2, y1, 0)], M, uv=lambda p: (p[0] / 1.5, p[1] / 1.5))
def beams(M, w, ys):
    for y, h, d in ys: box(W, 'beam', (0, y, d / 2 - .02), (w + .04, h, d), base=M, skip='new')
def shoji(M, w):
    wallrect(M, w, 0, .62); wallrect(M, w, 3.0, EAVE); y0, y1 = .72, 2.92
    poly(W, 'shoji', [(-w / 2, y0, .0), (w / 2, y0, .0), (w / 2, y1, .0), (-w / 2, y1, .0)], M)
    for k in range(-1, 2, 2): box(W, 'beam', (k * (w / 2 - .06), 1.82, .03), (.07, 2.2, .05), base=M, skip='ntb')
    box(W, 'beam', (0, 1.82, .03), (.06, 2.2, .05), base=M, skip='ntb')
    for k in range(1, 6):
        if k != 3: box(W, 'wood', ((k / 6 - .5) * w, 1.82, .02), (.022, 2.2, .028), base=M, skip='ntb')
    for k in range(1, 7): box(W, 'wood', (0, y0 + k * 2.2 / 7, .02), (w, .022, .024), base=M, skip='new')
    beams(M, w, ((.67, .1, .14), (2.97, .12, .14)))
def scroll(M, L, r):
    lathe(P, 'paper', [(0, -L / 2), (r * .55, -L / 2 + .004), (r, -L / 2), (r, L / 2), (r * .55, L / 2 - .004), (0, L / 2)], M, 9, False)
    lathe(P, 'red', [(r * 1.04, -.013), (r * 1.04, .013)], M, 9)
def shelf(M, w):
    wallrect(M, w, 0, EAVE); w -= .16; D = .4
    box(P, 'panel', (0, .36, D / 2), (w, .72, D), base=M, skip='nb')
    for k in (-1, 1):
        box(P, 'wood', (k * w / 4, .36, D + .008), (w / 2 - .09, .56, .022), base=M, bev=.007, skip='n'); box(P, 'iron', (k * .06, .4, D + .03), (.03, .13, .025), base=M, skip='n')
        box(P, 'beam', (k * (w / 2 - .025), 1.86, D / 2), (.05, 2.28, D), base=M, skip='nb')
    box(P, 'beam', (0, 1.86, D / 2), (.045, 2.28, D - .02), base=M, skip='nb'); box(P, 'beam', (0, 3.03, D / 2 + .02), (w + .06, .09, D + .06), base=M, bev=.012, skip='n')
    for j in range(4):
        y = .74 + j * .57
        box(P, 'wood', (0, y, D / 2), (w, .035, D - .01), base=M, skip='n')
        for k in (-1, 1):
            cw = w / 2 - .1; X = k * w / 4; pick = R.random()
            if pick < .16:                                      # صندوق خشب
                box(P, 'cloth', (X, y + .15, .2), (cw * .72, .26, .26), base=M, bev=.01, skip='b'); box(P, 'gold', (X, y + .17, .337), (.05, .07, .012), base=M, skip='n')
            elif pick < .3 and j:                               # كتب
                x = X - cw / 2
                while x < X + cw / 2 - .06: t = R.uniform(.03, .055); h = R.uniform(.3, .4); box(P, R.choice(['cloth', 'clay', 'glaze', 'paper']), (x + t / 2, y + .018 + h / 2, .2), (t - .004, h, .24), base=M, skip='nb'); x += t
            else:                                               # لفائف مكدّسة، رؤوسها للزائر
                r = R.uniform(.046, .058); n = int(cw / (2 * r)) - R.randint(0, 3); rows = R.randint(2, 3); x0 = X - n * r + r + R.uniform(-.03, .03)
                for q in range(rows):
                    for i in range(n - q):
                        if q and R.random() < .18: continue
                        scroll(M @ at(x0 + (2 * i + q) * r, y + .02 + r + q * r * 1.74, .22 + R.uniform(-.015, .025), 0, pi / 2), .3, r * .97)
def banner(M, w, k):
    wallrect(M, w, 0, EAVE); beams(M, w, ((1.0, .1, .1),)); box(W, 'panel', (0, .5, .012), (w - .2, .84, .03), base=M, skip='nb')
    box(P, 'paper', (0, 2.12, .03), (.62, 1.45, .012), base=M, skip='n')
    for y in (1.38, 2.86): rod(P, 'red', M @ Vector((-.36, y, .04)), M @ Vector((.36, y, .04)), .022, 8, cap=True)
    leaf(P, 'leaf' if k > 0 else 'leaf2', M @ at(0, 2.25, .042), .23); lathe(P, 'cloth', [(.05, 0), (0, .001)], M @ at(0, 1.72, .038, 0, pi / 2), 14)
LEAF = [(90, 1), (76, .56), (58, .62), (48, .9), (36, .5), (18, .56), (6, .86), (-8, .42), (-38, .5), (-62, .3), (-84, .12)]
def leaf(g, m, M, s, bend=0):
    o = [(r * math.cos(rad(d)), r * math.sin(rad(d))) for d, r in LEAF]; o = o + [(-x, y) for x, y in o[::-1][:-1]]; v = [(0, 0, 0)] + [(x * s, y * s, -bend * s * (x * x + y * y)) for x, y in o]
    n = len(o); f = [[0, 1 + (i + 1) % n, 1 + i] for i in range(n)]; add(g, m, v, f, [[(0, 0)] * 3] * n, M)
for s in (-1, 1):
    for i in range(6):
        M, w = bay(s, i); beams(M, w, ((.06, .12, .1), (3.32, .2, .2), (EAVE - .1, .22, .26)))
        if i == 0: banner(M, w, s)
        elif i == 5: wallrect(M, w, 0, EAVE); beams(M, w, ((1.0, .1, .1),))
        elif s < 0: shelf(M, w)
        else: shoji(M, w)
    for i, c in enumerate(corners[s]):
        x, z = pol(c, RAD - .06); box(W, 'beam', (x, EAVE / 2, z), (.24, EAVE, .24), c, bev=.02, skip='tb'); box(P, 'gold', (*[pol(c, RAD - .19)[0], 3.32, pol(c, RAD - .19)[1]],), (.2, .16, .03), c, bev=.01)
        # قوس الدعامة ورافدة السقف
        p = [pol(c, RAD - .12), pol(c, RAD - .95)]; ys = (3.42, EAVE + .24)
        for k in range(1): A, C = Vector((p[k][0], ys[k], p[k][1])), Vector((p[k + 1][0], ys[k + 1], p[k + 1][1])); d = C - A; mid = (A + C) / 2; box(W, 'beam', mid, (.13, .15, d.length + .06), c + pi, -math.atan2(d.y, math.hypot(d.x, d.z)))
# الباب
dw = 2 * pol(door)[0]; dz = pol(door)[1]; M = at(0, 0, dz, pi); wallrect(M, dw, 2.55, EAVE); beams(M, dw, ((2.6, .18, .2), (3.32, .2, .2), (EAVE - .1, .22, .26)))
for k in (-1, 1):
    box(P, 'panel', (k * dw / 4, 1.26, .05), (dw / 2 - .02, 2.5, .07), base=M, bev=.01, skip='nb')
    for y, h in ((.55, .75), (1.75, 1.3)): box(P, 'wood', (k * dw / 4, y, .09), (dw / 2 - .26, h, .03), base=M, bev=.012, skip='n')
    lathe(P, 'gold', [(.05, 0), (.05, .02), (0, .03)], M @ at(k * .1, 1.15, .085, 0, pi / 2), 14)
# الجدار الخلفي بفتحة دائرية
hw = math.sqrt(RAD ** 2 - CH ** 2); n = 64; v, f, u = [], [], []
for i in range(n):
    t = 2 * pi * i / n; C, S = math.cos(t), math.sin(t); k = min(hw / max(abs(C), 1e-6), ((EAVE - WY) if S > 0 else WY) / max(abs(S), 1e-6)); v += [(WR * C, WY + WR * S, CH), (k * C, WY + k * S, CH)]
for i in range(n): j = (i + 1) % n; q = [i * 2, i * 2 + 1, j * 2 + 1, j * 2]; f.append(q); u.append([(v[z][0] / 1.5, v[z][1] / 1.5) for z in q])
add(W, 'plaster', v, f, u)
for sx in (-1, 1):
    for y, t in ((EAVE, 1), (0, -1)): b = [(sx * hw, y, CH), (sx * hw, WY + t * .9, CH), (sx * 1.7, y, CH)]; poly(W, 'plaster', [(p[0], p[1], CH - .01) for p in b], uv=lambda p: (p[0] / 1.5, p[1] / 1.5), flip=(sx * t > 0) is False)
ringstrip(W, 'beam', WR - .1, WR + .16, CH - .14, CH + .16, c=(0, WY), seg=64); ringstrip(P, 'gold', WR - .125, WR - .1, CH + .02, CH + .06, c=(0, WY), seg=64)
box(W, 'beam', (0, .06, CH + .04), (2 * hw, .12, .1)); box(W, 'beam', (0, EAVE - .1, CH + .1), (2 * hw, .22, .26))
# السقف المخروطي: ألواح + روافد + حلقة
N2 = 28
for i in range(N2):
    t0, t1 = 2 * pi * i / N2, 2 * pi * (i + 1) / N2; q = [(*pol(t0, RAD + .1), EAVE), (*pol(t1, RAD + .1), EAVE), (*pol(t1, .45), APEX), (*pol(t0, .45), APEX)]
    L = math.dist(q[0], q[3]); add(W, 'wood', [(p[0], p[2], p[1]) for p in q], [[3, 2, 1, 0]], [[(L, .46), (L, .54), (0, 1), (0, 0)]])
    A = Vector((pol(t0, RAD - .05)[0], EAVE + .0, pol(t0, RAD - .05)[1])); C = Vector((pol(t0, .4)[0], APEX - .08, pol(t0, .4)[1])); d = C - A; box(W, 'beam' if i % 2 == 0 else 'panel', (A + C) / 2, (.11, .13, d.length), t0 + pi, -math.atan2(d.y, math.hypot(d.x, d.z)), skip='ns')
lathe(W, 'beam', [(0, APEX - .34), (.34, APEX - .3), (.52, APEX - .12), (.52, APEX + .1)], seg=20, smoothf=False); lathe(P, 'gold', [(0, APEX - .46), (.12, APEX - .4), (.16, APEX - .32)], seg=16)

# ---- المكتب: هلال وورقة قيقب محفورة ----
DZ = -1.95; dW, dH, dD = 3.0, .85, .95; X = at(0, 0, DZ)
box(P, 'panel', (0, dH - .035, 0), (dW + .14, .07, dD + .12), base=X, bev=.014)
box(P, 'wood', (0, .42, 0), (dW, .77, dD), base=X, skip='tb'); box(P, 'beam', (0, .05, 0), (dW + .05, .1, dD + .05), base=X, bev=.012, skip='b')
Zf = dD / 2
for k in (-1, 1):
    box(P, 'panel', (k * 1.13, .44, Zf + .012), (.56, .54, .03), base=X, bev=.012, skip='n'); ringstrip(P, 'iron', .045, .062, Zf + .03, Zf + .045, X @ at(0, 0, 0), 18, (k * 1.13, .4)); lathe(P, 'iron', [(.03, 0), (.02, .02), (0, .024)], X @ at(k * 1.13, .46, Zf + .028, 0, pi / 2), 10)
    for y in (.16, .72): box(P, 'iron', (k * (dW / 2 - .07), y, Zf + .004), (.16, .11, .02), base=X, bev=.006); box(P, 'iron', (k * .8, y, Zf + .004), (.07, .11, .02), base=X, bev=.006)
    for j, (x, y, sz, r) in enumerate(((.46, .56, .085, .5), (.6, .4, .1, -.4), (.48, .26, .07, 1.1))): leaf(P, 'wood', X @ at(k * x, y, Zf + .034, 0, 0, -k * r), sz)
    rod(P, 'wood', X @ Vector((k * .36, .2, Zf + .012)), X @ Vector((k * .62, .62, Zf + .012)), .008, 6)
box(P, 'panel', (0, .42, Zf + .006), (1.44, .6, .02), base=X, bev=.008, skip='n')
lathe(P, 'beam', [(.25, 0), (.25, .014), (0, .015)], X @ at(0, .42, Zf + .014, 0, pi / 2), 36, False)
# هلال: قوسان
v, f = [], []; m = 26
for i in range(m + 1): t = rad(118 + 304 * i / m); th = .062 * math.sin(pi * i / m) + .002; v += [(math.cos(t) * .225, .42 + math.sin(t) * .225, Zf + .034), (math.cos(t) * (.225 - th), .42 + math.sin(t) * (.225 - th), Zf + .04)]
for i in range(m): f.append([2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1])
add(P, 'gold', v, f, [[(0, 0)] * 4] * m, X); leaf(P, 'gold', X @ at(0, .42, Zf + .04), .13, -.12)
T = dH + .001
box(P, 'cloth', (0, T + .004, .1), (1.15, .008, .6), base=X, skip='b'); box(P, 'paper', (0, T + .012, .12), (.78, .006, .46), base=X, skip='b')
for r in (-1, 1): rod(P, 'wood', X @ Vector((r * .4, T + .02, -.13)), X @ Vector((r * .4, T + .02, .37)), .018, 8, cap=True)
for i in range(3): scroll(X @ at(-1.08 + i * .11, T + .053, .12, .12, pi / 2), .42, .052)
for i in range(2): scroll(X @ at(-1.03 + i * .11, T + .143, .12, .05, pi / 2), .42, .052)
box(P, 'iron', (.84, T + .022, .14), (.26, .044, .17), base=X, bev=.01); lathe(P, 'iron', [(.055, 0), (.06, .14), (.05, .14), (.045, .02)], X @ at(1.1, T, .02), 14)
for i in range(4): t = i * 1.7; rod(P, 'wood', X @ Vector((1.1, T + .03, .02)), X @ Vector((1.1 + .06 * math.cos(t), T + .3, .02 + .06 * math.sin(t))), .006, 6, cap=True)
for i in range(2): box(P, 'red', (1.26 + i * .07, T + .035, .2), (.045, .07, .045), base=X, bev=.006)
box(P, 'cloth', (-1.2, T + .05, -.22), (.34, .1, .24), base=X, bev=.01); box(P, 'glaze', (-1.18, T + .13, -.22), (.3, .06, .22), .15, base=X, bev=.008)
lathe(P, 'glaze', [(.022, 0), (.04, .03), (.045, .07), (.038, .07), (.03, .02)], X @ at(.56, T, .26), 14)
# كرسي
C = at(0, 0, -3.3); box(P, 'panel', (0, .44, 0), (.66, .06, .56), base=C, bev=.012); box(P, 'cloth', (0, .485, .01), (.58, .05, .5), base=C, bev=.02)
for x in (-1, 1):
    box(P, 'beam', (x * .3, .21, .24), (.06, .42, .06), base=C, skip='tb'); box(P, 'beam', (x * .3, .62, -.27), (.06, 1.24, .06), base=C, bev=.008); box(P, 'beam', (x * .33, .7, -.02), (.06, .04, .52), base=C, bev=.008); box(P, 'beam', (x * .33, .57, .22), (.045, .24, .045), base=C)
box(P, 'panel', (0, 1.17, -.27), (.68, .16, .05), base=C, bev=.015)
for i in range(5): box(P, 'wood', (-.2 + i * .1, .8, -.27), (.045, .62, .02), base=C, skip='tb')
# فوانيس معلّقة خارج مسار الرأس
def lantern(x, y, z, s=1):
    M = at(x, y, z) @ Matrix.Scale(s, 4); prof = []
    for k in range(13): t = k / 12; r = .115 + .105 * math.sin(pi * t) ** .6; prof.append((r - (.008 if k % 2 else 0), -.26 + .52 * t))
    lathe(P, 'lantern', prof, M, 18)
    for h in (-.285, .26): lathe(P, 'iron', [(0, h), (.12, h), (.12, h + .03), (0, h + .03)], M, 16, False)
    rod(P, 'red', (x, y - .29 * s, z), (x, y - .6 * s, z), .012 * s, 6, .028 * s, True); rod(P, 'iron', (x, y + .28 * s, z), (x, APEX - 1.5 * math.hypot(x, z) / RAD - .05, z), .008, 5)
lantern(-2.0, 2.95, -.7); lantern(2.0, 2.95, -.7)
# مزهرية وغصن قيقب
V = (3.15, -2.45); box(P, 'beam', (V[0], .3, V[1]), (.62, .06, .5), -.6, bev=.012)
for i in range(4): t = -.6 + pi / 4 + i * pi / 2; box(P, 'beam', (V[0] + .3 * math.sin(t), .14, V[1] + .3 * math.cos(t)), (.05, .28, .05), -.6, skip='tb')
lathe(P, 'clay', [(0, 0), (.13, 0), (.22, .16), (.24, .33), (.17, .48), (.085, .55), (.11, .6), (.09, .6), (.07, .54)], at(V[0], .33, V[1]), 24); lathe(P, 'glaze', [(.223, .16), (.245, .33), (.174, .48), (.09, .55)], at(V[0], .333, V[1]), 24)
def branch(p, d, L, r, k):
    q = p + d * L; q.y += .04; rod(P, 'beam', p, q, r, 6, r * .65)
    if k == 0 or L < .35:
        for _ in range(4): leaf(P, R.choice(['leaf', 'leaf', 'leaf2']), at(*(p.lerp(q, R.uniform(.3, 1.05)) + Vector([R.uniform(-.07, .07) for _ in range(3)])), R.uniform(-1.6, .6), R.uniform(-.9, .5), R.uniform(0, 6)), R.uniform(.06, .095), .25)
    if k:
        for _ in range(3 if k > 1 else 2): e = (d + Vector((R.uniform(-.75, .6), R.uniform(-.2, .45), R.uniform(-.55, .75)))).normalized(); branch(p.lerp(q, R.uniform(.55, 1)), e, L * R.uniform(.6, .8), r * .6, k - 1)
for d in ((-.35, 1, .3), (.05, 1, .15), (-.1, 1, -.1)): branch(Vector((V[0], .85, V[1])), Vector(d).normalized(), .55, .016, 3)
# ركن الشاي
TX, TZ = 3.0, 1.2; box(P, 'panel', (TX, .33, TZ), (.75, .05, .75), .5, bev=.012)
for i in range(4): t = .5 + pi / 4 + i * pi / 2; box(P, 'beam', (TX + .42 * math.sin(t), .155, TZ + .42 * math.cos(t)), (.06, .31, .06), .5, skip='tb')
for x, z in ((2.55, 2.05), (2.2, .75)): box(P, 'cloth', (x, .06, z), (.56, .12, .56), .4, bev=.045)
lathe(P, 'clay', [(0, 0), (.08, 0), (.11, .05), (.1, .11), (.04, .14), (.015, .15), (.02, .17), (0, .18)], at(TX, .355, TZ), 18); rod(P, 'clay', (TX - .09, .42, TZ), (TX - .19, .48, TZ + .02), .018, 7, .01)
for x, z in ((-.2, .22), (.22, -.12)): lathe(P, 'glaze', [(.02, 0), (.035, .03), (.038, .06), (.03, .06), (.02, .02)], at(TX + x, .355, TZ + z), 12)

# ---- المنظر خلف النافذة: طبقات حقيقية تعطي عمق ----
def strip(z, y0, amp, row, seed, w=26, base=-6):
    n = 90; ph = [R.random() * 9 for _ in range(4)]; v = []; f = []; u = []; V0 = 1 - (768 + row * 64 + 32) / 1024
    for i in range(n + 1): x = -w / 2 + w * i / n; h = y0 + amp * (.55 * math.sin(x * .35 + ph[0]) + .3 * math.sin(x * .9 + ph[1]) + .13 * math.sin(x * 2.3 + ph[2]) + .05 * math.sin(x * 6 + ph[3])); v += [(x, h, z), (x, h - 3.2, z), (x, base, z)]
    for i in range(n):
        for k, (g0, g1) in enumerate(((.01, .9), (.9, .99))): f.append([3 * i + k, 3 * i + k + 1, 3 * i + 4 + k, 3 * i + 3 + k]); u.append([(g0, V0), (g1, V0), (g1, V0), (g0, V0)])
    add('view', 'sky', v, f, u)
add('view', 'sky', [(-17, -5, -24), (17, -5, -24), (17, 17, -24), (-17, 17, -24)], [[0, 1, 2, 3]], [[(0, .252), (1, .252), (1, .999), (0, .999)]])
strip(-21, 3.0, 1.5, 0, 1, 36); strip(-17, 2.0, .9, 1, 2, 30); strip(-13, 1.05, .45, 2, 3)
rv = lambda r, u: (u, 1 - (768 + r * 64 + 32) / 1024)
for i in range(46):                                             # بيوت صغيرة بأسطح مائلة
    z = R.uniform(-12.6, -8.6); x = R.uniform(-1, 1) * (-z * .62); s = R.uniform(.22, .42); y = .05 + (-z - 8.6) * .17; ry = R.uniform(-.5, .5); M = at(x, y, z, ry)
    v = [(-s, -2, s), (s, -2, s), (s, s * .7, s), (-s, s * .7, s)]; add('view', 'sky', v, [[0, 1, 2, 3]], [[rv(0, .85), rv(0, .85), rv(1, .95), rv(1, .95)]], M)
    e = s * 1.35; h = s * .7; v = [(-e, h, e), (e, h, e), (s * .7, h + s * .75, 0), (-s * .7, h + s * .75, 0), (-e, h, -e), (e, h, -e)]; c0, c1 = rv(3, R.uniform(.25, .6)), rv(3, R.uniform(0, .2)); add('view', 'sky', v, [[0, 1, 2, 3], [4, 0, 3], [1, 5, 2]], [[c0, c0, c1, c1], [rv(3, .9)] * 3, [c1] * 3], M)

for g in (F, W, P, 'view'): build(g)
print('TRIS', {g: tris(o) for g, o in OBJ.items()}, sum(map(tris, OBJ.values())), flush=True)

# ---- إضاءة: شمس غروب عبر ستائر الورق + سماء النافذة + فوانيس ----
OBJ['view'].visible_shadow = False
sc = bpy.context.scene; wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*lin(0xffb890), 1); bg.inputs[1].default_value = .25
# الورق ينفصل عن ظل الشمس: نخفي وجه الورق وقت الشمس بخامة تمرر الظل
for nme in ('shoji',):
    nt = MATS[nme].node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); p = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); lp = nt.nodes.new('ShaderNodeLightPath'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
    tr.inputs[0].default_value = (1, .86, .62, 1); nt.links.new(lp.outputs['Is Shadow Ray'], mx.inputs[0]); nt.links.new(p.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
lamp('SUN', (9, 6.0, -4.6), 7.5, 0xffa050, (0, .6, .2), angle=rad(.8))
lamp('AREA', (0, WY, CH - .3), 130, 0xffa868, (0, 1.0, 2), size=3.0)
lamp('AREA', (0, 3.9, 1.2), 60, 0xffead0, (0, 0, .6), size=4.5)
for x in (-2, 2): lamp('POINT', (x, 2.95, -.7), 26, 0xffb060, shadow_soft_size=.24)
OBJ[P].data.update(); setup(SAMPLES)
os.makedirs(os.path.join(OUT, '..', 'views'), exist_ok=True); VW = os.path.abspath(os.path.join(OUT, '..', 'views'))
if MODE == 'preview': render(os.path.join(VW, 'maple.jpg'), (0, 1.65, 3.9), (0, 1.75, -2), 62, 960, 540, samples=SAMPLES)
elif MODE == 'side': render(os.path.join(VW, 'maple-left.jpg'), (2.4, 1.65, 2.8), (-3, 1.5, -1.5), 62, 960, 540, samples=SAMPLES); render(os.path.join(VW, 'maple-right.jpg'), (-2.4, 1.65, 2.0), (3, 1.4, -1), 62, 960, 540, samples=SAMPLES)
else:
    for g in (F, W, P): attach(g, bake(g, 1024, SAMPLES))
    m = OBJ['view'].data.materials[0]; next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = 1
    export(os.path.join(OUT, 'maple-raw.glb')); print('DONE', flush=True)
