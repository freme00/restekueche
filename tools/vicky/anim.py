# Bewegliche Teile für die Animation: der Trinkarm in jeder Haltung, Mundformen, Lider.
# Alles entsteht aus derselben Zeichnung wie das Standbild; bei s = 0 ist der Arm genau der freigegebene.
exec(open('vicky.py').read()) if 'SKIN' not in globals() else None

def lerp(a, b, t): return a + (b - a) * t
def lerp2(a, b, t): return (lerp(a[0], b[0], t), lerp(a[1], b[1], t))
def smooth(t, a=0.0, b=1.0): t = max(0, min(1, (t - a) / (b - a))); return t*t*(3-2*t)
def spline(keys, s):
    """Weiche Kurve durch Schlüsselwerte [(s, wert…), …]"""
    k = keys; i = 0
    while i < len(k) - 2 and s > k[i+1][0]: i += 1
    a, b = k[i], k[i+1]; a0 = k[max(0, i-1)]; b1 = k[min(len(k)-1, i+2)]; h = b[0] - a[0]; t = max(0, min(1, (s - a[0]) / h)); out = []
    for j in range(1, len(a)):
        ma = (b[j] - a0[j]) / max(1e-6, b[0] - a0[0]) * h if i > 0 else (b[j] - a[j])
        mb = (b1[j] - a[j]) / max(1e-6, b1[0] - a[0]) * h if i < len(k) - 2 else (b[j] - a[j])
        out.append((2*t**3-3*t*t+1)*a[j] + (t**3-2*t*t+t)*ma + (-2*t**3+3*t*t)*b[j] + (t**3-t*t)*mb)
    return out if len(out) > 1 else out[0]

M0 = MUG; S0 = (592, 562); E0 = (546, 733); W0 = (598.5, 716); C0 = (634, 678); EL0 = math.radians(13.4)
# Haltungen beim Trinken: Mitte des Becherrands, Blickhöhe auf den Becher (Grad), Neigung im Bild (Grad),
# Drehung des Handgelenks (Grad), Ellbogen. Der Ellbogen wandert beim Heben nach außen und nach vorn (im Bild kürzer).
PATH = [(0, 704, 628, 13.4, 0, 0, 546, 733), (.36, 703, 574, 11, -2.5, -1, 539, 722), (.7, 689, 513, 8, -1.5, -5, 522, 688), (1, 675, 468.5, 5, 0, -8, 509, 646)]
TILT = (675, 451, -14, 3, -10, 501, 632)

def pose(s, t=0):
    mx, my, el, ro, wr, ex, ey = spline(PATH, s)
    if t: mx, my, el, ro, wr, ex, ey = (lerp(a, b, t) for a, b in zip((mx, my, el, ro, wr, ex, ey), TILT))
    # Hand hängt am Henkel; das Handgelenk dreht sich ein wenig mit
    r = math.radians(ro); w = math.radians(wr)
    C = rot((C0[0]+mx-M0[0], C0[1]+my-M0[1]), (mx, my), r)
    v = rot((W0[0]-C0[0], W0[1]-C0[1]), (0, 0), w+r)
    return dict(s=s, t=t, M=(mx, my), el=math.radians(el), ro=ro, r=r, wr=w, C=C, W=(C[0]+v[0], C[1]+v[1]), E=(ex, ey))
def rot(p, c, a): return (c[0] + (p[0]-c[0])*math.cos(a) - (p[1]-c[1])*math.sin(a), c[1] + (p[0]-c[0])*math.sin(a) + (p[1]-c[1])*math.cos(a))

