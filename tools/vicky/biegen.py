# Kopfdrehung im Standbild: dieselbe Formel wie im Programm (src/vickyRig.ts, head()), auf die Zeichenpunkte angewandt.
import re
HEAD_ = (658, 402, 62, 118, 46); NECK_ = (654, 488)
def T_(x, y): return ((x-675)*1.07+656, (y-797)*1.07+797)
def Ti_(x, y): return ((x-656)/1.07+675, (y-797)/1.07+797)
def step_(v, a, b): t = max(0, min(1, (v-a)/(b-a))); return t*t*(3-2*t)
def head_map(yaw=0, pitch=0, roll=0, tx=0, ty=0, z=None, extra=None):
    """Abbildung für Punkte in Kopfkoordinaten (vor translate(0 8))"""
    sy, sp, cr, sr = math.sin(yaw), math.sin(pitch), math.cos(roll), math.sin(roll); TX = tx + 4.5*sy; TY = ty + 5*max(0, sp)
    hx, hy, rx, ry, dep = HEAD_
    def g(x, y):
        x, y = T_(x, y+8); X, Y = x-hx, y-hy; q = 1-(X/rx)**2-(Y/ry)**2; s = dep*math.sqrt(max(0, q))
        dd = (z(x, y, s) if z else s) + (extra(x, y) if extra else 0)
        X += dd*sy - X*sy*sy*.25; Y += dd*sp; ax, ay = X+hx-NECK_[0], Y+hy-NECK_[1]
        return Ti_(NECK_[0]+ax*cr-ay*sr+TX, NECK_[1]+ax*sr+ay*cr+TY)
    return g
_tok = re.compile(r'[MLQAhvZ]|-?\d+\.?\d*(?:e-?\d+)?')
def map_path(p, g):
    t = _tok.findall(p); i = 0; out = []; cx = cy = 0; cmd = 'M'
    def pt(x, y): a, b = g(x, y); return f'{f(a)} {f(b)}'
    while i < len(t):
        if t[i] in 'MLQAhvZ': cmd = t[i]; i += 1
        if cmd == 'Z': out.append('Z'); continue
        if cmd in 'ML': cx, cy = float(t[i]), float(t[i+1]); i += 2; out.append(cmd + pt(cx, cy)); cmd = 'L' if cmd == 'M' else cmd
        elif cmd in 'hv':
            n = 6; dx, dy = (float(t[i]), 0) if cmd == 'h' else (0, float(t[i])); i += 1
            for k in range(1, n+1): out.append('L' + pt(cx+dx*k/n, cy+dy*k/n))
            cx += dx; cy += dy
        elif cmd == 'Q': a, b, cx, cy = map(float, t[i:i+4]); i += 4; out.append('Q' + pt(a, b) + ' ' + pt(cx, cy))
        elif cmd == 'A': r = t[i:i+5]; cx, cy = float(t[i+5]), float(t[i+6]); i += 7; out.append('A' + ' '.join(r) + ' ' + pt(cx, cy))
    return ''.join(out)
def warped(fn, g):
    """fn zeichnen und alle Punkte durch g schicken (auch Ausschnitte und Verläufe)"""
    global d
    keep = d; d = Doc(keep.vb); d.n = keep.n; fn(); t = d; d = keep; d.n = t.n
    num = lambda s, k: float(re.search(rf' {k}="(-?[\d.]+)"', s).group(1))
    def one(s):
        if ' d="' in s: s = re.sub(r' d="([^"]*)"', lambda m: ' d="' + map_path(m.group(1), g) + '"', s)
        for a, b in (('cx', 'cy'), ('x1', 'y1'), ('x2', 'y2')):
            if f' {a}="' in s and 'gradientUnits="object' not in s:
                x, y = g(num(s, a), num(s, b)); s = re.sub(rf' {a}="[^"]*"', f' {a}="{f(x)}"', s); s = re.sub(rf' {b}="[^"]*"', f' {b}="{f(y)}"', s)
        return s
    d.defs += [one(s) for s in t.defs]; d.b += [one(s) for s in t.b]
