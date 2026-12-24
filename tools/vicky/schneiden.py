# Vicky beim Schneiden (Ladebildschirm): dieselbe Figur wie am Tresen, andere Arme, engerer Ausschnitt fürs Handy.
import sys
_src = open('scene.py').read().split("if __name__ == '__main__':")[0]
exec(compile(_src, 'scene.py', 'exec'))
BASE = list(d.defs)
_n = __name__; __name__ = 'teile'; exec(compile(open('anim.py').read(), 'anim.py', 'exec')); __name__ = _n

exec(compile(open('biegen.py').read(), 'biegen.py', 'exec'))

VB2 = (207, 165, 872, 707)          # Ausschnitt; Verhältnis 1,23 füllt auf dem Handy die Breite
CXA = 643                           # Mitte des Bogens
CARROT = '#E8843A'; CARROT_SH = '#B24E1E'; CARROT_LT = '#F8B570'

# ------------------------------------------------------------------ Hintergrund
def arch2():
    d.push(f'transform="translate({CXA-593.5} 0)"'); arch(); d.pop()
def stars2(): star(256, 372, 12.5); star(1030, 300, 11); star(1052, 452, 7)

def table2():
    x0, x1, xa, xb = 268, 1018, 216, 1070
    top = f'M{x0} 796L{x1} 796L{xb} 861L{xa} 861Z'
    c = region(top, '#D3AC78', [(top, '#B98C58', .55, 'wood', 'multiply'), (top, '#EBCB9C', .5, 'mott2'), (rect(xa, 792, xb-xa, 14), '#A87B4B', .35, 'b3', 'multiply'), (top, '#7A5230', .10, 'grain', 'multiply')])
    d.push(f'clip-path="url(#{c})"')
    for cx, cy, rx, ry, o in ((330, 838, 104, 13, .5), (642, 847, 211, 8, .42), (930, 829, 100, 9, .42)):
        d.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#8A5F38" opacity="{o}" filter="url(#b2)" style="mix-blend-mode:multiply"/>')
    for pts, w in (([(xa+30, 812), (450, 813), (700, 811), (xb-30, 812)], 1.0), ([(xa+10, 833), (460, 835), (800, 833), (xb-14, 834)], 1.1)): d.ink(curve(pts), w, '#8C6238', .55, var=.5, seed=int(w*70))
    rng = random.Random(8)
    for i in range(20):
        x = rng.uniform(xa+30, xb-90); y = rng.uniform(801, 857); l = rng.uniform(26, 80)
        d.ink(curve([(x, y), (x+l*.35, y+rng.uniform(-1.2, 1.2)), (x+l, y+rng.uniform(-.6, .6))]), rng.uniform(.7, 1.2), '#A1743F', .5, tin=l*.4, tout=l*.4, seed=i)
    d.pop()
    d.ink(curve([(x0, 796), (600, 796), (x1, 796)], step=4), 1.8, seed=2)
    d.ink(curve([(x0, 796), (xa, 861)]), 2.0, seed=3); d.ink(curve([(x1, 796), (xb, 861)]), 2.0, seed=4)
    d.ink(curve([(xa-10, 861), (600, 861.3), (xb+6, 861)], step=4), 2.4, var=.1, seed=6)

def placed(fn, x0, y0, x1, y1, k):
    """fn so verschieben und skalieren, dass (x0, y0) auf (x1, y1) landet; Linien behalten ihre Stärke"""
    d.push(f'transform="translate({x1} {y1}) scale({k}) translate({-x0} {-y0})"'); ink0 = d.ink
    d.ink = lambda s, w=2.2, c=None, op=1, **q: ink0(s, w/k**.7, c, op, **q)
    fn(); d.ink = ink0; d.pop()