# ------------------------------------------------------------------ Knochen: Punkte der Ruhehaltung in andere Haltungen mitnehmen
class Bone:
    """Strecke A→B; ein Punkt wird als (Anteil längs, Abstand quer) gemerkt. Längs dehnt sich mit, quer bleibt die Breite."""
    def __init__(b, A, B, A2, B2):
        b.A, b.B, b.A2, b.B2 = A, B, A2, B2
        b.L = math.hypot(B[0]-A[0], B[1]-A[1]); b.L2 = math.hypot(B2[0]-A2[0], B2[1]-A2[1])
        b.u = ((B[0]-A[0])/b.L, (B[1]-A[1])/b.L); b.u2 = ((B2[0]-A2[0])/b.L2, (B2[1]-A2[1])/b.L2)
    def ab(b, p): x, y = p[0]-b.A[0], p[1]-b.A[1]; return (x*b.u[0]+y*b.u[1])/b.L, -x*b.u[1]+y*b.u[0]
    def at(b, a, q): return (b.A2[0]+b.u2[0]*a*b.L2-b.u2[1]*q, b.A2[1]+b.u2[1]*a*b.L2+b.u2[0]*q)
    def __call__(b, p, wide=1): a, q = b.ab(p[:2]); return (*b.at(a, q*wide), *p[2:])
    def start(b, p):
        """starr am Anfang A (Ellbogen)"""
        a, q = b.ab(p[:2]); k = a*b.L; return (b.A2[0]+b.u2[0]*k-b.u2[1]*q, b.A2[1]+b.u2[1]*k+b.u2[0]*q, *p[2:])
    def end(b, p):
        """starr am Ende B (Ellbogenkappe, Manschette): keine Dehnung längs"""
        a, q = b.ab(p[:2]); k = (a-1)*b.L; return (b.B2[0]+b.u2[0]*k-b.u2[1]*q, b.B2[1]+b.u2[1]*k+b.u2[0]*q, *p[2:])

OUT = [(613, 543.5, 1), (602, 547.5), (589, 553.5), (579, 564), (571.5, 582), (562, 614), (551, 652), (540, 688), (531.5, 714), (527, 731), (528, 744), (536.5, 751.5), (549, 752), (567, 745.5), (587, 735.5), (604, 727, 1)]
INN = [(593, 705, 1), (578, 710), (566, 711.5), (563, 709), (572, 690), (583, 662), (594, 634), (603, 610), (610, 590), (612, 566)]

def arm_geo(P):
    U = Bone(S0, E0, S0, P['E']); F = Bone(E0, W0, P['E'], P['W']); s, t = P['s'], P['t']
    q = smooth(s, .25, .95)      # wie weit der Unterarm über den Oberarm geklappt ist
    # Ellbogenkappe: ein gemeinsamer Bogen für beide Hälften; w = 0 dreht mit dem Oberarm, 1 mit dem Unterarm
    turn = lambda b: math.atan2(b.u2[1], b.u2[0]) - math.atan2(b.u[1], b.u[0]); dU, dF = turn(U), turn(F)
    elb = lambda p, w, k=1: (lambda z: ((z[0]-E0[0])*k+P['E'][0], (z[1]-E0[1])*k+P['E'][1]))(rot(p, E0, lerp(dU, dF, w)))
    lift = smooth(s, .3, 1) + .3*t
    cap = [(613, 543.5, 1), (602-1*lift, 547.5-1.5*lift), (589-3*lift, 553.5-3.5*lift), (579-4*lift, 564-5*lift)]
    # Oberarm: außen von der Schulter bis um den Ellbogen, innen zurück zur Achsel
    # Ist der Unterarm hochgeklappt (m = 1), verschwindet die äußere Kante des Oberarms am Ellbogen hinter ihm
    m = 1 if s > .83 else 0
    outer = cap + [U(OUT[4]), U(OUT[5]), U(OUT[6], lerp(1, .85, m)), U(OUT[7], lerp(1, .6, m)), lerp2(lerp2(U(OUT[8]), U.end(OUT[8]), .5), F.start((541, 722)), m)]
    n = smooth(s, .5, .92); tip = [elb(p, w, 1-n*k) for p, w, k in zip(OUT[9:13], (0, .33, .67, 1), (.17, .2, .13, .02))]
    back = [elb((lerp(x, E0[0], .16*q), lerp(y, E0[1], .16*q)), w) for x, y, w in ((560, 745.5, 1), (565, 737, .9), (567, 723, .5), (563, 709, 0))]
    inner = [(612, 566)]; inner = [U(p, lerp(1, .92, q)) for p in INN[4:9]] + inner
    # Unterarm: A-Kante (in Ruhe oben), B-Kante (in Ruhe unten), Kappe am Ellbogen
    A, B = (593, 705), (604, 727)
    Aw, Bw = F.end(A), F.end(B)
    a_edge = [(*Aw, 1), F(INN[1]), F(INN[2])]
    b_edge = [F(OUT[13]), F(OUT[14]), (*Bw, 1)]
    return dict(U=U, F=F, q=q, m=m, n=n, elb=elb, lift=lift, outer=outer, tip=tip, back=back, inner=inner, a_edge=a_edge, b_edge=b_edge, Aw=Aw, Bw=Bw)

