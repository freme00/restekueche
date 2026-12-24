# Zeichen-Werkzeuge: weiche Kurven, Tuschelinien mit wechselnder Breite, Haarsträhnen, Gouache-Schatten.
import math, random

def _cr(p0, p1, p2, p3, n):
    # zentripetale Catmull-Rom-Kurve p1→p2
    def tj(ti, a, b): return ti + max(1e-6, math.hypot(b[0]-a[0], b[1]-a[1]) ** 0.5)
    t0 = 0; t1 = tj(t0, p0, p1); t2 = tj(t1, p1, p2); t3 = tj(t2, p2, p3)
    out = []
    for i in range(n):
        t = t1 + (t2 - t1) * i / n
        def L(a, b, ta, tb): return tuple((tb - t) / (tb - ta) * a[k] + (t - ta) / (tb - ta) * b[k] for k in (0, 1))
        A1 = L(p0, p1, t0, t1); A2 = L(p1, p2, t1, t2); A3 = L(p2, p3, t2, t3)
        B1 = L(A1, A2, t0, t2); B2 = L(A2, A3, t1, t3)
        out.append(L(B1, B2, t1, t2))
    return out

def _open(pts, step=1.1):
    if len(pts) < 2: return list(pts)
    a, b = pts[0], pts[-1]
    P = [(2*a[0]-pts[1][0], 2*a[1]-pts[1][1])] + list(pts) + [(2*b[0]-pts[-2][0], 2*b[1]-pts[-2][1])]
    out = []
    for i in range(1, len(P) - 2):
        n = max(2, int(math.hypot(P[i+1][0]-P[i][0], P[i+1][1]-P[i][1]) / step))
        out += _cr(P[i-1], P[i], P[i+1], P[i+2], n)
    out.append(tuple(b[:2]))
    return out

def curve(pts, closed=False, step=1.1):
    """Punkte (x, y) glatt verbinden; (x, y, 1) ist eine Ecke."""
    pts = [tuple(p) for p in pts]
    corners = [i for i, p in enumerate(pts) if len(p) > 2 and p[2]]
    xy = [(p[0], p[1]) for p in pts]
    if closed:
        if not corners:
            n = len(xy); out = []
            for i in range(n):
                p0, p1, p2, p3 = xy[i-1], xy[i], xy[(i+1) % n], xy[(i+2) % n]
                k = max(2, int(math.hypot(p2[0]-p1[0], p2[1]-p1[1]) / step))
                out += _cr(p0, p1, p2, p3, k)
            return out
        s = corners[0]
        xy = xy[s:] + xy[:s] + [xy[s]]
        corners = [c - s for c in corners] + [len(xy) - 1]
    else:
        corners = [0] + [c for c in corners if 0 < c < len(xy) - 1] + [len(xy) - 1]
    out = []
    for a, b in zip(corners, corners[1:]):
        seg = _open(xy[a:b+1], step)
        out += seg if not out else seg[1:]
    if closed: out = out[:-1]
    return out

def resample(s, m):
    d = [0]
    for a, b in zip(s, s[1:]): d.append(d[-1] + math.hypot(b[0]-a[0], b[1]-a[1]))
    L = d[-1] or 1; out = []; j = 0
    for i in range(m):
        t = L * i / (m - 1)
        while j < len(d) - 2 and d[j+1] < t: j += 1
        f = (t - d[j]) / max(1e-9, d[j+1] - d[j])
        out.append((s[j][0] + (s[j+1][0]-s[j][0])*f, s[j][1] + (s[j+1][1]-s[j][1])*f))
    return out

def f(v): return ('%.2f' % v).rstrip('0').rstrip('.')
def D(s, closed=True): return 'M' + 'L'.join(f(x) + ' ' + f(y) for x, y in s) + ('Z' if closed else '')

def _noise(rng, L, scale):
    n = int(L / scale) + 3
    v = [rng.uniform(-1, 1) for _ in range(n)]
    def g(t):
        x = t / scale; i = int(x); u = x - i; u = u*u*(3-2*u)
        i = min(i, n - 2)
        return v[i] * (1-u) + v[i+1] * u
    return g