# ------------------------------------------------------------------ Kopf: Blick auf die Hände
DN_UP = [(-12.5, 3.81), (-8.5, 4.13), (-3.5, 4.11), (1.5, 3.62), (6.5, 3.34), (10.8, 2.26), (13.9, 1.51)]
DN_LO = [(13.7, 1.95), (10, 6.18), (4, 9.39), (-3, 9.57), (-8.5, 7.58), (-12.5, 4.24)]
def eye_shape(g, c):
    """Lidränder: g = wie weit der Blick gesenkt ist (0 = Auge wie am Tresen), c = Lidschlag. Das Oberlid sinkt mit dem Augapfel und wölbt sich nach unten."""
    N = 40; mix = lambda A, B, t: [(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for a, b in zip(A, B)]
    up0 = resample(curve(UP), N); lo0 = resample(curve(LO[::-1]), N); dn = resample(curve(DN_UP), N); dl = resample(curve(DN_LO[::-1]), N)
    lo = mix(lo0, dl, g); return up0, mix(mix(up0, dn, g), [(x, y-.6) for x, y in lo], c), [(x, y - 1.0*c*(1-((x-.5)/13.1)**2)) for x, y in lo]
def eye_ball_down(e, g):
    cx, cy, k, m, _ = e; P = lambda p: (cx+m*p[0]*k, cy+p[1]*k); up0, lid, lo = eye_shape(g, 0); d.fill(D([P(p) for p in up0] + [P(p) for p in lo[::-1]][1:-1]), '#FBF5EB')
def eye_lid_down(e, g, c):
    cx, cy, k, m, _ = e; P = lambda p: (cx+m*p[0]*k, cy+p[1]*k); N = 40; up0, lid, lo = eye_shape(g, c)
    if c < .98:
        q = d.clip(D([P(p) for p in lid] + [P(p) for p in lo[::-1]])); d.push(f'clip-path="url(#{q})"')
        d.add(f'<path d="{D([P(p) for p in lid], False)}" stroke="#3A2016" stroke-width="{f(3.4*k)}" fill="none" opacity="{f(.12+.18*g)}"/>'); d.pop()
    cr = [(x, y + 1.6*g + c*1.4*(1-g)) for x, y in [(-9.5, -4.4), (-4, -8.6), (2, -9.6), (8, -7.6), (11.5, -4.8)]]
    top = resample(curve([(-12.4, 3.4)] + cr + [(13.8, 1.2)]), N); s = [P(p) for p in top] + [P(p) for p in lid[::-1]]     # sichtbares Lid zwischen Falte und Wimpernrand
    region(s, '#D09B72', [([P(p) for p in top] + [P((x, y+3.4)) for x, y in top[::-1]], '#A8623C', .3*g, 'b1', 'multiply'), ([P((x*.62+.3, lerp(a[1], y, .52)-1.6)) for a, (x, y) in zip(top, lid)] + [P((x*.62+.3, lerp(a[1], y, .52)+1.4)) for a, (x, y) in zip(top, lid)][::-1], '#E2B68E', .34*g, 'b1')])
    d.ink([P(p) for p in lo[::-1]], 1.0, '#7A4229', .7*(1-.6*c), tin=6, tout=8, seed=int(cx))
    d.ink([P(p) for p in lid], 2.2*k, '#2E1A12', tin=7, tout=4, seed=int(cx)+1, var=.08)
    for (x, y), (a, b) in (((13.4, 1.9), (2.8, 1.1)), ((10.9, 3.0), (2.3, 2.1))): y += c*2.2; d.ink(curve([P((x, y)), P((x+a*.55, y+b*.35)), P((x+a, y+b))]), 1.1, '#2E1A12', .9*g, tin=1, tout=3)
    d.ink(curve([P(p) for p in cr]), 1.0, '#8A4F33', .62, tin=5, tout=6, seed=int(cx)+2)
def eye_down(e, g=1, c=0, gx=0, gy=5.1, glint=0):
    cx, cy, k, m, lx = e; eye_ball_down(e, g); up0, lid, lo = eye_shape(g, 0); P = lambda p: (cx+m*p[0]*k, cy+p[1]*k)
    q = d.clip(D([P(p) for p in up0] + [P(p) for p in lo[::-1]][1:-1])); d.push(f'clip-path="url(#{q})"'); eye_iris((cx+gx, cy+gy*g, k, m, lx))
    if glint: d.fill(D(circle(cx+gx+2.6, cy+gy*g+.9, 1.15)), '#FFFFFF', glint)
    d.pop(); eye_lid_down(e, g, c)

POSE = dict(yaw=-.04, pitch=.23, roll=-.045)
def head_cut(yaw=0, pitch=0, roll=0, g=1, c=0, gx=0, gy=5.1, k=.15, bw=0, glint=0):
    """Kopf wie im Programm gedreht; darin dieselben Teile wie am Tresen"""
    M = lambda **q: head_map(yaw, pitch, roll, **q); bun = lambda x, y, s: -30*step_(y, 300, 262)+6
    for m in (0, 1): warped(lambda: ear(m), M(z=lambda *a: -5))
    for i, (x, y) in enumerate(((617, 434), (734, 445))): a, b = M(z=lambda *q: -2)(x, y); hoop(a, b, i+1)
    warped(head_back, M(z=bun)); sph = M(); warped(face_base, sph); warped(freckles, sph)
    for e in EYES: warped(lambda: eye_down(e, g, c, gx, gy, glint), sph)
    d.push(f'transform="translate(0 {bw})"'); warped(brows, sph); d.pop()
    warped(nose, M(extra=lambda x, y: 7*step_(y, 385, 415))); warped(lambda: mouth_at(0, 0, k), M(extra=lambda x, y: 2)); warped(hair_cap, sph)
    lk = M(z=lambda x, y, s: lerp(s, 15, step_(y, 372, 420))); warped(lock_left, lk); warped(lock_right, lk)
def neck_cut(yaw=0, pitch=0, roll=0):
    H = head_map(yaw, pitch, roll, z=lambda *a: 10)
    def g(x, y):
        X, Y = T_(x, y); hx, hy = T_(*H(x, Ti_(X, min(Y, 474))[1]-8)); w = .75*step_(Y, 520, 452); return Ti_(lerp(X, hx, w), lerp(Y, Y + hy - min(Y, 474), w))
    warped(neck, g)

# ------------------------------------------------------------------ Geometrie von Messer und Griffhand
AL = math.radians(18)                      # Neigung des Messers im Bild
HG = (582, 775)                            # Griffmitte
def hn(h, n, *k): return (HG[0] + h*math.cos(AL) - n*math.sin(AL), HG[1] + h*math.sin(AL) + n*math.cos(AL), *k)
BE = AL + math.radians(70)                 # Richtung der Finger
BC = hn(-3, -14)
def uv(u, v, *k): return (BC[0] + u*math.cos(BE) + v*math.sin(BE), BC[1] + u*math.sin(BE) - v*math.cos(BE), *k)

KB = 17                                    # Klingenansatz, gemessen vom Griffmittelpunkt
def knife_blade():
    # Klinge: Rücken oben, Schneide unten, Spitze läuft auf dem Brett aus
    q = lambda h, n, *k: hn(h-22+KB, n, *k)
    s = curve([q(22, -7.5, 1), q(50, -7), q(80, -4.2), q(100, .8), q(115, 7.8, 1), q(103, 14.8), q(86, 20.4), q(62, 24), q(26, 25.6, 1), q(24.5, 8)], True)
    region(s, '#CDD3D4', [(curve([q(20, 14), q(62, 14.5), q(93, 11), q(116, 7), q(108, 27), q(20, 31)], True), '#E9EDEC', .95, None),
                          (curve([q(20, -10), q(60, -9), q(101, -1), q(101, 3), q(60, -3.4), q(20, -4)], True), '#98A3A6', .8, 'b1'),
                          ([q(42, -10), q(54, -10), q(40, 30), q(28, 30)], '#FFFFFF', .6, 'b1'), ([q(59, -10), q(63, -10), q(49, 30), q(45, 30)], '#FFFFFF', .5, 'b1'),
                          (s, '#8D999C', .22, 'mott2', 'multiply'), (curve([q(20, -8), q(33, -8), q(31, 27), q(20, 27)], True), '#6E7A7D', .5, 'b2', 'multiply')])
    d.ink(curve([q(27, 14.4), q(64, 14.6), q(93, 11.2), q(112, 7.4)]), .9, '#7C888B', .8, tin=6, tout=10, seed=3)
    d.ink(s, 2.2, closed=True, seed=301, press=.15)
def knife_handle():
    e = KB + 2
    s = curve([hn(-35, -4.5), hn(-31, -7.4), hn(-10, -7), hn(6, -7.2), hn(e, -8, 1), hn(e, 7.4, 1), hn(6, 6.4), hn(-10, 6.6), hn(-28, 8), hn(-34.5, 7), hn(-37, 1.5)], True)
    region(s, '#4A3428', [(curve([hn(-38, 2), hn(-10, 1.5), hn(26, 1), hn(26, 12), hn(-38, 12)], True), '#21140E', .6, 'b1', 'multiply'), (curve([hn(-33, -4.6), hn(-10, -4.4), hn(22, -4.6), hn(22, -2.6), hn(-10, -2.4), hn(-33, -2.6)], True), '#9A7A64', .7, 'b1')])
    d.ink(s, 2.2, closed=True, seed=302)
    b = [hn(e-5, -8.6), hn(e, -8.6), hn(e, 9), hn(e-5, 8)]; region(b, '#AEB7B9', [([hn(e-5, 1), hn(e+1, 1), hn(e+1, 12), hn(e-5, 12)], '#6E7A7D', .6, None, 'multiply')]); d.ink(b, 1.8, closed=True, seed=303)
    p = hn(-28.5, 0); d.fill(D(circle(p[0], p[1], 1.7)), '#C9B08C')

def hand_knife(stump=0):
    """Ihre rechte Hand von außen: Handrücken, vier Finger um den Griff, Daumen liegt verdeckt auf der anderen Seite"""
    P = [(-39, -27, 1), (-31, -20), (-24.4, -10.6), (-18, .4), (-12, 10.4), (-6.4, 17.6), (0, 21.8), (8, 23.2), (13, 12), (11, -6), (8, -22.4), (-1, -24), (-8.6, -30), (-17, -39.4), (-28, -50, 1)]
    if stump: P = [(-39-.9*stump, -27-.43*stump, 1)] + [(-39, -27)] + P[1:-1] + [(-28, -50), (-28-.9*stump, -50-.43*stump, 1)]
    b = curve([uv(*p) for p in P], True)
    region(b, SKIN, [(curve([uv(-30, -54), uv(-18, -41), (uv(-8, -31)), uv(0, -25), uv(10, -22), uv(12, -14), uv(2, -17), uv(-10, -23), uv(-22, -34)], True), SKIN_SH, .45, 'b3', 'multiply'),
                     (D(circle(*uv(-15, -8), 15, 5, BE-1.1)), SKIN_LT, .6, 'b3'), (curve([uv(-4, 24), uv(6, 26), uv(14, 24), uv(14, 15), uv(4, 17)], True), SKIN_SH, .4, 'b2', 'multiply')])
    near = lambda p: b.index(min(b, key=lambda q: abs(q[0]-p[0])+abs(q[1]-p[1])))
    d.ink(b[:near(uv(3.5, 22.6))], 2.2, seed=162, tout=5); d.ink(b[near(uv(6, -22.9)):], 2.2, seed=163, tin=4)
    F = [([(0, -17.4), (6, -17.8), (12.4, -17.2), (17.6, -15.6)], [10, 10, 9.6, 8.8], 0), ([(0, -6.6), (8, -7), (17, -6.2), (23, -4.4)], [11.2, 11.2, 10.8, 10], 5),
         ([(0, 4.8), (9, 4.8), (19.6, 6), (26, 8)], [11.6, 11.6, 11.2, 10.4], 5.5), ([(1, 16.6), (9, 17.2), (18.4, 18.4), (25.6, 20.4)], [12, 11.8, 11.2, 10.2], 6)]
    fd = (math.cos(BE), math.sin(BE))
    for i, (p, w, late) in enumerate(F):
        p = [uv(*q) for q in p]; a, l, r = ribbon(p, w); c = curve(p); e, e2 = c[-1], c[-5]; an = math.atan2(e[1]-e2[1], e[0]-e2[0]); w1 = w[-1]; o0 = p[0]
        t = lambda q: (q[0]-o0[0])*fd[0] + (q[1]-o0[1])*fd[1]
        tp = [(e[0]+math.cos(an+q)*w1*k, e[1]+math.sin(an+q)*w1*k) for q, k in ((-1.1, .52), (-.6, .54), (0, .52), (.6, .53), (1.1, .52))]
        o = curve(r[::8] + [r[-1]] + tp + l[::-1][::8] + [l[0]], False); full = o + [o[0]]
        G_ = lambda col, a0, a1: d.lin(o0[0]+fd[0]*a0, o0[1]+fd[1]*a0, o0[0]+fd[0]*a1, o0[1]+fd[1]*a1, [(0, col, 0), (1, col, 1)])
        region(full, G_(SKIN, 0, 7), [(r + [(x-3.2, y-.6) for x, y in r[::-1]], G_(SKIN_SH, 3, 15), .62, 'b1', 'multiply'), (D(circle(e[0]+fd[0]*4, e[1]+fd[1]*4, 7.4, 5.4)), '#9A5636', .5, 'b2', 'multiply'), (D(circle(e[0]-fd[0]*8-1.6, e[1]-fd[1]*8, 1.7, 6.5, an-math.pi/2)), SKIN_LT, .75, 'b1')])
        s0 = 0 if i == 3 else next(k for k, q in enumerate(o) if t(q) > late); s1 = len(o) if i == 0 else max(k for k, q in enumerate(o) if t(q) > late + 1)
        d.ink(o[s0:s1], 1.65, seed=170+i, tin=3 if i == 3 else 9, tout=4 if i == 0 else 11)
        q = c[int(len(c)*.84)]; nx, ny = -math.sin(an), math.cos(an)
        for k in (0, 2.1): x, y = q[0]+fd[0]*k, q[1]+fd[1]*k; d.ink(curve([(x-nx*1.9, y-ny*1.9), (x+fd[0]*.6, y+fd[1]*.6), (x+nx*1.7, y+ny*1.7)]), .7, '#8A4F33', .4, tin=1.5, tout=1.5)
    for v in (-17, -6.8, 4.6, 16): x, y = uv(-1.5, v); d.fill(D(circle(x, y, 3.2, 2.8)), '#B8714C', .22, 'filter="url(#b1)"')

# ------------------------------------------------------------------ Ärmel
CUFF_K = ((553.5, 716.5), (529, 730))      # Ärmelende am Messer: oben, unten
CUFF_H = ((790.5, 725.5), (811, 745))      # Ärmelende an der haltenden Hand
def at(s, x, y): return s.index(min(s, key=lambda p: abs(p[0]-x)+abs(p[1]-y)))
def under(p, E, W, k=5):
    """Der Ärmel reicht ein Stück unter die Manschette, damit beim Drehen des Handgelenks keine Lücke aufgeht"""
    l = math.dist(E, W); return (p[0]+(W[0]-E[0])/l*k, p[1]+(W[1]-E[1])/l*k)
def arm_knife():
    A, B = CUFF_K; An, Bn = (under(p, (519, 688), (541.25, 723.25)) for p in (A, B))
    s = curve([(613, 543.5, 1), (602, 547.5), (589, 553.5), (576.5, 564), (563.5, 583), (547, 609), (530.5, 635), (515, 656.5), (504, 671), (499.5, 683), (501.5, 694), (508.5, 705), (518.5, 718), B, (*Bn, 1),
               (*An, 1), A, (549, 706), (543.5, 696.5), (539, 688, 1), (550, 671), (568, 645), (586.5, 616), (601, 592), (610, 568)], True)
    cloth(s, [(curve([(612, 560), (603, 596), (585, 624), (564, 654), (544, 684), (534, 684), (551, 654), (571, 622), (589, 584)], True), BSH, .7, 'b3', 'multiply'),
              (curve([(493, 686), (505, 692), (516, 705), (530, 722), (538, 734), (522, 744), (490, 708)], True), BSH, .85, 'b2', 'multiply'),
              (curve([(539, 688), (531, 694), (521, 697), (533, 698), (545, 701)], True), '#A89E8C', .55, 'b1', 'multiply')])
    d.ink(s[:at(s, *Bn)+1], 2.5, seed=141); d.ink(s[at(s, *An):-16], 2.2, seed=142, tout=10)
    fold([(539, 688), (531, 692.5), (520, 695.5)], 1.9, INK, 1, 1, 10, 3); fold([(533, 674), (523, 679), (512, 681)]); fold([(542, 697), (534, 703), (523, 705)]); fold([(510, 666), (517, 666), (527, 661)], 1.2)
    fold([(586, 563), (578, 576), (570, 588)], 1.2); fold([(603, 584), (593, 598), (582, 612)], 1.3)
S_H, E_H, W_H = (756, 562), (823, 690), (800.75, 735.25)     # Schulter, Ellbogen und Handgelenk des Arms, der die Möhre hält
# Holt sie eine neue Möhre, bewegt sich der Arm weiter, als sich ein Bild biegen lässt. Eigene Bilder (Ellbogen, Handgelenk): auf dem Brett, angehoben, hinter den Tisch greifend, unter dem Tisch
ARMS = [(E_H, W_H), ((824, 667), (776, 701)), ((817, 686), (763, 755)), ((811, 700), (758, 815))]
def cross(a, b, c, e):
    """Schnittpunkt der Geraden ab und ce"""
    (x1, y1), (x2, y2), (x3, y3), (x4, y4) = a, b, c, e; q = (x1-x2)*(y3-y4)-(y1-y2)*(x3-x4); m, n = x1*y2-y1*x2, x3*y4-y3*x4
    return ((m*(x3-x4)-(x1-x2)*n)/q, (m*(y3-y4)-(y1-y2)*n)/q)
def bent(S, E, W, E2, W2):
    """Nimmt Punkte des Ärmels mit, wenn Ellbogen und Handgelenk wandern, wie sleeve() in src/cuttingRig.ts → (Oberarm, Unterarm, beides überblendet)"""
    B = Bone(S, E, S, E2); L, M = math.dist(E, W), math.dist(E2, W2); u = ((W[0]-E[0])/L, (W[1]-E[1])/L); n = ((W2[0]-E2[0])/M, (W2[1]-E2[1])/M)
    def U(p): p = p[:2]; return lerp2(p, B(p), smooth(B.ab(p)[0], 0, .45))
    def F(p): x, y = p[0]-E[0], p[1]-E[1]; a = x*u[0]+y*u[1]; q = y*u[0]-x*u[1]; a += (M-L)*smooth(a/L, .05, 1); return (E2[0]+n[0]*a-n[1]*q, E2[1]+n[1]*a+n[0]*q)
    b = (B.u[0]+u[0], B.u[1]+u[1]); l = math.hypot(*b)
    return U, F, lambda p: (*lerp2(U(p), F(p), smooth(((p[0]-E[0])*b[0]+(p[1]-E[1])*b[1])/l, -16, 16)), *p[2:])
def arm_hold(E2=E_H, W2=W_H):
    U, F, G = bent(S_H, E_H, W_H, E2, W2); A, B = CUFF_H; An, Bn = under(A, E_H, W_H), under(B, E_H, W_H); m = lambda *P: [G(p) for p in P]
    # Ellenbeuge: dort treffen sich die Innenkanten von Ober- und Unterarm, die Falte dreht sich um die Hälfte mit
    n0 = (803, 697); K = ((777, 651.5), (793, 680), (800.5, 706.5), A); a, b = cross(*K), cross(U(K[0]), U(K[1]), F(K[2]), F(K[3])); g = G(n0)
    nook = (b[0]+n0[0]-a[0], b[1]+n0[1]-a[1]); nook = lerp2(g, nook, min(1, 13/max(.01, math.dist(nook, g))))
    ang = lambda P, Q: math.atan2(Q[1]-P[1], Q[0]-P[0]); w = (ang(E2, W2)-ang(E_H, W_H)+ang(S_H, E2)-ang(S_H, E_H))/2; c, s_ = math.cos(w), math.sin(w)
    def crease(*P): return [(nook[0]+(x-n0[0])*c-(y-n0[1])*s_, nook[1]+(x-n0[0])*s_+(y-n0[1])*c) for x, y in P]
    near = lambda *P: [p for p in P if math.dist(p, nook) > 6]
    s = curve(m((735, 543.5, 1), (746, 547.5), (759, 553.5), (770.5, 564), (782, 583), (797.5, 609), (813, 635), (828, 657.5), (839, 673), (844, 687), (841, 701), (833, 715)) + [F((822, 730.5)), F(B), (*F(Bn), 1), (*F(An), 1), F(A), F((796.5, 715))]
              + near(F((800.5, 706.5))) + [(*nook, 1)] + near(U((793, 680))) + [U(p) for p in ((777, 651.5), (761, 621), (747, 594), (738, 568))], True)
    cloth(s, [(curve(m((737, 560), (746, 592), (762, 622), (782, 660), (800, 694), (808, 688), (792, 654), (776, 622), (760, 584)), True), BSH, .6, 'b3', 'multiply'),
              (curve(m((806, 664), (824, 686), (831, 698), (825, 714), (808, 736), (816, 750), (850, 716), (854, 684), (836, 656)), True), BSH, .8, 'b3', 'multiply'),
              (curve(crease((803, 697), (810, 702), (820, 706), (809, 707), (798, 710)), True), '#A89E8C', .55, 'b1', 'multiply')])
    d.ink(s[:at(s, *F(Bn))+1], 2.6, seed=181); d.ink(s[at(s, *F(An)):-16], 2.2, seed=182, tout=10)
    fold(crease((803, 697), (810, 701.5), (821, 704)), 1.9, INK, 1, 1, 10, 3); fold(m((810, 684), (820, 688), (831, 689))); fold(m((799, 707), (807, 713), (818, 715))); fold(m((833, 671), (826, 672), (816, 668)), 1.2)
    fold(m((763, 562), (770, 575), (778, 588)), 1.2); fold(m((746, 584), (755, 598), (765, 612)), 1.3)

# ------------------------------------------------------------------ Möhre
SHADE = '#693A16'                          # Schatten auf dem Holz, schon fertig gemischt (die Teile liegen später einzeln übereinander)
CUT = 641                                  # hier trennt das Messer, in Möhren-Koordinaten des Standbilds
def carrot_mid(x): return 802.5 - .082*(x-CUT), 14 + .059*(x-CUT)      # Mitte und Halbmesser an der Stelle x
def carrot(x0=CUT):
    """x0: linkes Ende. Kürzer als im Standbild gibt es sie nicht, länger für die nächste Möhre schon."""
    (y, r), n = carrot_mid(x0), x0 < CUT
    left = [(x0, y-r, 1)] + ([(CUT-14, 790.3), (CUT, 788.5)] if n else []); back = ([(CUT, 816.5), (CUT-14, 816.9)] if n else []) + [(x0, y+r, 1)]
    s = curve(left + [(680, 783), (712, 778.6), (744, 774.4), (766, 772.6), (776, 775.6), (781, 783), (782, 792), (779.5, 801), (772, 808), (752, 811), (720, 813.6), (690, 815.4)] + back, True)
    region(s, CARROT, [(curve([(x0-6, 809), (690, 806), (740, 801), (790, 792), (792, 816), (x0-6, 824)], True), CARROT_SH, .55, 'b3', 'multiply'), (curve([(x0-6, 797.4), (656, 791), (700, 785), (750, 778.4), (768, 777.6), (768, 780.6), (750, 782), (700, 789), (656, 795), (x0-6, 801.4)], True), CARROT_LT, .85, 'b1'),
                       (s, CARROT_SH, .25, 'mott2', 'multiply'), (s, '#A8481B', .12, 'grain', 'multiply')])
    for x, y0, y1, k in ((612, 800, 806, 1), (627, 794, 801, 1), (639, 806, 812, 1), (652, 797, 804, 1), (668, 792, 799, 1), (684, 804, 811, 1), (699, 787, 795, 1), (764, 779, 787, 1), (770, 792, 800, 1), (760, 800, 806, 1), (706, 803, 810, 1), (729, 790, 797, 1), (741, 800, 806, 1)):
        if x > x0 + 4: d.ink(curve([(x, y0), (x+1.6, (y0+y1)/2), (x+1.2, y1)]), 1.1, '#A8481B', .7, tin=2, tout=3, seed=x)
    k = len(curve(back[::-1])) if len(back) > 1 else 0; d.ink(s[:len(s)-1] + [(x0, y+r)], 2.3, seed=311, press=.15)
def carrot_shade(x0=CUT): d.add(f'<path d="{D(curve([(x0-6, 816), (700, 812), (780, 803), (800, 808), (770, 818), (700, 823), (x0-6, 823)], True))}" fill="{SHADE}" opacity=".5" filter="url(#b2)"/>')
def greens(v=0):
    """Kurz geschnittenes Möhrengrün: Stiele als Fächer, außen fein gefiedert (v = 1: das der nächsten Möhre)"""
    rng = random.Random(5 + v); lines = []
    for x, y, bend in ((((803, 767, -3), (822, 804, 3), (819, 775, -3), (809, 799, 3), (827, 790, 0))), ((800, 803, 3), (806, 765, -4), (824, 778, -3), (817, 800, 3), (830, 789, 1)))[v]:
        p = curve([(777, 788 + (y-786)*.14), ((777+x)/2, (788+y)/2 + bend), (x, y)]); lines.append((p, 2.7, '#8FA66F')); n = len(p); i0 = int(n*.4)
        for j in range(i0, n-2, 4):
            t = (j-i0)/(n-i0); an = math.atan2(p[j+1][1]-p[j][1], p[j+1][0]-p[j][0]); L = 9.5*(1-.55*t)
            for sgn in (-1, 1):
                b = an + sgn*(.95-.25*t); c, s = math.cos(b), math.sin(b); x0, y0 = p[j]; q = curve([(x0, y0), (x0+c*L*.55-s*sgn*.9, y0+s*L*.55+c*sgn*.9), (x0+c*L, y0+s*L)]); lines.append((q, 1.9, rng.choice(['#7E9B6C', '#8FA66F', '#6F8E5E'])))
    for q, w, c in lines: d.ink(q, w+2.5, INK, tout=2.5)
    for q, w, c in lines: d.ink(q, w, c, tout=3)

def disc(x, y, r, tilt, k, th, seed=1):
    """Möhrenscheibe um ihre Mitte. tilt: Richtung der Achse im Bild (0 = steht aufrecht, -90 = liegt), k: wie weit die Schnittfläche offen ist;
    k > 0 zeigt die Seite links der Achse, k < 0 die rechts davon (also von oben, wenn sie liegt)"""
    t = math.radians(tilt); ax = (math.cos(t), math.sin(t)); sg = 1 if k > 0 else -1; k = abs(k)
    fx, fy = x - sg*ax[0]*th/2, y - sg*ax[1]*th/2; f0 = circle(fx, fy, r*k, r, t, 44); b0 = [(p[0]+sg*ax[0]*th, p[1]+sg*ax[1]*th) for p in f0]
    hull = b0[33:] + b0[:12] + f0[11:34] if sg > 0 else f0[33:] + f0[:12] + b0[11:34]
    region(hull, '#D96F2C', [(hull, CARROT_SH, .45, None, 'multiply')]); d.ink(hull, 1.9, closed=True, seed=seed)
    region(f0, '#F19A4E', [(D(circle(fx, fy, r*k*.62, r*.62, t)), '#F8BE7C', .95, 'b1')] + ([(D(circle(fx+r*k*.5, fy+r*.6, r*k*.8, r*.6, t)), CARROT_SH, .3, 'b2', 'multiply')] if sg > 0 else []))
    if k > .42:
        for q in range(9):
            a = q*2*math.pi/9 + seed; c, s_ = math.cos(a), math.sin(a); P = lambda m: (fx + r*k*m*c*ax[0] - r*m*s_*ax[1], fy + r*k*m*c*ax[1] + r*m*s_*ax[0]); d.ink([P(.66), P(.76), P(.86)], .8, '#C4601F', .7, tin=1, tout=1.5)
    if k > .1: d.ink(circle(fx, fy, r*k*.45, r*.45, t), .8, '#D97B33', .8, closed=True)
    d.ink(f0, 1.8 if k > .1 else 1.2, closed=True, seed=seed+20)
def cut_face(x, y, r, tilt=-4.7, k=.5, seed=4):
    """Schnittfläche am Ende der Möhre"""
    t = math.radians(tilt); f0 = circle(x, y, r*k, r, t, 44); ax = (math.cos(t), math.sin(t))
    region(f0, '#F19A4E', [(D(circle(x, y, r*k*.62, r*.62, t)), '#F8BE7C', .95, 'b1'), (D(circle(x+r*k*.5, y+r*.6, r*k*.8, r*.6, t)), CARROT_SH, .3, 'b2', 'multiply')])
    for q in range(9):
        a = q*2*math.pi/9 + seed; c, s_ = math.cos(a), math.sin(a); P = lambda m: (x + r*k*m*c*ax[0] - r*m*s_*ax[1], y + r*k*m*c*ax[1] + r*m*s_*ax[0]); d.ink([P(.66), P(.76), P(.86)], .8, '#C4601F', .7, tin=1, tout=1.5)
    d.ink(circle(x, y, r*k*.45, r*.45, t), .8, '#D97B33', .8, closed=True); d.ink(f0, 1.9, closed=True, seed=seed+20)
# Reihe im Standbild: Mitte x, y, Halbmesser, Achse, Öffnung, Dicke, Strich
ROW = [(540, 817, 10, -90, -.37, 5, 7), (562, 819.7, 12, -90, -.358, 5.4, 6), (582.9, 809.5, 12.4, -46, .56, 5.6, 2), (601.6, 808.4, 13.2, -28, .54, 5.8, 3), (620.8, 807.8, 13.9, -11, .52, 5.8, 4)]
# Fallende Scheibe, Bild für Bild: aufrecht am Messer → lehnt → kippt über die Kante → liegt (dazu drei Lagen für den Haufen)
FALL = [(-5, .50, 14), (-11, .52, 4), (-20, .53, 9), (-28, .54, 3), (-37, .55, 11), (-46, .56, 2), (-56, .40, 12), (-66, .20, 13), (-75, -.07, 5), (-83, -.22, 8), (-90, -.36, 6), (-98, -.37, 15), (-82, -.35, 16), (-93, -.38, 17)]
def row_shade(): d.add(f'<ellipse cx="595" cy="824" rx="58" ry="4.6" fill="{SHADE}" opacity=".5" filter="url(#b2)"/>')
def slices():
    row_shade()
    for s in ROW: disc(*s)
def hand_hold(stump=0):
    """Ihre linke Hand von vorn: Handrücken oben, vier gebeugte Finger halten die Möhre, die Kuppen stehen zurück; Daumen verdeckt dahinter"""
    b = curve([(787, 731, 1), (775, 735), (762, 740), (750, 744.5), (741, 750), (738, 758), (744, 768), (754, 775), (764, 778), (773, 775.5), (781.5, 770), (791, 761.5), (802, 750, 1)][stump > 0:14 if stump else 13][:12 if stump else 13] + ([(802, 750), (802+.69*stump, 750-.72*stump, 1), (787+.69*stump, 731-.72*stump, 1), (787, 731)] if stump else []), True)
    region(b, SKIN, [(curve([(806, 748), (790, 757), (777, 766), (764, 772), (770, 784), (800, 770)], True), SKIN_SH, .5, 'b3', 'multiply'), (D(circle(767, 745.5, 16, 4.2, -.38)), SKIN_LT, .65, 'b3')])
    d.ink(b[:at(b, 744.6, 747.4)], 2.2, seed=192, tout=1); d.ink(b[at(b, 772, 775.8):], 2.2, seed=193, tin=3)
    F = [([(748, 751.5), (734.5, 757.5), (725, 767.5), (720.6, 780.5), (721.2, 791.5)], [12, 12, 11.2, 10, 8.8], 10), ([(753.5, 756.5), (742.5, 763.5), (735, 774.5), (731.8, 787.5), (733.4, 798)], [12, 12, 11.4, 10.3, 9], 12),
         ([(760, 762), (751.6, 769), (746, 779.5), (744, 791.5), (746.2, 800.8)], [11.8, 11.6, 11, 10, 8.8], 11), ([(767.5, 768), (762, 775), (758, 784), (756.8, 792.5), (758.8, 799.5)], [10.6, 10.4, 9.8, 9, 8], 8)]
    for i, (p, w, late) in enumerate(F):
        a, l, r = ribbon(p, w); c = curve(p); e, e2 = c[-1], c[-5]; an = math.atan2(e[1]-e2[1], e[0]-e2[0]); w1 = w[-1]
        tp = [(e[0]+math.cos(an+q)*w1*k, e[1]+math.sin(an+q)*w1*k) for q, k in ((-1.1, .53), (-.55, .6), (0, .62), (.55, .6), (1.1, .53))]
        o = curve(r[::8] + [r[-1]] + tp + l[::-1][::8] + [l[0]], False); full = o + [o[0]]      # l: Oberseite (links), r: Unterseite (rechts)
        far = lambda q: math.hypot(q[0]-p[0][0], q[1]-p[0][1])
        d.add(f'<path d="{D([(x+2.4, y+2.2) for x, y in o[int(len(o)*.3):int(len(o)*.72)]])}" fill="#8E3A12" opacity=".55" filter="url(#b1)" style="mix-blend-mode:multiply"/>')
        x0, y0 = p[0]; g = d.lin(x0-1, y0+1, x0-8, y0+5, [(0, SKIN, 0), (1, SKIN, 1)])
        region(full, SKIN if i == 0 else g, [(r + [(x-3, y-1.2) for x, y in r[::-1]], d.lin(x0-4, y0+3, x0-11, y0+10, [(0, SKIN_SH, 0), (1, SKIN_SH, 1)]), .62, 'b1', 'multiply'), (D(circle(c[len(c)//2][0]-1.6, c[len(c)//2][1]-2.6, 2, 7.5, .55)), SKIN_LT, .75, 'b1')])
        s0 = 0 if i == 3 else next(k for k, q in enumerate(o) if far(q) > late); s1 = len(o) if i == 0 else max(k for k, q in enumerate(o) if far(q) > late)
        d.ink(o[s0:s1], 1.75, seed=195+i, tin=3 if i == 3 else 9, tout=1 if i == 0 else 9)
        q = c[int(len(c)*.46)]; q2 = c[int(len(c)*.46)+4]; t = math.atan2(q2[1]-q[1], q2[0]-q[0]); nx, ny = -math.sin(t), math.cos(t)
        for k in (0, 2.2): x, y = q[0]+math.cos(t)*k, q[1]+math.sin(t)*k; d.ink(curve([(x-nx*2.4, y-ny*2.4), (x-math.cos(t)*.7, y-math.sin(t)*.7), (x+nx*1.6, y+ny*1.6)]), .7, '#8A4F33', .45, tin=1.5, tout=1.5)
        m = circle(e[0]+math.cos(an)*.6-.3, e[1]+math.sin(an)*.6, 3.4, 2.6, an); d.fill(D(m), '#E6B797'); d.ink(m, .8, '#8A4F33', .85, closed=True, seed=i)
    for x, y in ((747, 750), (754, 755.5), (761, 761.5), (768, 767)): d.fill(D(circle(x, y, 3, 2.4, .6)), '#B8714C', .2, 'filter="url(#b1)"')

# ------------------------------------------------------------------ zusammensetzen
def props2():
    placed(bowl, 199, 843, 326, 842, .84); d.push('transform="translate(849.6 0) scale(.976 1) translate(-849.6 0)"'); placed(board, 598.5, 843, 640, 844, 1); d.pop()
    placed(book, 962, 802, 936, 808, .72)
def compose_cut():
    arch2(); stars2()
    d.push(VICKY_TF); neck_cut(**POSE); necklace(); d.push('transform="translate(0 8)"'); head_cut(**POSE); d.pop(); torso(); d.pop()
    table2()
    props2()
    d.push(VICKY_TF); greens(); arm_hold(); arm_knife(); armholes(); carrot_shade(); carrot(); cut_face(CUT, *carrot_mid(CUT)); hand_hold(); cuff(*CUFF_H, -13, 184)
    knife_handle(); knife_blade(); hand_knife(); cuff(*CUFF_K, 13, 164); slices(); d.pop()

if __name__ == '__main__':
    out = sys.argv[1]; sc = float(sys.argv[2]) if len(sys.argv) > 2 else 1
    doc.vb = tuple(float(v) for v in sys.argv[3].split(',')) if len(sys.argv) > 3 else VB2
    compose_cut(); open(out, 'w').write(d.svg(round(doc.vb[2]*sc), round(doc.vb[3]*sc), None if len(sys.argv) > 4 else '#F7F0DC'))