def ink_poly(pts, w, seed, **k): d.ink(curve(pts), w, seed=seed, **k)

def draw_arm(P, texture=1.0):
    G = arm_geo(P); U, F, q = G['U'], G['F'], G['q']; s = P['s']
    tex = lambda shape, k=1: [(shape, '#E3DCCB', round(.35*texture*k, 3), 'mott2', 'multiply')] if texture > .02 else [(shape, '#E3DCCB', .16, None, 'multiply')]
    # ---- Oberarm
    u = curve(G['outer'] + G['tip'] + G['back'] + G['inner'], True)
    sh = [U(p) for p in [(612, 560), (608, 600), (594, 636), (582, 664), (570, 692), (560, 712), (548, 722), (548, 706), (560, 672), (578, 624), (592, 580)]]
    ub = [U.end(p) for p in [(520, 742), (534, 748), (552, 746), (574, 736), (590, 760), (560, 766), (516, 762)]]
    region(u, BLOUSE, tex(u) + [(curve(sh, True), BSH, .75, 'b3', 'multiply'), (curve(ub, True), BSH, .8, 'b2', 'multiply')])
    elb = G['elb']; G['ring'] = G['a_edge'] + [F.start((558, 711.5)), F.start((548.5, 714))] + G['tip'] + G['b_edge']
    f = curve(G['ring'] if G['m'] else G['a_edge'] + [F.start((560, 711.5)), F.start((547, 716.5))] + [elb(p, w, 1-G['n']*k) for p, w, k in (((534.5, 724), .15, .2), ((529.5, 734), .1, .19), ((531.5, 743), .36, .21), ((538.5, 749), .7, .14), ((549, 750), 1, .03))] + G['b_edge'], True)
    if q > .02:    # Unterarm wirft Schatten auf den Oberarm
        c = d.clip(D(u)); d.push(f'clip-path="url(#{c})"')
        d.add(f'<path d="{D([(x+5, y+7) for x, y in f])}" fill="#A89E8C" opacity="{round(.55*q, 3)}" filter="url(#b3)" style="mix-blend-mode:multiply"/>'); d.pop()
    whole = curve(G['outer'] + G['tip'] + G['b_edge']); G['low'] = whole[len(curve(G['outer'] + G['tip'][:2])) - 1:]
    d.ink(curve(G['outer']) if G['m'] else whole[:len(whole) - len(G['low']) + 30], 2.5, seed=141, tout=8)
    d.ink(curve(G['back'][1:] + G['inner']), 2.3, seed=142, tout=10)
    for p, w in (([(588, 560), (583, 572), (580, 588)], 1.2), ([(604, 588), (596, 598), (590, 612)], 1.3)): fold([U(x) for x in p], w)
    if q < .5: fold([U.end(p) for p in [(533, 712), (540, 709), (549, 700)]], 1.2, op=.9*(1-smooth(q, 0, .5)))
    return G, f, tex

def draw_forearm(P, G, f, tex):
    U, F, q = G['U'], G['F'], G['q']
    region(f, BLOUSE, tex(f) + [(curve([F(p) for p in [(533, 745), (552, 746), (574, 736), (604, 719), (612, 735), (560, 766), (530, 762)]], True), BSH, .8, 'b2', 'multiply'),
                                (curve([F(p) for p in [(563, 709), (552, 716), (541, 727), (549, 727), (566, 719), (580, 712)]], True), '#A89E8C', .55*(1-q), 'b1', 'multiply')])
    if G['m']:      # hochgeklappt: ein einziger Umriss von der Manschette um den Ellbogen und zurück
        d.ink(curve(G['ring']), 2.45, seed=143)
    else:           # untere Kante aus der Ellbogenkappe heraus, obere Kante läuft als Falte in die Armbeuge
        d.ink(G['low'], 2.5, seed=143, tin=5)
        d.ink(curve(G['a_edge'] + [F.start((lerp(563, 560, q), lerp(709, 711.5, q))), F.start((lerp(555, 552, q), lerp(713.5, 713.5, q))), F.start((lerp(545, 543, q), lerp(723, 718, q)))]), 2.2, seed=144, tout=14)
    if q < .3: fold([U.end(p) for p in [(556, 700), (546, 706), (537, 716)]], op=.9*(1-smooth(q, 0, .3)))
    fold([F(p) for p in [(566, 716), (558, 723), (552, 734)]]); fold([F(p) for p in [(585, 713), (590, 720), (596, 726)]], 1.2, tin=3); fold([F(p) for p in [(578, 717), (584, 726), (588, 732)]], 1.1, tin=3)

