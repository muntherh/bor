# أربع غرف أصلية: rain مرصد المطر، candle غرفة الشموع، rock قاعة الصخر، white المكتب الأبيض.
# blender -b --factory-startup --python blender/office_rooms.py -- <room> [preview|bake] [samples]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import office_kit as K
from office_kit import *
a = sys.argv[sys.argv.index('--') + 1:]; ROOM = a[0]; MODE = a[1] if len(a) > 1 else 'bake'; SAMPLES = int(a[2]) if len(a) > 2 else 28
BASE = K.OUT; K.OUT = os.path.join(BASE, ROOM); os.makedirs(K.OUT, exist_ok=True); VW = os.path.join(os.path.dirname(BASE), 'views')
bpy.ops.wm.read_factory_settings(use_empty=True); rad = math.radians; pi = math.pi; R.seed(ROOM); W, P, F, V = 'walls', 'props', 'floor', 'view'

# ---------- مشترك ----------
def sky_tex(stops, hi, lo, amount, sun=None):
    H = 512; y = np.linspace(1, 0, H)[:, None]; P_ = hexa(*stops); t = np.linspace(0, 1, len(stops)); s = np.stack([np.repeat(np.interp(y, t, P_[:, c]), H, 1) for c in range(3)], -1)
    n = .7 * fft_noise(H, H, 60, 14) + .45 * fft_noise(H, H, 20, 6) + .25 * fft_noise(H, H, 6, 3); k = (smooth(n, .1, 1.5) * amount)[..., None]; lit = smooth(np.roll(n, 6, 0) - n, -.5, .7)[..., None]; h = hexa(hi, lo)
    s = s * (1 - k) + (h[0] * lit + h[1] * (1 - lit)) * k
    if sun: x = np.linspace(0, 1, H)[None]; d = np.hypot(x - sun[0], y - sun[1]); s += np.exp(-d * 7)[..., None] * hexa(sun[2])[0] * .5; s[d < sun[3]] = hexa(sun[2])[0]
    image('view', s)