LIGHT = (-0.55, -0.83)  # Licht von links oben
def inkpoly(s, w=2.2, tin=0.0, tout=0.0, var=0.16, press=0.0, closed=False, seed=1, minw=0.12, side=1):
    """Vieleck einer Tuschelinie. tin/tout: Länge der auslaufenden Enden (px). press: dicker auf der Schattenseite."""
    rng = random.Random(seed)
    if closed: s = list(s) + [s[0], s[1]]
    d = [0]
    for a, b in zip(s, s[1:]): d.append(d[-1] + math.hypot(b[0]-a[0], b[1]-a[1]))
    L = d[-1] or 1; nz = _noise(rng, L, 26)
    left, right = [], []
    N = len(s)
    for i in range(N):
        a = s[max(0, i-1)]; b = s[min(N-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; l = math.hypot(dx, dy) or 1
        nx, ny = -dy/l * side, dx/l * side
        k = 1 + var * nz(d[i])
        if press: k *= 1 - press * (nx*LIGHT[0] + ny*LIGHT[1]) * -1
        if tin: k *= max(minw, min(1, (d[i] / tin)) ** 0.7)
        if tout: k *= max(minw, min(1, ((L - d[i]) / tout)) ** 0.7)
        h = w * k / 2
        left.append((s[i][0] + nx*h, s[i][1] + ny*h)); right.append((s[i][0] - nx*h, s[i][1] - ny*h))
    if closed:
        return D(left[:-1]) + D(right[:-1][::-1])
    # runde Enden
    def cap(P, w0, ang):
        return [(P[0] + math.cos(ang + a) * w0, P[1] + math.sin(ang + a) * w0) for a in (-1.05, -0.5, 0, 0.5, 1.05)]
    e, e2 = s[-1], s[-2]; ae = math.atan2(e[1]-e2[1], e[0]-e2[0])
    we = math.hypot(left[-1][0]-right[-1][0], left[-1][1]-right[-1][1]) / 2
    b0, b1 = s[0], s[1]; ab = math.atan2(b0[1]-b1[1], b0[0]-b1[0])
    wb = math.hypot(left[0][0]-right[0][0], left[0][1]-right[0][1]) / 2
    c1 = cap(e, we, ae); c0 = cap(b0, wb, ab)
    if side > 0: c1 = c1[::-1]; c0 = c0[::-1]
    return D(left + c1 + right[::-1] + c0)

def ribbon(center, widths):
    """Band mit wechselnder Breite um eine Mittellinie: (Fläche als Punkteliste, linke Kante, rechte Kante)."""
    s = curve(center); M = len(s)
    ws = resample([(i, w) for i, w in enumerate(widths)], M)
    W = []
    for i in range(M):
        x = (len(widths) - 1) * i / (M - 1); j = min(int(x), len(widths) - 2); u = x - j; u = u*u*(3-2*u)
        W.append(widths[j]*(1-u) + widths[j+1]*u)
    l, r = [], []
    for i in range(M):
        a = s[max(0, i-1)]; b = s[min(M-1, i+1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; q = math.hypot(dx, dy) or 1
        nx, ny = -dy/q, dx/q
        l.append((s[i][0]+nx*W[i]/2, s[i][1]+ny*W[i]/2)); r.append((s[i][0]-nx*W[i]/2, s[i][1]-ny*W[i]/2))
    return l + r[::-1], l, r

class Doc:
    def __init__(self, vb): self.vb = vb; self.defs = []; self.b = []; self.n = 0; self.stack = []
    def id(self, p='i'): self.n += 1; return f'{p}{self.n}'
    def add(self, s): self.b.append(s)
    def push(self, attrs=''): self.b.append(f'<g {attrs}>')
    def pop(self): self.b.append('</g>')
    def clip(self, d):
        i = self.id('c'); self.defs.append(f'<clipPath id="{i}"><path d="{d}"/></clipPath>'); return i
    def fill(self, d, c, op=1, extra=''):
        self.add(f'<path d="{d}" fill="{c}"' + (f' opacity="{op}"' if op != 1 else '') + f' {extra}/>')
    def ink(self, s, w=2.2, c=None, op=1, **k):
        self.add(f'<path d="{inkpoly(s, w, **k)}" fill="{c or INK}"' + (f' opacity="{op}"' if op != 1 else '') + '/>')
    def lin(self, x1, y1, x2, y2, stops):
        i = self.id('g')
        st = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
        self.defs.append(f'<linearGradient id="{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{st}</linearGradient>')
        return f'url(#{i})'
    def rad(self, cx, cy, r, stops, fx=None, fy=None, tf=''):
        i = self.id('g')
        st = ''.join(f'<stop offset="{o}" stop-color="{c}" stop-opacity="{a}"/>' for o, c, a in stops)
        fo = f' fx="{fx}" fy="{fy}"' if fx is not None else ''
        t = f' gradientTransform="{tf}"' if tf else ''
        self.defs.append(f'<radialGradient id="{i}" gradientUnits="userSpaceOnUse" cx="{cx}" cy="{cy}" r="{r}"{fo}{t}>{st}</radialGradient>')
        return f'url(#{i})'
    def strands(self, guides, n, cols, w=(0.5, 1.3), seed=1, span=(0.35, 1.0), op=(0.35, 0.9), wob=0.012, M=26, bias=None):
        """Haarsträhnen zwischen Leitkurven."""
        rng = random.Random(seed); G = [resample(curve(g), M) for g in guides]; K = len(G) - 1
        for _ in range(n):
            t = rng.random() if bias is None else bias(rng)
            x = t * K; j = min(int(x), K-1); u = x - j
            ln = rng.uniform(*span); a = rng.uniform(0, 1 - ln); ia, ib = int(a*(M-1)), min(M-1, int((a+ln)*(M-1)) + 1)
            if ib - ia < 3: continue
            ph = rng.uniform(0, 6.28); am = rng.uniform(0, wob)
            pts = []
            for i in range(ia, ib + 1):
                uu = u + am * math.sin(ph + i * 0.35) * 3
                pts.append((G[j][i][0]*(1-uu) + G[j+1][i][0]*uu, G[j][i][1]*(1-uu) + G[j+1][i][1]*uu))
            s = _open(pts, 1.6)
            Ls = len(s) * 1.6
            self.ink(s, rng.uniform(*w), rng.choice(cols), round(rng.uniform(*op), 2), tin=Ls*0.35, tout=Ls*0.4, seed=rng.randint(0, 9999), var=0.1)
    def svg(self, w, h, bg=None):
        x, y, vw, vh = self.vb
        r = f'<rect x="{x}" y="{y}" width="{vw}" height="{vh}" fill="{bg}"/>' if bg else ''
        return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="{x} {y} {vw} {vh}"><defs>{"".join(self.defs)}</defs>{r}{"".join(self.b)}</svg>'

INK = '#2B1912'
def circle(cx, cy, rx, ry=None, rot=0, n=40):
    ry = rx if ry is None else ry; c, s = math.cos(rot), math.sin(rot)
    return [(cx + rx*math.cos(a)*c - ry*math.sin(a)*s, cy + rx*math.cos(a)*s + ry*math.sin(a)*c) for a in (2*math.pi*i/n for i in range(n))]