def draw_mug(P):
    """Becher in 3D: el ist die Blickhöhe auf den Becher; unter 0 sieht man ihn von unten (er ist zum Mund gekippt)."""
    cx, y = M0; rx, ry0, h, bx = 32, 7.4, 76, 26.5
    k = math.cos(P['el'])/math.cos(EL0); q = math.sin(P['el'])/math.sin(EL0); aq = abs(q)
    d.push(f'transform="translate({f(P["M"][0]-cx)} {f(P["M"][1]-y)}) rotate({f(P["ro"])} {cx} {y})"')
    Y = lambda v: y + v*k; yb = Y(73.9); bot = lambda v: yb + v*max(.42, aq)
    H = curve([(cx-rx+2, Y(15)), (cx-rx-11, Y(13.5)), (cx-rx-21, Y(20)), (cx-rx-25, Y(34)), (cx-rx-22, Y(50)), (cx-rx-12, Y(61)), (cx-rx+5, Y(62))])
    a, l, r = ribbon(H[::6] + [H[-1]], [7.5, 7.5]); region(a, '#D98C80', [([(x, z+1.5) for x, z in l] + r[::-1], '#A9564B', .4, None, 'multiply'), (D(circle(650, Y(25), 10, 6)), '#8E4438', .55, 'b1', 'multiply')]); d.ink(l, 2.1, seed=151); d.ink(r, 2.1, seed=152)
    top = [(cx+rx, y, 1), (cx+16, y+ry0*.88*q), (cx, y+ry0*q), (cx-16, y+ry0*.88*q)] if q >= 0 else [(cx+rx, y, 1)] + [(cx+rx*math.cos(a), y+ry0*q*math.sin(a)) for a in (math.pi*i/12 for i in range(1, 12))]
    s = curve([(cx-rx, y, 1), (cx-rx+1.5, Y(30)), (cx-bx-1, yb-11.9*k), (cx-bx+5, yb-.4), (cx-12, bot(5.1)), (cx, bot(6.1)), (cx+12, bot(5.1)), (cx+bx-5, yb-.4), (cx+bx+1, yb-11.9*k), (cx+rx-1.5, Y(30))] + top, True)
    region(s, '#EFA79B', [(curve([(cx+rx+4, y-9), (cx+17, y-5), (cx+16, Y(44)), (cx+6, Y(84)), (cx+40, Y(84)), (cx+44, Y(20))], True), '#C56E62', .55, 'b1', 'multiply'), (curve([(cx-rx+5, Y(12)), (cx-rx+10, Y(13)), (cx-bx+6, Y(58)), (cx-bx+2, Y(56))], True), '#FCE3DA', .9, 'b1'),
                          (rect(cx-40, Y(66), 80, 20), '#B65F54', .4, 'b3', 'multiply'), (s, '#C56E62', .22, 'mott2', 'multiply'), (s, '#A9564B', .12, 'grain', 'multiply')]
           + ([(curve([(cx-rx-2, y-14), (cx+rx+2, y-14), (cx+rx, y+3), (cx+16, y+3+ry0*.88*q), (cx, y+3+ry0*q), (cx-16, y+3+ry0*.88*q), (cx-rx, y+3)], True), '#F6C5BA', round(min(1, -q*2)*.8, 2), 'b1')] if q < 0 else []))
    if q < -.05:   # Boden von unten: Standring
        o = circle(cx, yb-1.2, bx-6, (bx-6)*math.sin(-P['el'])*.86); c = d.clip(D(s)); op = round(min(1, -q*1.6), 2)
        d.push(f'clip-path="url(#{c})"'); d.fill(D(o), '#D98C80', op); d.ink(o, 1.1, '#8E4438', .8*op, closed=True, seed=156); d.pop()
    d.ink(s, 2.4, closed=True, seed=153, press=.2)
    if q > .06:
        ry = ry0*q; o = circle(cx, y, rx, ry); d.fill(D(o), '#F6C5BA'); i = circle(cx, y+.6*q, rx-3, max(.35, ry-1.9*min(1, q*1.3)))
        region(i, '#B4623B', [(D(circle(cx+4, y+3.4*q, rx-9, max(.3, (ry0-3)*q))), '#D08A55', .8, 'b1'), (rect(cx-40, y-8*q, 80, 6.5*q), '#6E331C', .55, 'b1', 'multiply')]); d.ink(i, lerp(.5, 1.0, min(1, q)), '#7A3A28', closed=True, seed=154); d.ink(o, 2.1, closed=True, seed=155)
    d.pop()