def block_tex(name, s, cols, rows, a, b, groove=.55, off=True, rough=.06):
    g = .6 * fft_noise(s, s, 9, 9) + .5 * fft_noise(s, s, 2.5, 2.5); yy, xx = np.mgrid[0:s, 0:s]; ph, pw = s / rows, s / cols; r = (yy // ph).astype(int); x = (xx + (r % 2) * (pw / 2 if off else 0)) % s; c = (x // pw).astype(int)
    tint = N.normal(0, .8, (rows, cols))[r, c]; e = np.minimum(np.minimum(yy % ph, ph - yy % ph), np.minimum(x % pw, pw - x % pw)); gap = 1 - smooth(e, .6, 4)
    t = smooth(g * .7 + tint * .7, -2, 2)[..., None]; h = hexa(a, b); image(name, (h[0] * (1 - t) + h[1] * t) * (1 - groove * gap[..., None])); normal(name + '_n', g * rough - gap * 1.4, 1.1)
def quad(g, m, x0, x1, y0, y1, M=None, s=1.5): poly(g, m, [(x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0)], M, uv=lambda p: (p[0] / s, p[1] / s))
def wall(M, w, h, m, hole=None, s=1.5):
    if not hole: return quad(W, m, -w / 2, w / 2, 0, h, M, s)
    x0, x1, y0, y1 = hole
    for r in ((-w / 2, x0, 0, h), (x1, w / 2, 0, h), (x0, x1, 0, y0), (x0, x1, y1, h)):
        if r[1] - r[0] > .001 and r[3] - r[2] > .001: quad(W, m, *r, M, s)
def ground(m, pts, y=0, s=2, g=F): poly(g, m, [(x, y, z) for x, z in pts], uv=lambda p: (p[0] / s, p[2] / s))
def rect(x, z0, z1): return [(-x, z1), (x, z1), (x, z0), (-x, z0)]
def ceiling(m, pts, y, s=2): poly(W, m, [(x, y, z) for x, z in pts], uv=lambda p: (p[0] / s, p[2] / s), flip=True)
def doors(M, w, h, frame, panel, inset, metal):
    for k in (-1, 1):
        box(P, frame, (k * (w / 2 + .08), h / 2, .06), (.16, h, .2), base=M, bev=.012, skip='nb'); box(P, panel, (k * w / 4, h / 2, .04), (w / 2 - .015, h - .02, .06), base=M, bev=.01, skip='nb')
        for y, q in ((h * .24, h * .32), (h * .69, h * .44)): box(P, inset, (k * w / 4, y, .075), (w / 2 - .24, q, .025), base=M, bev=.01, skip='n')
        box(P, metal, (k * .09, h * .45, .09), (.035, .34, .04), base=M, bev=.008, skip='n')
    box(P, frame, (0, h + .09, .07), (w + .5, .2, .24), base=M, bev=.015, skip='n')
def sides(x, z): return at(-x, 0, 0, pi / 2), at(x, 0, 0, -pi / 2), at(0, 0, -z), at(0, 0, z, pi)     # يسار، يمين، خلف، أمام
def scroll(M, L, r, m='paper', band='band'):
    lathe(P, m, [(0, -L / 2), (r * .55, -L / 2 + .004), (r, -L / 2), (r, L / 2), (r * .55, L / 2 - .004), (0, L / 2)], M, 9, False); lathe(P, band, [(r * 1.04, -.013), (r * 1.04, .013)], M, 9)
def books(M, x0, x1, y, cols, depth=.22, hh=(.22, .32)):
    x = x0
    while x < x1 - .05: t = R.uniform(.025, .05); h = R.uniform(*hh); box(P, R.choice(cols), (x + t / 2, y + h / 2, depth / 2 + .03), (t - .004, h, depth), base=M, skip='nb'); x += t
def hills(z, y0, amp, m, w=30, base=-3):
    n = 70; ph = [R.random() * 9 for _ in range(4)]; v = []; f = []
    for i in range(n + 1): x = -w / 2 + w * i / n; v += [(x, y0 + amp * (.55 * math.sin(x * .35 + ph[0]) + .3 * math.sin(x * .9 + ph[1]) + .13 * math.sin(x * 2.3 + ph[2])), z), (x, base, z)]
    for i in range(n): f.append([2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2])
    add(V, m, v, f, [[(0, 0)] * 4] * n)
def backdrop(z, x, y0, y1): add(V, 'sky', [(-x, y0, z), (x, y0, z), (x, y1, z), (-x, y1, z)], [[0, 1, 2, 3]], [[(0, .002), (1, .002), (1, .998), (0, .998)]])
def rock(g, m, c, s, seed):
    q = random.Random(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
    for v in bm.verts: v.co *= q.uniform(.86, 1.1)
    add(g, m, [(v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]) for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], [[(v.co.x, v.co.y + v.co.z) for v in f.verts] for f in bm.faces], at(*c, q.random() * 6)); bm.free()
def world(col, k):
    sc = bpy.context.scene; wd = bpy.data.worlds.new('w'); sc.world = wd; wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (*lin(col), 1); bg.inputs[1].default_value = k

# ================= مرصد المطر =================
def rain():
    X, Z, H = 4.5, 3.5, 3.6
    plank_tex('floor', 1024, 12, 0x2c3440, 0x55616e); wood_tex('wood', 512, 0x7d8590, 0xb6bec8); plaster_tex('plaster', 512, 0x6f7f96, 0x93a3b8); sky_tex((0xaebccb, 0x8fa2b8, 0x5f748f, 0x42546e), 0xc3ced9, 0x64768d, .8)
    mat('floor', tex='floor', nrm='floor_n', rough=.3); mat('beam', tex='wood', tint=0x39424f, rough=.5); mat('wood', tex='wood', tint=0x8f9db0, rough=.5); mat('plaster', tex='plaster', rough=.95); mat('indigo', 0x26355c, rough=.8); mat('steel', 0xc3ccd6, rough=.22, metal=.9); mat('dark', 0x171c26, rough=.4)
    mat('paper', 0xdfe3e4, rough=.9); mat('band', 0x35508c, rough=.6); mat('stone', 0x6e7a85, rough=.6); mat('moss', 0x4c6a4a, rough=1); mat('bamboo', 0x5f8a5c, rough=.5); mat('leaf', 0x3f7a55, rough=.8, both=True); mat('water', 0x51687c, rough=.1); mat('ink', 0x2f4a78, rough=.8)
    mat('lantern', 0xffca85, emit=7); mat('sky', tex='view', emit=1, unlit=True, both=True); mat('far', 0x7f93a9, emit=1, both=True); mat('near', 0x566d80, emit=1, both=True)
    L, Rr, Bk, Fr = sides(X, Z); ground('floor', rect(X, -Z, Z)); ceiling('wood', rect(X, -Z, Z), H)
    wall(L, 2 * Z, H, 'plaster'); wall(Rr, 2 * Z, H, 'plaster'); wall(Bk, 2 * X, H, 'plaster', (-3.2, 3.2, .45, 2.9)); wall(Fr, 2 * X, H, 'plaster')
    for M, w in ((L, 2 * Z), (Rr, 2 * Z), (Bk, 2 * X), (Fr, 2 * X)):
        for y, h in ((.07, .14), (3.05, .14), (H - .08, .16)): box(W, 'beam', (0, y, .05), (w, h, .1), base=M, skip='new')
        for x in (-w / 2, w / 2): box(W, 'beam', (x, H / 2, 0), (.26, H, .26), base=M, skip='tb')
    for x in (-3.0, -1, 1, 3): box(W, 'beam', (x, H - .12, 0), (.16, .2, 2 * Z), skip='nst')
    for x in (-3.2, -1.07, 1.07, 3.2): box(W, 'beam', (x, 1.67, -Z), (.12, 2.5, .22), skip='tb')
    for y in (.45, 2.9): box(W, 'beam', (0, y, -Z + .02), (6.6, .1, .34), bev=.01)
    doors(Fr, 1.8, 2.45, 'beam', 'wood', 'indigo', 'steel')
    # حديقة المطر خلف الزجاج
    poly(P, 'moss', [(-6, -.2, -3.6), (6, -.2, -3.6), (6, .1, -8), (-6, .1, -8)], uv=lambda p: (p[0], p[2])); lathe(P, 'water', [(1.5, 0), (0, .001)], at(-.9, -.12, -5.4) @ Matrix.Diagonal((1.25, 1, .7, 1)), 32)
    for i in range(16): t = 2 * pi * i / 16; rock(P, 'stone', (-.9 + 1.95 * math.cos(t), -.12, -5.4 + 1.1 * math.sin(t)), (.2, .13, .17), i)
    for i, (x, z, s) in enumerate(((2.3, -5.6, .8), (3.1, -5.1, .45), (1.7, -6.3, .5), (-3.6, -6.2, .7))): rock(P, 'stone', (x, .1, z), (s * .8, s, s * .7), 40 + i)
    for i in range(20):
        x = R.choice([R.uniform(-4.2, -2.2), R.uniform(2.6, 4.4), R.uniform(-1, 3)]); z = R.uniform(-7.6, -6.4); h = R.uniform(3, 4.6); lean = R.uniform(-.25, .25); rod(P, 'bamboo', (x, -.2, z), (x + lean, h, z), .035, 7, .025)
        for _ in range(7): t = R.uniform(.35, 1); q = (x + lean * t, h * t, z + .03); s = R.uniform(.16, .28); poly(P, 'leaf', [(0, 0, 0), (s * .5, .025, 0), (s, -.03, 0), (s * .5, -.025, 0)], at(*q, R.uniform(-1, 1), 0, R.choice([0, pi]) + R.uniform(-.8, .3)))
    hills(-11, 1.9, .8, 'near'); hills(-14, 3.1, 1.1, 'far', 36); backdrop(-16, 13, -3, 11)
    # طاولة الخرائط
    T = at(0, 0, -.75); box(P, 'wood', (0, .74, 0), (2.3, .07, 1.05), base=T, bev=.015); box(P, 'indigo', (0, .66, 0), (2.1, .1, .85), base=T, skip='t')
    for x in (-1, 1): box(P, 'beam', (x * .92, .31, 0), (.1, .62, .7), base=T, bev=.012, skip='tb')
    box(P, 'beam', (0, .22, 0), (1.8, .07, .1), base=T); box(P, 'paper', (0, .781, .02), (1.5, .008, .8), base=T, skip='b')
    for i in range(5):                                              # خطوط كنتور على الخريطة
        n = 26; r0, r1 = .06 + i * .065, .068 + i * .065; v = []
        for j in range(n): t = 2 * pi * j / n; k = 1 + .16 * math.sin(3 * t + i * .4); v += [(-.2 + r0 * k * 1.5 * math.cos(t), .787, r0 * k * math.sin(t)), (-.2 + r1 * k * 1.5 * math.cos(t), .787, r1 * k * math.sin(t))]
        add(P, 'ink', v, [[2 * j, 2 * ((j + 1) % n), 2 * ((j + 1) % n) + 1, 2 * j + 1] for j in range(n)], [[(0, 0)] * 4] * n, T)
    for x, z in ((-.72, -.34), (.72, -.34), (.72, .38), (-.72, .38)): lathe(P, 'steel', [(.035, 0), (.035, .03), (.012, .045), (0, .046)], T @ at(x, .785, z), 12)
    for i in range(3): scroll(T @ at(.92, .83 + (i == 2) * .08, -.12 + i * .1 - (i == 2) * .15, 0, 0, pi / 2), .3, .045)
    # حامل السيوف على اليسار
    box(P, 'beam', (0, .48, .22), (2.2, .9, .4), base=L, bev=.015, skip='nb'); box(P, 'indigo', (0, 1.95, .02), (2.5, 1.6, .03), base=L, skip='n')
    for y in (1.35, 1.8, 2.25):
        for x in (-.55, .55): box(P, 'wood', (x, y, .1), (.06, .12, .16), base=L, bev=.01, skip='n')
        rod(P, 'dark', L @ Vector((-.8, y + .08, .15)), L @ Vector((.45, y + .08, .15)), .024, 8, cap=True); rod(P, 'band', L @ Vector((.5, y + .08, .15)), L @ Vector((.85, y + .08, .15)), .022, 8, cap=True); lathe(P, 'steel', [(0, 0), (.055, 0), (.055, .015), (0, .015)], L @ at(.475, y + .08, .15, 0, 0, pi / 2), 14, False)
    lathe(P, 'stone', [(0, 0), (.09, 0), (.13, .1), (.1, .24), (.05, .28), (.06, .3)], L @ at(-.7, .93, .22), 18)
    # مكتبة على اليمين
    for s in (-1.9, 0, 1.9):
        for x in (-.86, .86): box(P, 'beam', (s + x, 1.2, .18), (.05, 2.4, .36), base=Rr, skip='nb')
        for j in range(6):
            y = .1 + j * .45; box(P, 'wood', (s, y, .18), (1.7, .04, .35), base=Rr, skip='n')
            if j == 5: continue
            for k in (-1, 1):
                if R.random() < .55: books(Rr, s + k * .42 - .36, s + k * .42 + R.uniform(.1, .34), y + .02, ['indigo', 'dark', 'stone', 'band', 'paper'])
                else:
                    for i in range(5): scroll(Rr @ at(s + k * .42 - .24 + i * .11, y + .072, .2, 0, pi / 2), .28, .05)
    def lamp_(x, z, h=1.45):
        lathe(P, 'dark', [(0, 0), (.16, 0), (.15, .03), (.02, .05), (.018, h - .16), (.12, h - .14)], at(x, 0, z), 14); lathe(P, 'lantern', [(.12, 0), (.15, .12), (.15, .22), (.11, .34)], at(x, h - .14, z), 16); lathe(P, 'dark', [(.13, 0), (.13, .02), (0, .05)], at(x, h + .2, z), 14)
    lamp_(-3.7, -2.8); lamp_(3.6, 2.9); lamp_(-3.7, 2.9)
    for x in (-3.0, 3.0): box(P, 'indigo', (x, .06, .9), (.65, .12, .65), .15, bev=.045)
    ground('indigo', [(1.7 * c, .9 + 1.1 * s_) for c, s_ in ((-1, 1), (1, 1), (1, -1), (-1, -1))], .012)
    for z in (-.12, 1.92): box(P, 'steel', (0, .014, z), (3.3, .006, .03), skip='b')
    world(0x9fb4cc, .8); lamp('AREA', (0, 2.4, -4.0), 520, 0xb9d0ec, (0, .8, 1), size=5.5); lamp('AREA', (0, 6, -6), 420, 0xc4d6ea, (0, 0, -5.6), size=6); lamp('AREA', (0, 3.3, .8), 190, 0xdfe8f5, (0, 0, .8), size=4)
    for x, z in ((-3.7, -2.8), (3.6, 2.9), (-3.7, 2.9)): lamp('POINT', (x, 1.55, z), 48, 0xffb060, shadow_soft_size=.16)
    return (.5, 1.65, 3.0), (0, 1.35, -3)

# ================= غرفة الشموع =================
def candle():
    A, H = 4.0, 3.8; n = 8; RR = A / math.cos(pi / n); C = [(RR * math.sin(pi / n + i * 2 * pi / n), RR * math.cos(pi / n + i * 2 * pi / n)) for i in range(n)]; w = 2 * A * math.tan(pi / n)
    plank_tex('floor', 1024, 10, 0x1d1416, 0x3c2826); wood_tex('wood', 512, 0x6a4a44, 0xa07a6c); plaster_tex('plaster', 512, 0x5e2430, 0x7e3440)
    mat('floor', tex='floor', nrm='floor_n', rough=.2); mat('beam', tex='wood', tint=0x3a2a2c, rough=.35); mat('wood', tex='wood', tint=0x7a4a44, rough=.4); mat('plaster', tex='plaster', rough=.9); mat('gold', 0xb08440, rough=.35, metal=.8); mat('dark', 0x151014, rough=.25); mat('stone', 0x57505a, rough=.5)
    mat('water', 0x16283c, rough=.05); mat('wax', 0xf0dfc0, rough=.6); mat('paper', 0xe6d3b0, rough=.95); mat('ink', 0x2a2226, rough=.9); mat('wine', 0x6b1d2c, rough=.95); mat('band', 0x8a2a34, rough=.7); mat('lantern', 0xffb555, emit=30); mat('moon', 0x9fc0ec, emit=2.4)
    pts = C; ground('floor', pts); 
    for i in range(n):
        t = i * 2 * pi / n; M = at(A * math.sin(t), 0, A * math.cos(t), t + pi)
        wall(M, w, H, 'plaster')
        for y, h in ((.08, .16), (2.95, .14), (H - .09, .18)): box(W, 'beam', (0, y, .05), (w, h, .11), base=M, skip='new')
        box(W, 'beam', (C[i][0] * .985, H / 2, C[i][1] * .985), (.26, H, .26), t + pi / n, bev=.02, skip='tb')
        if i in (1, 2, 3, 5, 6, 7):                                 # حواجز ورقية برسم حبر أصلي: تلال وقصب
            for k in (-1, 0, 1):
                S = M @ at(k * .98, 0, .34 + (.1 if k == 0 else 0), k * -.2); box(P, 'beam', (0, 1.15, 0), (.96, 2.1, .045), base=S, bev=.01); box(P, 'paper', (0, 1.17, .012), (.84, 1.94, .04), base=S, skip='n')
                q = R.random() * 6; m = 14; v = []
                for j in range(m + 1): x = -.42 + .84 * j / m; v += [(x, .5 + .2 * math.sin(x * 4 + q) + .08 * math.sin(x * 11 + q), .034), (x, .21, .034)]
                add(P, 'ink', v, [[2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2] for j in range(m)], [[(0, 0)] * 4] * m, S)
                for j in range(3): x = R.uniform(-.3, .3); h = R.uniform(1.1, 1.8); rod(P, 'ink', S @ Vector((x, .4, .036)), S @ Vector((x + .07, h, .036)), .007, 5, .003); poly(P, 'ink', [(0, 0, 0), (.09, .02, 0), (.2, -.04, 0), (.09, -.02, 0)], S @ at(x + .06, h * .85, .037, 0, 0, R.uniform(-.6, .6)))
        a_, b_ = Vector((C[i][0], H, C[i][1])), Vector((C[(i - 1) % n][0], H, C[(i - 1) % n][1])); ap = 1.0 / RR; v = [a_, b_, Vector((b_.x * ap, 4.5, b_.z * ap)), Vector((a_.x * ap, 4.5, a_.z * ap))]; add(W, 'wood', v, [[0, 1, 2, 3]], [[(0, 0), (0, 1.6), (1.6, 1), (1.6, .6)]])
        d = v[3] - v[0]; box(W, 'beam', (v[0] + v[3]) / 2, (.14, .16, d.length), t + pi / n + pi, -math.atan2(d.y, math.hypot(d.x, d.z)), skip='ns')
    poly(W, 'moon', [(math.sin(2 * pi * i / 32) * 1.02, 4.52, math.cos(2 * pi * i / 32) * 1.02) for i in range(32)], flip=True); ringstrip(W, 'beam', .92, 1.08, -.1, .1, at(0, 4.48, 0, 0, pi / 2), 32)
    for i in range(-2, 3): L_ = math.sqrt(max(.01, .95 ** 2 - (i * .32) ** 2)); box(W, 'beam', (i * .32, 4.47, 0), (.035, .05, 2 * L_)); box(W, 'beam', (0, 4.47, i * .32), (2 * L_, .05, .035))
    doors(at(0, 0, A, pi), 1.7, 2.4, 'beam', 'wood', 'wine', 'gold')
    # حوض ماء ساكن على كل جانب، والممر بينهما فاضي
    for s in (-1, 1):
        M = at(s * 2.2, 0, .35)
        for x, z, a_, b_ in ((0, -1.05, 1.3, .18), (0, 1.05, 1.3, .18), (-.56, 0, .18, 1.95), (.56, 0, .18, 1.95)): box(P, 'stone', (x, .14, z), (a_, .28, b_), base=M, bev=.02, skip='b')
        poly(P, 'water', [(-.5, .2, 1), (.5, .2, 1), (.5, .2, -1), (-.5, .2, -1)], M)
        for x, z, r in ((-.2, -.5, .13), (.18, .3, .16), (-.1, .62, .1)): lathe(P, 'gold' if r < .12 else 'wood', [(r, 0), (r, .008), (0, .01)], M @ at(x, .202, z), 16); CANDLES.append((M @ Vector((x, .212, z)), .07, .022))
    # طاولة الشاي
    T = at(0, 0, -1.35); box(P, 'wood', (0, .4, 0), (1.5, .055, .8), base=T, bev=.015); box(P, 'gold', (0, .365, 0), (1.44, .012, .74), base=T)
    for x in (-1, 1): box(P, 'beam', (x * .62, .18, 0), (.08, .36, .6), base=T, bev=.01, skip='tb')
    lathe(P, 'dark', [(0, 0), (.09, 0), (.12, .06), (.1, .12), (.04, .15), (.014, .16), (.02, .18), (0, .19)], T @ at(.3, .43, 0), 18); rod(P, 'dark', T @ Vector((.39, .5, 0)), T @ Vector((.5, .57, 0)), .018, 7, .01)
    for x, z in ((0, .18), (.08, -.2)): lathe(P, 'band', [(.022, 0), (.036, .03), (.04, .065), (.032, .065), (.022, .02)], T @ at(x, .43, z), 12)
    box(P, 'paper', (-.38, .432, .02), (.42, .008, .5), .12, base=T, skip='b'); scroll(T @ at(-.38, .47, -.28, .12, 0, pi / 2), .42, .035)
    for x in (-1.25, 1.25): box(P, 'wine', (x, .06, -1.35), (.6, .12, .6), bev=.045)
    ground('wine', [(-.95, 2.6), (.95, 2.6), (.95, -.6), (-.95, -.6)], .012)
    for x in (-.88, .88): box(P, 'gold', (x, .014, 1.0), (.03, .006, 3.2), skip='b')
    ringstrip(P, 'gold', .6, .66, 0, .04, at(0, 2.0, -A + .02), 48); poly(P, 'gold', [(.36 * math.sin(t) * (1 - .55 * max(0, math.cos(t))), .42 * math.cos(t) * (1.15 if math.cos(t) > 0 else .8), 0) for t in [-2 * pi * i / 28 for i in range(28)]], at(0, 1.96, -A + .05))
    # أبراج شموع
    for i in range(n):
        if i in (0, 7): continue
        x, z = C[i][0] * .8, C[i][1] * .8
        for j in range(6): t = j * 2.4; r = .06 + .035 * j; h = R.uniform(.14, .34); hb = .05 + (.5 - j * .07 if i % 2 else .1); lathe(P, 'dark', [(0, 0), (.07, 0), (.065, hb), (0, hb)], at(x + r * math.cos(t), 0, z + r * math.sin(t)), 12, False); CANDLES.append((Vector((x + r * math.cos(t), hb, z + r * math.sin(t))), h, .032))
        LAMPS.append((x, .95, z, 34))
    for x in (-.62, .62): CANDLES.append((Vector((x, .43, -1.55)), .16, .026))
    for c, h, r in CANDLES:
        lathe(P, 'wax', [(r, 0), (r, h), (r * .7, h + .004), (0, h - .006)], at(*c), 10); lathe(P, 'lantern', [(0, 0), (.011, .014), (.012, .026), (.006, .046), (0, .062)], at(c[0], c[1] + h + .008, c[2]), 7)
    world(0x4a3a56, .3); lamp('AREA', (0, 4.3, 0), 70, 0x86aef0, (0, 0, 0), size=1.7)
    for x, y, z, e in LAMPS: lamp('POINT', (x, y, z), e, 0xff9a42, shadow_soft_size=.16)
    lamp('POINT', (0, 1.0, -1.35), 20, 0xffa850, shadow_soft_size=.12); lamp('AREA', (0, 3.4, 1.0), 60, 0xffb878, (0, .6, -1), size=2.5)
    MATS['lantern'].node_tree.nodes; return (.35, 1.65, 3.4), (0, 1.35, -3)
CANDLES, LAMPS = [], []

# ================= قاعة الصخر =================
def rock_hall():
    X, Z, H = 6, 5, 6
    block_tex('floor', 1024, 3, 3, 0x3b3538, 0x5e5554, .6); block_tex('stone', 1024, 3, 6, 0x4a4142, 0x74665f, .6, rough=.1); sky_tex((0xffa257, 0xd6432f, 0x7d1c2c, 0x2c0f22), 0xff7a48, 0x3c1424, .85, (.5, .5, 0xffd9a0, .05))
    mat('floor', tex='floor', nrm='floor_n', rough=.45); mat('stone', tex='stone', nrm='stone_n', rough=.85); mat('slab', 0x5a5051, rough=.7); mat('darkstone', 0x322c30, rough=.6); mat('copper', 0xb06a3c, rough=.38, metal=.85); mat('cloth', 0x7c1f22, rough=.95); mat('iron', 0x25211f, rough=.5, metal=.6); mat('coal', 0x1a1413, rough=1); mat('lantern', 0xff8a2c, emit=14); mat('ember', 0xff4a18, emit=5); mat('sky', tex='view', emit=1.2, unlit=True, both=True); mat('far', 0x3b1626, emit=1, both=True)
    L, Rr, Bk, Fr = sides(X, Z); ground('floor', rect(X, -Z, Z), s=3); ceiling('stone', rect(X, -Z, Z), H, 3); wall(L, 10, H, 'stone', s=3); wall(Rr, 10, H, 'stone', s=3); wall(Fr, 12, H, 'stone', s=3); wall(Bk, 12, H, 'stone', (-.7, .7, 1.7, 5.4), 3)
    for x in (-.78, .78): box(W, 'darkstone', (x, 3.55, -Z - .1), (.2, 3.9, .7), bev=.03)
    for y in (1.62, 5.48): box(W, 'darkstone', (0, y, -Z - .1), (1.76, .2, .7), bev=.03)
    for y in (2.6, 3.55, 4.5): box(W, 'copper', (0, y, -Z), (1.4, .05, .05))
    hills(-9, 1.2, .8, 'far', 16); backdrop(-12, 6, -1, 11)
    for M, w in ((L, 10), (Rr, 10), (Fr, 12), (Bk, 12)): box(W, 'darkstone', (0, .16, .08), (w, .32, .2), base=M, bev=.03, skip='nb'); box(W, 'darkstone', (0, H - .2, .1), (w, .4, .24), base=M, skip='nt')
    for s in (-1, 1):
        for z in (-3.3, 0, 3.3):
            c = (s * 4.55, 0, z); box(P, 'darkstone', (c[0], .2, z), (1.05, .4, 1.05), bev=.05, skip='b'); lathe(P, 'slab', [(.42, .4), (.34, .75), (.31, 3), (.34, 5.1), (.5, 5.5)], at(*c), 12, False); box(P, 'darkstone', (c[0], 5.72, z), (1.15, .48, 1.15), bev=.04, skip='t')
            for y in (.95, 4.7): lathe(P, 'copper', [(.36, -.05), (.37, 0), (.36, .05)], at(c[0], y, z), 20)
        for z in (-1.65, 1.65):
            M = at(s * 5.9, 0, z, -s * pi / 2); box(P, 'cloth', (0, 3.1, .06), (1.2, 3, .025), base=M, skip='n'); rod(P, 'copper', M @ Vector((-.72, 4.62, .08)), M @ Vector((.72, 4.62, .08)), .035, 8, cap=True)
            poly(P, 'cloth', [(-.6, 1.6, .06), (0, 1.25, .06), (.6, 1.6, .06)], M)
            for y, k in ((3.7, .42), (3.35, .3), (3.0, .18)): poly(P, 'copper', [(-k, y, .078), (0, y - .16, .078), (k, y, .078), (0, y - .07, .078)], M)
        for z, x in ((-1.55, 2.45), (2.6, 2.75)):
            b = at(s * x, 0, z); lathe(P, 'iron', [(0, 0), (.3, 0), (.26, .06), (.07, .12), (.06, .72), (.2, .82), (.4, 1.02), (.42, 1.1), (.37, 1.1), (.3, .98)], b, 16); lathe(P, 'copper', [(.425, 1.05), (.44, 1.08), (.425, 1.11)], b, 20); lathe(P, 'coal', [(.36, 1.02), (0, 1.1)], b, 12, False)
            for i in range(7): t = i * 2.4; r = .035 * i; h = R.uniform(.24, .5) * (1 - r * 1.5); lathe(P, 'lantern' if i < 4 else 'ember', [(0, 0), (.07, .06), (.075, .12), (.035, h * .7), (0, h)], b @ at(r * math.cos(t), 1.05, r * math.sin(t), t, R.uniform(-.15, .15)), 7)
            LAMPS.append((s * x, 1.65, z, 210))
    for i in range(3): box(P, 'slab', (0, .09 + i * .18, -3.55 - i * .16), (5.0 - i * .7, .18, 2.9 - i * .34), bev=.02, skip='b')
    ground('cloth', [(-.8, 4.2), (.8, 4.2), (.8, -2.05), (-.8, -2.05)], .012)
    for x in (-.72, .72): box(P, 'copper', (x, .015, 1.08), (.04, .006, 6.2), skip='b')
    S = at(0, .54, -4.1); box(P, 'darkstone', (0, .25, 0), (1.3, .5, .8), base=S, bev=.04, skip='b'); box(P, 'cloth', (0, .53, .04), (.85, .07, .66), base=S, bev=.025); box(P, 'darkstone', (0, .98, -.36), (1.3, 1.1, .2), base=S, bev=.04)
    for x in (-1, 1): box(P, 'slab', (x * .56, .68, .02), (.2, .36, .78), base=S, bev=.03); box(P, 'copper', (x * .56, .875, .02), (.22, .03, .8), base=S, bev=.006)
    doors(Fr, 2.2, 3.1, 'darkstone', 'iron', 'copper', 'copper')
    for i in range(16): s = R.choice((-1, 1)); q = R.uniform(.07, .2); rock(P, 'slab', (s * R.uniform(5.1, 5.75), q * .5, R.uniform(-4.6, 4.6)), (q, q * .7, q), i)
    world(0x7a4450, .5); lamp('SUN', (0, 6.5, -12), 5, 0xff6a3a, (0, 0, 1), angle=rad(1)); lamp('AREA', (0, 3.6, -4.8), 320, 0xff5a36, (0, .5, 1), size=2); lamp('AREA', (0, 5.6, 0), 420, 0xd8a8a0, (0, 0, 0), size=6)
    for x, y, z, e in LAMPS: lamp('POINT', (x, y, z), e, 0xff8a3a, shadow_soft_size=.25)
    return (1.0, 1.7, 4.5), (0, 1.9, -4)

# ================= المكتب الأبيض =================
def white():
    X, Z, H = 4.5, 4, 4
    block_tex('floor', 1024, 2, 2, 0xd5dbe1, 0xeef2f5, .22, False, .01); wood_tex('wood', 512, 0xcdb594, 0xe8d6ba); sky_tex((0xe8f5ff, 0xa9dbfa, 0x5bb0ee, 0x2f86d8), 0xffffff, 0xb9d6ec, .95)
    mat('floor', tex='floor', nrm='floor_n', rough=.12); mat('white', 0xeff2f5, rough=.6); mat('wood', tex='wood', rough=.5); mat('black', 0x15181d, rough=.3); mat('blue', 0x4f9fdc, rough=.85); mat('soft', 0xb9cede, rough=.95); mat('steel', 0xcfd6dd, rough=.2, metal=.9); mat('leaf', 0x3f8f62, rough=.7, both=True); mat('soil', 0x3a2f2a, rough=1); mat('navy', 0x233a5e, rough=.7); mat('paper', 0xfafafa, rough=.9)
    mat('lantern', 0xffffff, emit=5); mat('sky', tex='view', emit=1.1, unlit=True, both=True)
    L, Rr, Bk, Fr = sides(X, Z); ground('floor', rect(X, -Z, Z)); wall(L, 8, H, 'white'); wall(Rr, 8, H, 'white'); wall(Fr, 9, H, 'white'); wall(Bk, 9, H, 'white', (-3.6, 3.6, .35, 3.4))
    add(V, 'sky', [(-9, 9, -9), (9, 9, -9), (9, 9, 9), (-9, 9, 9)], [[0, 1, 2, 3]], [[(0, .5), (1, .5), (1, 1), (0, 1)]]); backdrop(-9, 12, -4, 9.2)
    # سقف زجاجي: حواف بيضاء وشبكة نحيفة
    for x0, x1, z0, z1 in ((-X, -3.4, -Z, Z), (3.4, X, -Z, Z), (-3.4, 3.4, -Z, -2.9), (-3.4, 3.4, 2.9, Z)): ceiling('white', [(x0, z1), (x1, z1), (x1, z0), (x0, z0)], H)
    for x in (-3.4, -1.7, 0, 1.7, 3.4): box(W, 'white', (x, H + .06, 0), (.07, .16, 5.8), skip='t')
    for z in (-2.9, -.97, .97, 2.9): box(W, 'white', (0, H + .06, z), (6.8, .16, .07), skip='t')
    for x in (-3.6, -1.2, 1.2, 3.6): box(W, 'black', (x, 1.87, -Z), (.05, 3.05, .1))
    for y in (.35, 3.4): box(W, 'black', (0, y, -Z), (7.25, .05, .12))
    for M, w in ((L, 8), (Rr, 8), (Fr, 9)): box(W, 'black', (0, .04, .012), (w, .08, .024), base=M, skip='nb')
    doors(Fr, 1.8, 2.5, 'black', 'white', 'soft', 'steel')
    T = at(0, 0, -1.55); box(P, 'white', (0, .74, 0), (2.4, .06, .95), base=T, bev=.018); box(P, 'wood', (.72, .42, 0), (.7, .58, .8), base=T, bev=.012)
    for y in (.27, .46): box(P, 'black', (.72, y + .08, .403), (.3, .015, .015), base=T)
    box(P, 'black', (-1.05, .36, 0), (.05, .7, .8), base=T, skip='tb'); box(P, 'blue', (0, .775, .05), (.9, .008, .45), base=T, skip='b'); box(P, 'paper', (-.08, .782, .06), (.3, .006, .4), .1, base=T, skip='b'); box(P, 'navy', (.55, .795, -.15), (.24, .05, .32), .2, base=T, bev=.006); lathe(P, 'white', [(.03, 0), (.042, .09), (.036, .09), (.026, .02)], T @ at(-.62, .77, .16), 14)
    lathe(P, 'steel', [(0, 0), (.09, 0), (.09, .015), (.01, .02), (.01, .4)], T @ at(-.95, .77, -.2), 14); lathe(P, 'lantern', [(0, 0), (.07, .03), (.09, .09), (.07, .15), (0, .18)], T @ at(-.95, 1.15, -.2), 16)
    # أريكة منحنية على اليسار
    c = (-2.2, 1.1); a0, a1, m = rad(-150), rad(-30), 10
    for i in range(m):
        t = a0 + (a1 - a0) * (i + .5) / m; l = 1.62 * (a1 - a0) / m
        for r, y, h, d, mt in ((1.35, .27, .3, .78, 'soft'), (1.68, .58, .52, .2, 'soft'), (1.34, .44, .08, .7, 'white')): box(P, mt, (c[0] + r * math.sin(t), y, c[1] + r * math.cos(t)), (l * r / 1.62 + .012, h, d), t, bev=.03)
        if i % 3 == 0: lathe(P, 'black', [(.025, 0), (.025, .13)], at(c[0] + 1.35 * math.sin(t), 0, c[1] + 1.35 * math.cos(t)), 8)
    for t, mt in ((-2.3, 'blue'), (-1.0, 'navy')): box(P, mt, (c[0] + 1.42 * math.sin(t), .66, c[1] + 1.42 * math.cos(t)), (.42, .4, .13), t, -.25, bev=.05)
    lathe(P, 'white', [(0, 0), (.22, 0), (.2, .02), (.035, .05), (.035, .36), (.42, .38), (.42, .41), (0, .412)], at(c[0] + .1, 0, c[1]), 28); lathe(P, 'blue', [(.03, 0), (.07, .05), (.05, .15), (.03, .18)], at(c[0] + .1, .412, c[1]), 16)
    # رفوف معلّقة
    for j, (y, x, l) in enumerate(((1.0, -.6, 2.6), (1.55, .5, 2.8), (2.1, -.4, 2.4), (2.65, .7, 2.0))):
        box(P, 'white' if j % 2 else 'wood', (x, y, .17), (l, .05, .34), base=Rr, bev=.008, skip='n'); books(Rr, x - l / 2 + .1, x - l / 2 + R.uniform(.6, 1.1), y + .025, ['blue', 'navy', 'paper', 'soft', 'black'])
        for k in range(2):
            q = x + l * (.12 + .24 * k); r = R.uniform(.07, .11)
            if (j + k) % 2: lathe(P, R.choice(['steel', 'blue', 'navy']), [(r * math.sin(pi * i / 10), r - r * math.cos(pi * i / 10)) for i in range(11)], Rr @ at(q, y + .025, .18), 16)
            else: lathe(P, 'white', [(.05, 0), (.07, .09), (.06, .09), (0, .08)], Rr @ at(q, y + .025, .18), 12); [poly(P, 'leaf', [(0, 0, 0), (.03, .08, .01), (0, .2, .05), (-.03, .08, .01)], Rr @ at(q, y + .1, .18, i * .9, R.uniform(.2, .8))) for i in range(7)]
    def plant(x, z, s):
        lathe(P, 'white', [(0, 0), (.17, 0), (.22, .38), (.19, .38), (0, .35)], at(x, 0, z), 20); lathe(P, 'soil', [(.19, .35), (0, .352)], at(x, 0, z), 14)
        for i in range(15):
            t = i * 2.4; h = s * R.uniform(.55, 1.15); o = R.uniform(.12, .42); top = Vector((x + o * math.sin(t), .35 + h, z + o * math.cos(t))); rod(P, 'leaf', (x, .35, z), top, .009, 5, .005); q = R.uniform(.14, .2); poly(P, 'leaf', [(0, 0, 0), (q * .5, q * .7, .03), (0, q * 1.9, -.04), (-q * .5, q * .7, .03)], at(*top, t, R.uniform(.5, 1.1)))
    plant(3.7, -3.2, 1.3); plant(-3.8, -3.1, 1.0); plant(3.8, 3.2, 1.1)
    M = L @ at(-2.4, 2.05, .02); box(P, 'black', (0, 0, 0), (1.5, 1.1, .04), base=M); box(P, 'paper', (0, 0, .012), (1.42, 1.02, .04), base=M, skip='n')
    for i, (x, y, r, mt) in enumerate(((-.25, .05, .3, 'blue'), (.2, -.12, .22, 'navy'), (.4, .22, .1, 'soft'))): lathe(P, mt, [(r, 0), (0, .001)], M @ at(x, y, .034 + i * .002, 0, pi / 2), 32)
    for r, y in ((.62, 2.95), (.4, 2.75)): ringstrip(P, 'lantern', r - .035, r, -.02, .02, at(0, y, .6, 0, pi / 2), 40)
    for i in range(3): t = i * 2 * pi / 3; rod(P, 'steel', (.6 * math.sin(t), 2.96, .6 + .6 * math.cos(t)), (.6 * math.sin(t), H, .6 + .6 * math.cos(t)), .004, 4)
    lathe(P, 'soft', [(1.5, .01), (1.5, .016), (0, .017)], at(-2.0, 0, 1.1), 48, False)
    world(0xbfdcf5, .42); lamp('SUN', (5, 9, -4), 3.2, 0xfff0d8, (0, 0, .6), angle=rad(1.2)); lamp('AREA', (0, 5, 0), 150, 0xd8ebff, (0, 0, 0), size=6); lamp('AREA', (0, 1.9, -4.3), 90, 0xd0e8ff, (0, 1, 2), size=4.5)
    return (.6, 1.65, 3.5), (0, 1.4, -3)

pos, look = dict(rain=rain, candle=candle, rock=rock_hall, white=white)[ROOM]()
for g in (F, W, P, V):
    if g in PARTS: build(g)
if V in OBJ: OBJ[V].visible_shadow = False; OBJ[V].visible_diffuse = False
assert all(p.normal.z > .9 for p in OBJ[F].data.polygons), 'أرضية مقلوبة'
print('TRIS', {g: tris(o) for g, o in OBJ.items()}, sum(map(tris, OBJ.values())), flush=True); setup(SAMPLES)
if MODE == 'preview': render(os.path.join(VW, ROOM + '.jpg'), pos, look, 64, 640, 360, SAMPLES)
elif MODE == 'final': render(os.path.join(VW, ROOM + '.jpg'), pos, look, 64, 960, 540, SAMPLES)
else:
    for g, q in ((F, 512), (W, 768), (P, 1024)): attach(g, bake(g, q, SAMPLES))
    if V in OBJ:
        for m in OBJ[V].data.materials: next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'].default_value = 1
    export(os.path.join(BASE, ROOM + '-raw.glb')); print('DONE', flush=True)