def draw_hand(P, F):
    """Hand am Henkel; die Handwurzel bleibt in der Manschette und biegt sich so mit dem Unterarm."""
    k = math.cos(P['el'])/math.cos(EL0); yh = 662 - M0[1]
    dx, dy, sy = P['M'][0]-M0[0], P['M'][1]-M0[1], (k-1)*yh
    d.push(f'transform="translate({f(dx)} {f(dy)}) rotate({f(P["ro"])} {M0[0]} {M0[1]}) translate(0 {f(sy)})"')
    back = lambda p: (lambda z: (z[0], z[1]-sy))(rot((p[0]-dx, p[1]-dy), M0, -P['r']))
    hand_mug([back(F.end(p)) for p in ((598, 703), (609, 726))]); d.pop()

def armhole(i):
    c = d.clip(D(TORSO)); d.push(f'clip-path="url(#{c})"'); p, s = BANDS[i]; rib([(p[0][0]-(4 if s == 90 else -4), 532)] + p, 7.5, s); d.pop()
    d.ink(curve([[(629.5, 536.4), (618, 541.5), (604, 547)], [(718.5, 536.4), (730, 541.5), (744, 547)]][i]), 2.3, seed=94+i)

def full_arm(s, t=0, part=None):
    """part: 'back' nur Oberarm und Armloch, 'front' nur Unterarm, Hand und Becher (für die Animation getrennt)"""
    global d
    P = pose(s, t); tx = 1 - smooth(s, 0, .25)
    if part == 'front': keep = d; d = Doc(keep.vb); d.defs = keep.defs; d.n = keep.n     # Oberarm nur durchrechnen, nicht zeichnen
    G, f_, tex = draw_arm(P, tx)
    if part == 'front': keep.n = d.n; d = keep
    if part != 'front': armhole(0)
    if part != 'back': draw_forearm(P, G, f_, tex); draw_mug(P); draw_hand(P, G['F']); cuff(G['Aw'], G['Bw'], 13, 164)
    return P

# ------------------------------------------------------------------ Mund: offen (o), rund (r), Lächeln (k); alles 0 = freigegebenes Bild
def mouth_at(o=0, r=0, k=0):
    if o < .01 and r < .01 and k < .01: return mouth()
    cx = 674; hw = (1 + .10*k) * (1 - .52*r) * (1 - .10*o*(1-r))
    LN = [(650, 447.6), (653, 449.9), (658, 452.4), (666, 454.9), (674, 456), (681, 455.6), (688, 454), (694.5, 452), (698, 449.2)]
    UT = [(652, 449.4), (658, 449.6), (664.5, 448.4), (669.5, 447.8), (674, 449.2), (678.6, 448.1), (684, 449.2), (690, 450.8), (695.5, 451.6)]
    LB = [(655, 451.4), (661, 456.8), (668, 460.8), (675, 461.6), (682.5, 460.4), (689, 456.8), (693.5, 452.6)]
    ln = curve(LN); X = lambda x: cx + (x-cx)*hw
    def ly(x):   # Mundlinie an der Stelle x (Ruhebreite), mit Lächeln und Rundung
        x = max(650, min(698, x)); j = min(range(len(ln)-1), key=lambda i: abs(ln[i][0]-x)); y = ln[j][1]; u = abs(x-cx)/24
        y += k*(.9*(1-u) - 2.6*u**1.7); return lerp(y, 454.4, .8*r)
    pr = lambda x: max(0, 1-((x-cx)/23.4)**2)**lerp(.62, .5, r)
    up = lambda x: ly(x) - o*(2.0+1.2*r)*pr(x); lo = lambda x: ly(x) + o*(10.2-2.2*r)*pr(x)
    top = [(X(x), up(x) + (y-ln_y(ln, x))*(1+.12*r-.15*k) - .5*o) for x, y in UT]
    bot = [(X(x), lo(x) + (y-ln_y(ln, x))*(1+.25*r-.10*k)) for x, y in LB]
    xs = [650+48*i/24 for i in range(25)]; ue = [(X(x), up(x)) for x in xs]; le = [(X(x), lo(x)) for x in xs]
    if o > .03:
        hole = ue + le[::-1]; c = d.clip(D(hole)); d.fill(D(hole), '#5B211C'); d.push(f'clip-path="url(#{c})"')
        d.fill(D(circle(cx, lo(cx)+1.5, 15*hw, 5.4*min(1, o*1.4))), '#C96F60', .95, 'filter="url(#b1)"')
        th = min(4.6, 1.2+o*7)*(1-r)
        if th > .6: d.fill(D(ue + [(x, y+th) for x, y in ue[::-1]]), '#FBF4E8')
        d.pop()
    d.fill(D(curve([(*top[0], 1)] + top[1:-1] + [(*top[-1], 1)]) + [p for p in ue[::-1] if top[0][0] < p[0] < top[-1][0]]), '#B9785C', .72)
    d.fill(D(curve([(*bot[0], 1)] + bot[1:-1] + [(*bot[-1], 1)]) + [p for p in le[::-1] if bot[0][0] < p[0] < bot[-1][0]]), '#C98A6E', .72)
    if o > .03: d.ink(ue + le[::-1][1:-1], 1.35, '#5A2A1C', closed=True, var=.08)
    ends = 1 - .8*r; e0 = (X(650)-.2, ly(650)); 
    d.ink(curve([(X(x), up(x)) for x, _ in LN]), 1.7, '#5A2A1C', tin=5, tout=6, seed=9)
    q = [(X(x), lo(674) + y - 456 + .25*k) for x, y in ((664, 460.6), (669, 462.4), (675, 463), (682, 461.8))]; d.ink(curve(q), .9, '#8F5038', .5, tin=5, tout=5)
def ln_y(ln, x): return min(ln, key=lambda p: abs(p[0]-x))[1]

# ------------------------------------------------------------------ Augen in Teilen: Augapfel, Iris, Lid (c = 0 offen … 1 zu)
UP = [(-12.6, 3.6), (-9.5, -1.6), (-4, -5.6), (1.5, -6.6), (7, -4.9), (11.2, -1.2), (13.6, .8)]
LO = [(13.6, .8), (9.5, 4.4), (3.5, 6.4), (-3, 6.4), (-8.5, 5), (-12.6, 3.6)]
def eye_ball(e):
    cx, cy, k, m, _ = e; P = lambda p: (cx+m*p[0]*k, cy+p[1]*k); d.fill(D(curve([P(p) for p in UP]) + curve([P(p) for p in LO])[1:-1]), '#FDF9F1')
def eye_iris(e):
    cx, cy, k, m, lx = e; ix, iy = cx + lx*k, cy - .3*k; r = 6.9*k
    d.fill(D(circle(ix, iy, r)), d.rad(ix, iy, r, [(0, '#5B3520', 1), (.55, '#6E4328', 1), (.86, '#45261A', 1), (1, '#25140E', 1)]))
    d.fill(D(circle(ix, iy+r*.46, r*.62, r*.36)), '#A8683C', .75, 'filter="url(#b1)"'); d.fill(D(circle(ix, iy, r*.5)), '#150B08'); d.ink(circle(ix, iy, r), 1.2, '#1C0F0A', closed=True, var=.05)
def eye_glint(e):
    cx, cy, k, m, lx = e; ix, iy = cx + lx*k, cy - .3*k; d.fill(D(circle(ix+2.4*k, iy-2.6*k, 2.05*k)), '#FFFFFF'); d.fill(D(circle(ix-2.5*k, iy+2.7*k, 1.0*k)), '#FFFFFF', .8)
def eye_lid(e, c):
    cx, cy, k, m, _ = e; P = lambda p: (cx+m*p[0]*k, cy+p[1]*k); N = 40
    up = resample(curve(UP), N); lo = resample(curve(LO[::-1]), N)
    lo2 = [(x, y - 1.0*c*(1-((x-.5)/13.1)**2)) for x, y in lo]
    lid = [(lerp(a[0], b[0], c), lerp(a[1], b[1]-.5*math.sin(math.pi*i/(N-1)), c)) for i, (a, b) in enumerate(zip(up, lo2))]
    ball = d.clip(D([P(p) for p in up] + [P(p) for p in lo[::-1]][1:-1])); d.push(f'clip-path="url(#{ball})"')
    d.add(f'<path d="{D([P(p) for p in lid], False)}" stroke="#7A5A4C" stroke-width="{f(3*k)}" fill="none" opacity=".12"/>'); d.pop()
    if c > .01:
        s = [P((x, y-.6)) for x, y in up] + [P(p) for p in lid[::-1]]
        region(s, '#CC9870', [([P((x, y-1)) for x, y in up] + [P((x, y+2.2)) for x, y in up[::-1]], '#A8623C', .35, 'b1', 'multiply'), ([P((x*.7+.5, lerp(a[1], y, .62)-1)) for a, (x, y) in zip(up, lid)] + [P((x*.7+.5, lerp(a[1], y, .62)+1)) for a, (x, y) in zip(up, lid)][::-1], '#E9BE98', .5*c, 'b1')])
    d.ink([P(p) for p in lo2[::-1]], 1.0, '#7A4229', .75*(1-.6*c), tin=6, tout=8, seed=int(cx))
    d.ink([P(p) for p in lid], lerp(2.2, 2.0, c)*k, '#2E1A12', tin=8, tout=5, seed=int(cx)+1, var=.08)
    fl = [(lerp(a, b, c), lerp(p, q, c)) for (a, p), (b, q) in zip([(11.4, -1.2), (14, -2.4), (15.6, -4)], [(11.4, 2.6), (14.2, 3.0), (16.4, 3.6)])]
    d.ink(curve([P(p) for p in fl]), 1.2, '#2E1A12', .9, tin=1, tout=4)
    d.ink(curve([P((x, y + c*2.6)) for x, y in [(-9.5, -4.4), (-4, -8.6), (2, -9.6), (8, -7.6), (11.5, -4.8)]]), 1.0, '#8A4F33', .6 - .2*c, tin=5, tout=6, seed=int(cx)+2)

def sheet_face(faces, out, sc):
    global d
    W, H = 150, 175; doc = Doc((0, 0, W*len(faces), H)); doc.defs = list(BASE); d = doc
    for i, (o, r, k, c, gx, gy) in enumerate(faces):
        d.push(f'transform="translate({i*W-601} -335)"'); neck(); face_base()
        for e in EYES:
            eye_ball(e); cx, cy = e[0], e[1]; cc = d.clip(D(curve([(cx+e[3]*p[0], cy+p[1]) for p in UP]) + curve([(cx+e[3]*p[0], cy+p[1]) for p in LO])[1:-1]))
            d.push(f'clip-path="url(#{cc})"'); d.push(f'transform="translate({gx} {gy})"'); eye_iris(e); eye_glint(e); d.pop(); d.pop(); eye_lid(e, c)
        brows(); nose(); freckles(); mouth_at(o, r, k); hair_front(); d.pop()
    open(out, 'w').write(d.svg(round(W*len(faces)*sc), round(H*sc), '#F3D1BF'))

def sheet_arm(items, out, sc=2):
    """Bogen mit Haltungen zum Ansehen"""
    global d
    W, H = 330, 330; base = list(BASE); doc = Doc((0, 0, W*len(items), H)); doc.defs = base[:]; d = doc
    for i, (s, t) in enumerate(items):
        d.push(f'transform="translate({i*W-470} -430)"')
        neck(); necklace(); d.push('transform="translate(0 8)"'); head(); d.pop(); torso(); armhole(1); full_arm(s, t); d.pop()
    open(out, 'w').write(d.svg(round(W*len(items)*sc), round(H*sc), '#F3D1BF'))

if __name__ == '__main__' and 'arm' in sys.argv:
    k = [tuple(float(x) for x in a.split('/')) for a in sys.argv[2].split(',')]; sheet_arm(k, sys.argv[3], float(sys.argv[4]))
if __name__ == '__main__' and 'face' in sys.argv:
    k = [tuple(float(x) for x in a.split('/')) for a in sys.argv[2].split(',')]; sheet_face(k, sys.argv[3], float(sys.argv[4]))
