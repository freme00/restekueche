# ================================================================== Vicky
SKIN = '#D3A27B'; SKIN_SH = '#B5744D'; SKIN_LT = '#EBC4A0'; BLUSH = '#DB7F68'
HAIR = '#3D2B21'; HAIRC = ['#2A1B13', '#2A1B13', '#4F3A2C', '#5F4736', '#735642', '#463225']
BLOUSE = '#FBF8F0'; BSH = '#CFC7B8'; VEST = '#414E38'

def neck():
    s = curve([(647, 474, 1), (648, 490), (647.5, 505), (644, 517), (636, 527), (628, 536, 1), (655, 600, 1), (690, 600, 1), (716, 536, 1), (710, 526), (703.5, 516), (697.5, 507), (696, 490), (696, 474, 1)], True)
    region(s, SKIN, [(curve([(640, 470), (644, 507), (660, 509), (678, 502), (694, 490), (702, 470)], True), '#A8623C', .62, None, 'multiply'),
                     (rect(684, 470, 30, 130), SKIN_SH, .35, 'b5', 'multiply'), (curve([(655, 520), (661, 540), (668, 560), (664, 562), (656, 542)], True), SKIN_LT, .6, 'b3')])
    d.ink(curve([(647, 474), (648, 490), (647.5, 505), (645, 514)]), 2.2, seed=81)
    d.ink(curve([(696, 474), (696, 490), (696.5, 505), (700.5, 515)]), 2.3, seed=82, tout=4)
    # Schlüsselbein nur angedeutet
    d.ink(curve([(655, 534), (661, 537.5), (666, 543)]), 1.2, '#8A4F33', .7, tin=3, tout=5); d.ink(curve([(690, 534), (684, 537.5), (680, 543)]), 1.2, '#8A4F33', .7, tin=3, tout=5)

def necklace():
    s = curve([(645.5, 516), (649.5, 527), (654.5, 538), (661, 548.5), (668, 555.5), (674, 558), (680, 555.5), (687, 548.5), (693.5, 538), (698.5, 527), (702.5, 516)])
    d.add(f'<path d="{D([(x+.5, y+1.7) for x, y in s], False)}" stroke="#A8623C" stroke-width="1.6" opacity=".45" fill="none" filter="url(#b1)"/>')
    d.ink(s, 2.3, '#5E6468', var=.05); d.ink(s, 1.35, '#E4E8EA', var=.05)
    for i, (x, y) in enumerate(resample(s, 40)):   # Kettenglieder
        if i % 2: d.fill(D(circle(x, y, .62, n=10)), '#8B9399', .9)

VEST_L = [(603, 612), (602, 640), (606, 672), (609, 700), (607, 732), (602, 766), (599, 797)]
VEST_R = [(745, 612), (748, 640), (744, 672), (741, 700), (743, 732), (748, 766), (751, 797)]
def rib(center, w, seed, k=3.2):
        a, l, r = ribbon(center, [w, w]); region(a, '#4A5940', [])
        L = resample(l, max(3, int(len(l)*1.1/k))); R = resample(r, len(L))
        d.add('<path d="' + ''.join(f'M{f(p[0]*.88+q[0]*.12)} {f(p[1]*.88+q[1]*.12)}L{f(p[0]*.12+q[0]*.88)} {f(p[1]*.12+q[1]*.88)}' for p, q in zip(L, R)) + '" stroke="#2F3B2A" stroke-width="1" opacity=".6" fill="none"/>')
        d.ink(l, 1.7, seed=seed); d.ink(r, 1.5, seed=seed+1)
TORSO = [(632, 535), (618, 541.3), (606, 546.2), (596, 550), (596, 600), (752, 600), (752, 550), (742, 546.2), (730, 541.3), (716, 535)]
BANDS = (([(608, 543), (614, 561), (617, 578), (615, 598), (604, 620)], 90), ([(740, 543), (734, 561), (731, 578), (733, 598), (744, 620)], 92))
def armholes():
    c = d.clip(D(TORSO)); d.push(f'clip-path="url(#{c})"')
    for p, s in BANDS: rib([(p[0][0]-(4 if s == 90 else -4), 532)] + p, 7.5, s)
    d.pop()
    d.ink(curve([(629.5, 536.4), (618, 541.5), (604, 547)]), 2.3, seed=94); d.ink(curve([(718.5, 536.4), (730, 541.5), (744, 547)]), 2.3, seed=95)
def torso():
    # Bluse unter dem Pullunder (Ausschnitt)
    s = curve([(640, 520, 1), (628, 545), (640, 600), (674, 640, 1), (706, 600), (718, 545), (706, 520, 1), (674, 588, 1)], True)
    region(s, BLOUSE, [(rect(676, 560, 12, 90), BSH, .5, 'b2', 'multiply')])
    # Pullunder
    v = curve([(632, 535, 1), (618, 541.5), (604, 547, 1), (609.5, 560), (612.5, 578), (611, 596), (603, 612, 1)] + VEST_L[1:-1] + [(599, 797, 1), (751, 797, 1)] + VEST_R[1:-1][::-1] +
              [(745, 612, 1), (737, 596), (735.5, 578), (738.5, 560), (744, 547, 1), (730, 541.5), (716, 535, 1), (708, 566), (694, 602), (674, 637, 1), (654, 602), (640, 566)], True)
    c = region(v, VEST, [])
    d.push(f'clip-path="url(#{c})"')
    # Strickmaschen: feine Zöpfchen aus kleinen V, folgen der Taille
    def warp(u, y):   # u = -1..1 über die Breite
        t = [(547, 70), (612, 72), (640, 73), (700, 66), (766, 73), (800, 77)]
        for (a, wa), (b, wb) in zip(t, t[1:]):
            if y <= b: k = max(0, (y-a)/(b-a)); w = wa + (wb-wa)*k; break
        else: w = 77
        return 675 + u*w + 1.5*math.sin((y-540)/80)
    n = 30; p1 = []; p2 = []
    for i in range(-n//2, n//2+1):
        y = 540
        while y < 800:
            u = i/(n/2); x = warp(u, y); xl = warp(u-.5/(n/2), y-3.2); xr = warp(u+.5/(n/2), y-3.2)
            p1.append(f'M{f(xl+.5)} {f(y-3.4)}L{f(x-.35)} {f(y+1.2)}'); p2.append(f'M{f(xr-.5)} {f(y-3.4)}L{f(x+.35)} {f(y+1.2)}')
            y += 4.6
    d.add(f'<path d="{"".join(p1)}" stroke="#61714F" stroke-width="1.5" stroke-linecap="round" fill="none" opacity=".5"/>')
    d.add(f'<path d="{"".join(p2)}" stroke="#2F3B2A" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".55"/>')
    for p, col, op, fl in ((curve([(752, 540), (738, 600), (726, 680), (722, 740), (724, 800), (770, 800), (770, 540)], True), '#1E281B', .5, 'b3'), (curve([(604, 612), (612, 640), (616, 700), (611, 800), (590, 800), (590, 612)], True), '#1E281B', .28, 'b3'),
                           (D(circle(640, 640, 20, 60)), '#8C9C78', .35, 'b14'), (rect(590, 775, 170, 30), '#1E281B', .35, 'b5')):
        p = p if isinstance(p, str) else D(p); mb = '' if col == '#8C9C78' else ' style="mix-blend-mode:multiply"'
        d.add(f'<path d="{p}" fill="{col}" opacity="{op}" filter="url(#{fl})"{mb}/>')
    d.pop()
    # Bündchen am Ausschnitt und an den Armlöchern
    c = d.clip(D(v)); d.push(f'clip-path="url(#{c})"')
    for p, s in BANDS: rib(p, 7.5, s)
    d.pop()
    # Seitenkanten
    d.ink(curve([(604, 547), (609.5, 560), (612.5, 578), (611, 596), (603.5, 611)] + VEST_L[1:]), 2.4, seed=83); d.ink(curve([(744, 547), (738.5, 560), (735.5, 578), (737, 596), (744.5, 611)] + VEST_R[1:]), 2.6, seed=84)
    # Ausschnittbündchen, unten auf Gehrung (sichtbar, sobald sie den Becher hebt)
    for m, seed in ((0, 86), (1, 88)):
        c = d.clip(rect(674 if m else 560, 500, 114, 200)); d.push(f'clip-path="url(#{c})"')
        rib([((1348-x) if m else x, y) for x, y in [(636, 538), (643, 567), (656, 600), (674, 632), (680.5, 643.5)]], 8, seed); d.pop()
    d.ink(curve([(674, 623.5), (674.2, 632), (674, 641)]), 1.5, seed=90, tin=2)
    # Knopfleiste
    d.ink(curve([(674, 586), (675, 604), (674, 624)]), 1.4, '#8C8273', seed=96)
    d.add('<circle cx="671" cy="603" r="1.7" fill="#E9E1D0" stroke="#8C8273" stroke-width=".8"/>')
    # Kragen
    def collar(m):
        q = lambda P: [((1348 - p[0]) if m else p[0], *p[1:]) for p in P]
        s = curve(q([(646, 512, 1), (637, 519), (631, 530), (628, 545), (630.5, 562, 1), (648, 570.5), (670, 583.5, 1), (662, 562), (653.5, 541), (649, 526)]), True)
        sh = q([(655, 543), (664, 566), (672, 590), (640, 590), (655, 572), (658, 560)])
        region(s, BLOUSE, [(sh, BSH, .55, 'b1', 'multiply'), (q([(626, 552), (640, 560), (664, 572), (664, 584), (626, 575)]), BSH, .4, 'b2', 'multiply')])
        d.ink(s, 2.0, closed=True, seed=97+m, press=.15)
        d.ink(curve(q([(646, 513), (646, 524), (651, 538)])), 1.1, '#8C8273', .8, tout=6)
    collar(0); collar(1)

# ------------------------------------------------------------------ Kopf
FACE = [(632, 372), (630, 392), (627, 410), (625, 426), (627, 440), (632, 453), (640, 465), (650, 475.5), (661, 483.5), (671, 487.5), (680, 487), (692, 481.5), (705, 473), (715.5, 462.5), (722.5, 450), (727, 436), (729.5, 420), (731, 400), (728, 376), (706, 344), (686, 340), (655, 346)]
def lock(center, widths, seed, n=16):
    a, l, r = ribbon(center, widths); region(a, HAIR, [])
    c = d.clip(D(a)); d.push(f'clip-path="url(#{c})"'); d.strands([l, r], n, HAIRC, (.7, 1.6), seed, (.4, .95), (.5, .95)); d.pop()
    d.ink(l, 1.7, seed=seed, tin=40, tout=14); d.ink(r, 1.7, seed=seed+1, tin=40, tout=14)
def wisp(p, w=1.3, seed=1, tin=2, tout=16): d.ink(curve(p), w, '#3A271C', tin=tin, tout=tout, seed=seed)

def ear(m):
    q = lambda P: [(1354.5 - p[0], p[1]+11, *p[2:]) for p in P] if m else P
    s = curve(q([(622, 399), (617, 393), (611, 393), (607, 398), (606, 407), (608.5, 416), (613, 425), (617, 432), (621.5, 433.5), (626, 428), (628, 410)]), True)
    region(s, '#CB9670', [(q([(618, 398), (612, 400), (611.5, 409), (616, 420), (622, 424), (622, 398)]), '#9A5A3A', .55, 'b1', 'multiply')])
    d.ink(s, 2.0, closed=True, seed=101+m); d.ink(curve(q([(619, 399), (612.5, 401), (612, 410), (616, 419)])), 1.2, '#7A4229', .8, tout=6)
def hoop(x, y, seed):
    s = circle(x, y+12.5, 8.2, 12.5)
    d.ink(s, 4.0, INK, closed=True, seed=seed, var=.05); d.ink(s, 2.3, '#C3C8CC', closed=True, seed=seed, var=.05)
    d.add(f'<path d="M{x+5.4} {y+3.4}A8.2 12.5 0 0 1 {x+4.6} {y+22.8}" stroke="#8B9399" stroke-width="1.2" fill="none" stroke-linecap="round"/>')
    d.add(f'<path d="M{x-7.4} {y+9}A8.2 12.5 0 0 0 {x-5.6} {y+21.5}" stroke="#FFFFFF" stroke-width="1.2" fill="none" stroke-linecap="round"/>')

BUN = [(650, 319), (645.5, 309), (645, 297), (649, 286), (656, 277), (664, 270), (675, 264.5), (688, 262.5), (702, 263), (715, 267), (726, 273), (736, 282), (742, 293), (743, 305), (740, 316), (733, 326), (722, 331), (690, 330), (664, 326)]
def head_back():
    # Hinterkopf und Dutt
    s = curve(BUN, True); c = region(s, HAIR, [(D(circle(728, 312, 26, 26)), '#1D120C', .6, 'b8', 'multiply'), (D(circle(672, 288, 20, 14, -.5)), '#7A5A46', .5, 'b8')])
    d.push(f'clip-path="url(#{c})"')
    out = [(652, 324), (643, 300), (655, 274), (690, 261), (724, 270), (745, 298), (736, 330)]
    inn = [(676, 324), (672, 304), (680, 290), (697, 284), (712, 291), (716, 306), (706, 322)]
    core = [(697, 312), (695, 307), (696, 303), (699, 302), (702, 304), (702, 307), (700, 309)]
    d.strands([out, inn], 120, HAIRC, (.7, 1.9), 11, (.3, .8), (.45, .95)); d.strands([inn, core], 80, HAIRC, (.6, 1.4), 12, (.3, .8), (.45, .9))
    for p in ([(660, 322), (655, 303), (663, 284), (684, 272), (706, 273)], [(671, 322), (667, 303), (676, 288), (694, 281), (712, 286), (720, 300)], [(731, 326), (735, 306), (727, 288), (712, 277)], [(690, 316), (686, 304), (693, 294), (704, 295), (708, 304), (702, 313)]):
        d.ink(curve(p), 1.9, '#1E120C', .8, tin=10, tout=18, seed=int(p[0][0]))
    d.pop(); d.ink(s, 2.2, closed=True, seed=111, var=.3)
    wisp([(651, 283), (643, 293), (641.5, 306), (647, 317)], 1.4, 1, 6, 8); wisp([(664, 270), (675, 261), (690, 258.5), (704, 261), (712, 266)], 1.4, 2, 8, 8)
    wisp([(715, 268), (723, 262), (734, 259), (746, 260.5)], 1.6, 3); wisp([(718, 269), (727, 265.5), (734, 266)], 1.1, 4)
    wisp([(738, 283), (746, 294), (747, 307), (742, 318)], 1.3, 5, 6, 10); wisp([(656, 278), (648, 279), (642, 284)], 1.1, 6)

def eye(cx, cy, k, m, lookx=.4):
    """Auge; k Größe, m = +1 Außenwinkel rechts, -1 links"""
    P = lambda x, y: (cx + m*x*k, cy + y*k)
    up = curve([P(-12.6, 3.6), P(-9.5, -1.6), P(-4, -5.6), P(1.5, -6.6), P(7, -4.9), P(11.2, -1.2), P(13.6, .8)])
    lo = curve([P(13.6, .8), P(9.5, 4.4), P(3.5, 6.4), P(-3, 6.4), P(-8.5, 5), P(-12.6, 3.6)])
    s = up + lo[1:-1]
    c = d.clip(D(s)); d.fill(D(s), '#FDF9F1')
    d.push(f'clip-path="url(#{c})"')
    ix, iy = cx + lookx*k, cy - .3*k; r = 6.9*k
    d.fill(D(circle(ix, iy, r)), d.rad(ix, iy, r, [(0, '#5B3520', 1), (.55, '#6E4328', 1), (.86, '#45261A', 1), (1, '#25140E', 1)]))
    d.fill(D(circle(ix, iy+r*.46, r*.62, r*.36)), '#A8683C', .75, 'filter="url(#b1)"')
    d.fill(D(circle(ix, iy, r*.5)), '#150B08')
    d.ink(circle(ix, iy, r), 1.2, '#1C0F0A', closed=True, var=.05)
    d.add(f'<path d="{D(up)}" stroke="#7A5A4C" stroke-width="{f(3*k)}" fill="none" opacity=".12"/>')
    d.pop()
    d.fill(D(circle(ix+2.4*k, iy-2.6*k, 2.05*k)), '#FFFFFF'); d.fill(D(circle(ix-2.5*k, iy+2.7*k, 1.0*k)), '#FFFFFF', .8)
    d.ink(lo, 1.0, '#7A4229', .75, tin=6, tout=8, seed=int(cx))
    d.ink(up, 2.2*k, '#2E1A12', tin=8, tout=5, seed=int(cx)+1, var=.08)
    d.ink(curve([P(11.4, -1.2), P(14, -2.4), P(15.6, -4)]), 1.2, '#2E1A12', .9, tin=1, tout=4)
    # Lidfalte
    d.ink(curve([P(-9.5, -4.4), P(-4, -8.6), P(2, -9.6), P(8, -7.6), P(11.5, -4.8)]), 1.0, '#8A4F33', .6, tin=5, tout=6, seed=int(cx)+2)

def brow(P, seed):
    s = curve(P, True); d.fill(D(s), '#4A3122', .85)
    rng = random.Random(seed); c = d.clip(D([(x, y) for x, y in s])); xs = [p[0] for p in s]; x0, x1 = min(xs), max(xs)
    d.push(f'clip-path="url(#{c})"')
    for i in range(16):
        x = rng.uniform(x0, x1); y = rng.uniform(383, 397); m = -1 if x < 677 else 1; d.ink([(x, y), (x + m*3, y - 1.8), (x + m*7, y - 2.4)], .9, rng.choice(['#6B4B37', '#24150E']), .5, tin=3, tout=4)
    d.pop()

def face_base():
    s = curve(FACE, True)
    c = region(s, SKIN, [(rect(620, 336, 120, 44), '#E0B28C', .55, 'b8'),
        (curve([(716, 380), (722, 410), (718, 436), (706, 456), (690, 472), (672, 481), (676, 492), (720, 480), (742, 430), (738, 372)], True), SKIN_SH, .42, 'b2', 'multiply'),
        (curve([(626, 420), (632, 446), (646, 466), (664, 480), (660, 490), (634, 470), (618, 430)], True), SKIN_SH, .22, 'b2', 'multiply'),
        (D(circle(643, 428, 14, 9, -.15)), BLUSH, .15, 'b5'), (D(circle(709, 434, 14, 9, .15)), BLUSH, .17, 'b5'), (D(circle(673.5, 431, 9, 6)), BLUSH, .22, 'b3'),
        (D(circle(642, 419, 9, 3.4, -.25)), '#F3D2AE', .6, 'b3'), (D(circle(704, 424, 9, 3.4, .2)), '#F3D2AE', .5, 'b3'), (D(circle(676, 412, 3, 13, .06)), '#F3D2AE', .6, 'b2'),
        (D(circle(675, 432, 3, 2.2)), '#F3D2AE', .55, 'b1'), (D(circle(674, 478, 9, 4)), '#EBC4A0', .55, 'b3'), (D(circle(674, 467, 8, 2)), '#A8623C', .35, 'b2', 'multiply'),
        (curve([(630, 398), (636, 380), (650, 367), (672, 359.5), (687, 353), (700, 364), (718, 377), (727, 398), (738, 380), (720, 340), (640, 336), (622, 380)], True), '#9A5636', .5, 'b2', 'multiply'),
        (D(circle(651, 395, 13, 5)), '#B5744D', .14, 'b3', 'multiply'), (D(circle(704, 399.5, 13, 5)), '#B5744D', .14, 'b3', 'multiply'), (s, '#A8623C', .10, 'grain', 'multiply')])
    # Kinnlinie
    d.ink(curve(FACE[2:17]), 2.4, seed=121, tin=4, tout=4)
EYES = ((650.5, 402.8, 1.0, -1, .5), (704, 407, 1.0, 1, .2))
def brows(m=None):
    if m != 1: brow([(631.5, 389.5), (636, 385), (643, 381.8), (651, 381.6), (659, 384.4), (665.5, 388), (666.5, 391.5), (660, 389.8), (651.5, 386.8), (643.5, 386), (637, 387.4)], 1)
    if m != 0: brow([(688, 392.6), (689, 389), (695, 386.8), (704, 385.6), (712, 387), (719, 391.4), (725, 398), (717.5, 394.2), (710.5, 391.6), (703, 390.8), (695, 392)], 2)
def nose():
    d.ink(curve([(669.6, 401), (671, 407), (670.4, 414), (668.6, 421)]), 1.5, '#7A4229', .85, tin=6, tout=9, seed=5)
    d.ink(curve([(664.4, 427.5), (662.2, 431.5), (663.2, 435.2), (666.4, 435.6)]), 1.6, '#5E2F1D', .9, tin=5, tout=3, seed=6)
    d.ink(curve([(668, 435.6), (671, 437.8), (674.5, 438.8), (678, 437.6), (681, 435.9)]), 1.9, '#4A2114', tin=3, tout=3, seed=7)
    d.ink(curve([(683.8, 427.8), (686.2, 431.6), (685.4, 435.4), (682.2, 436)]), 1.6, '#5E2F1D', .9, tin=5, tout=3, seed=8)
def freckles():
    rng = random.Random(7); fr = []   # leichte Sommersprossen auf Nase und Wangen
    while len(fr) < 26:
        z = len(fr) % 5
        x, y = ((rng.gauss(675, 5.5), rng.gauss(421, 6)) if z == 0 else (rng.gauss(650, 9), rng.gauss(424.5, 5.5)) if z < 3 else (rng.gauss(701, 9.5), rng.gauss(429.5, 5.5)))
        if y < 414 or y > 442 or not 631 < x < 722 or any(math.hypot(x-a, y-b) < 5 for a, b in fr): continue
        if abs(x-662) < 4 and y > 426 or abs(x-686) < 4 and y > 426 or 664 < x < 684 and y > 434: continue
        fr.append((x, y)); q = rng.uniform(.5, .95); d.fill(D(circle(x, y, q, q*rng.uniform(.8, 1), n=12)), '#9A5A35', round(rng.uniform(.32, .52), 2))
def mouth():
    # warmes, geschlossenes Lächeln
    up = curve([(652, 449.4, 1), (658, 449.6), (664.5, 448.4), (669.5, 447.8), (674, 449.2), (678.6, 448.1), (684, 449.2), (690, 450.8), (695.5, 451.6, 1), (688, 454), (681, 455.6), (674, 456), (666, 454.9), (658, 452.4)], True)
    lo = curve([(655, 451.4, 1), (661, 456.8), (668, 460.8), (675, 461.6), (682.5, 460.4), (689, 456.8), (693.5, 452.6, 1), (681, 455.6), (674, 456), (666, 454.9)], True)
    d.fill(D(up), '#B9785C', .72); d.fill(D(lo), '#C98A6E', .72)
    d.ink(curve([(650, 447.6), (653, 449.9), (658, 452.4), (666, 454.9), (674, 456), (681, 455.6), (688, 454), (694.5, 452), (698, 449.2)]), 1.7, '#5A2A1C', tin=5, tout=6, seed=9)
    d.ink(curve([(664, 460.6), (669, 462.4), (675, 463), (682, 461.8)]), .9, '#8F5038', .5, tin=5, tout=5)

def head_front():
    face_base()
    for e in EYES: eye(*e)
    brows(); nose(); freckles(); mouth()

HL_L = [(687, 348.5), (681, 353), (672, 357), (660, 360), (650, 364.5), (641.5, 371), (636.5, 379), (634.5, 388)]
HL_R = [(687, 348.5), (692, 354.5), (701, 361), (713, 367.5), (721.5, 374), (727, 382), (728.5, 392)]
def hair_cap():
    cap = curve([(628, 396, 1), (618, 402), (611.5, 392), (611, 376), (613.5, 360), (619.5, 345), (628.5, 333), (640, 324), (653, 318), (668, 314.5), (684, 313.5), (700, 314.8), (715, 319), (729, 327.5), (740.5, 340), (748, 354), (751.5, 370), (751, 388), (746, 402), (736, 404, 1)]
                + [(p[0], p[1]) for p in HL_R[::-1][:-1]] + [(687, 348.5, 1)] + HL_L[1:], True)
    c = region(cap, HAIR, [(D(circle(668, 330, 30, 7, -.25)), '#8A6751', .55, 'b5'), (D(circle(716, 335, 20, 6, .5)), '#8A6751', .4, 'b5'), (rect(735, 330, 30, 80), '#1D120C', .5, 'b5', 'multiply')])
    d.push(f'clip-path="url(#{c})"')
    # Schatten unter dem Dutt
    d.add(f'<path d="{D(curve([(648, 322), (668, 317), (690, 316), (714, 320), (734, 331), (724, 310), (690, 304), (652, 310)], True))}" fill="#1D120C" opacity=".75" filter="url(#b2)"/>')
    d.strands([[(652, 318), (634, 328), (620, 345), (613, 366), (613, 395)], [(664, 315), (650, 330), (634, 345), (623, 364), (620, 398)], [(677, 314), (670, 336), (652, 350), (634, 366), (627, 396)], [(687, 314), (686, 347), (668, 357), (644, 367), (632, 390)]], 170, HAIRC, (.7, 1.8), 13, (.3, .85), (.45, .95))
    d.strands([[(715, 318), (736, 334), (748, 356), (751, 376), (748, 400)], [(704, 315), (724, 334), (739, 352), (744, 374), (743, 400)], [(695, 314), (704, 338), (724, 354), (735, 372), (737, 398)], [(687, 314), (688, 347), (704, 361), (723, 373), (731, 394)]], 150, HAIRC, (.7, 1.8), 14, (.3, .85), (.45, .95))
    for p in ([(680, 316), (674, 338), (655, 350), (637, 362), (627, 380), (624, 400)], [(666, 316), (654, 330), (636, 343), (624, 360), (618, 382)], [(694, 316), (700, 340), (719, 354), (734, 368), (739, 392)], [(709, 317), (727, 334), (741, 352), (747, 374)], [(687, 316), (686.6, 332), (687, 348)]):
        d.ink(curve(p), 1.7, '#1E120C', .8, tin=12, tout=22, seed=int(p[0][0]))
    d.pop()
    out = curve([(618, 402), (611.5, 392), (611, 376), (613.5, 360), (619.5, 345), (628.5, 333), (640, 324), (651, 318.8)]); d.ink(out, 2.3, seed=131, var=.25, tin=12)
    out = curve([(733, 330.5), (740.5, 340), (748, 354), (751.5, 370), (751, 388), (746, 402)]); d.ink(out, 2.5, seed=132, var=.25, tin=5, tout=12)
    d.ink(curve(HL_L), 2.0, seed=133, tin=2); d.ink(curve(HL_R), 2.0, seed=134, tin=2)
    wisp([(686, 349), (676, 357.5), (661, 362), (649, 368), (641, 377)], 1.1, 7, 4, 14); wisp([(689, 351), (699, 363), (713, 371), (723, 381)], 1.1, 8, 4, 14)
    wisp([(627, 334), (616, 347), (609.5, 362), (608, 380)], 1.2, 9, 8, 16); wisp([(742, 341), (751, 354), (755, 370), (754, 386)], 1.2, 10, 8, 16)
def lock_left():
    # Lockige Strähne im Bild links; die Ansatzhaare darüber lassen sie aus der Haube wachsen
    lock([(645, 360), (634, 374), (630, 390), (628.5, 402), (622, 415), (610, 426), (601, 438), (601, 451), (608, 463), (609, 474), (602, 484), (601, 492), (606, 500)], [3, 9, 12.5, 14, 14.5, 14, 13.5, 13, 11.5, 10, 7.5, 5, 1], 21)
    d.strands([[(674, 352), (652, 361), (637, 374), (632, 392), (629.5, 408)], [(668, 345), (645, 355), (629, 371), (622, 392), (619, 410)]], 34, HAIRC, (.8, 1.7), 31, (.45, .9), (.6, .95))
    wisp([(619, 420), (605, 430), (594.5, 443), (594, 455), (599, 463)], 1.6, 11, 6, 14); wisp([(634, 386), (636, 402), (631, 418), (624, 430), (622, 440)], 1.3, 12, 6, 14)
    wisp([(604, 482), (599, 492), (596, 497)], 1.0, 15)
def lock_right():
    lock([(720, 362), (730.5, 376), (735, 392), (735, 406), (729.5, 418), (735, 430), (745, 441), (749.5, 453), (744, 465), (736, 475), (735.5, 486), (741, 495), (738, 504)], [3, 9, 13, 14.5, 15, 14.5, 13.5, 13, 12, 10, 8, 6.5, 1], 23)
    d.strands([[(701, 359), (717, 368.5), (727.5, 379), (731, 394), (730, 410)], [(705, 349), (725, 360), (738, 376), (743, 396), (739, 412)]], 34, HAIRC, (.8, 1.7), 32, (.45, .9), (.6, .95))
    wisp([(742, 434), (754, 446), (757, 459), (750, 471), (745.5, 480), (748, 489)], 1.6, 13, 6, 16); wisp([(728, 392), (724.5, 406), (724, 418), (728, 430)], 1.3, 14, 6, 12)
    wisp([(738, 478), (743, 487), (749, 494)], 1.0, 16)
def hair_front(): hair_cap(); lock_left(); lock_right()

def head():
    ear(0); ear(1); hoop(617, 434, 1); hoop(734, 445, 2)
    head_back(); head_front(); hair_front()

# ------------------------------------------------------------------ Arme und Hände
def cloth(shape, ops): return region(shape, BLOUSE, [(shape, '#E3DCCB', .35, 'mott2', 'multiply')] + ops)
def fold(p, w=1.5, c='#A59B89', op=.9, tin=5, tout=9, seed=1): d.ink(curve(p), w, c, op, tin=tin, tout=tout, seed=seed)

def cuff(A, B, L, seed):
    """Manschette: A oben, B unten (Ärmelseite), L Länge zur Hand hin"""
    dx, dy = B[0]-A[0], B[1]-A[1]; h = math.hypot(dx, dy); nx, ny = dy/h, -dx/h   # Richtung Hand
    if (nx, ny)[0] < 0: nx, ny = -nx, -ny
    q = lambda u, v: (A[0] + dx*v + nx*L*u, A[1] + dy*v + ny*L*u)
    s = curve([(*q(0, -.06), 1), q(.5, -.075), (*q(1, -.04), 1), q(1.09, .5), (*q(1, 1.04), 1), q(.5, 1.075), (*q(0, 1.06), 1), q(.1, .5)], True)
    cloth(s, [([q(-.1, .62), q(1.2, .62), q(1.2, 1.2), q(-.1, 1.2)], BSH, .75, 'b2', 'multiply')])
    d.ink(s, 2.0, closed=True, seed=seed, press=.15)
    d.ink(curve([q(.8, 0), q(.88, .5), q(.8, 1)]), .9, '#A59B89', .9, seed=seed)
    b = q(.45, .3); d.add(f'<circle cx="{f(b[0])}" cy="{f(b[1])}" r="1.5" fill="#EFE8D9" stroke="#8C8273" stroke-width=".8"/>')
    return q

# --- ihr rechter Arm (im Bild links) mit Becher
def arm_mug():
    s = curve([(613, 543.5, 1), (602, 547.5), (589, 553.5), (579, 564), (571.5, 582), (562, 614), (551, 652), (540, 688), (531.5, 714), (527, 731), (528, 744), (536.5, 751.5), (549, 752), (567, 745.5), (587, 735.5), (604, 727, 1),
               (593, 705, 1), (578, 710), (566, 711.5), (563, 709, 1), (572, 690), (583, 662), (594, 634), (603, 610), (610, 590), (612, 566)], True)
    cloth(s, [(curve([(612, 560), (608, 600), (594, 636), (582, 664), (570, 692), (560, 712), (548, 722), (548, 706), (560, 672), (578, 624), (592, 580)], True), BSH, .75, 'b3', 'multiply'),
              (curve([(520, 742), (534, 748), (552, 746), (574, 736), (602, 718), (610, 735), (560, 766), (516, 762)], True), BSH, .8, 'b2', 'multiply'),
              (curve([(563, 709), (552, 716), (541, 727), (549, 727), (566, 719), (580, 712)], True), '#A89E8C', .55, 'b1', 'multiply')])
    d.ink(s[:s.index(min(s, key=lambda p: abs(p[0]-604)+abs(p[1]-727)))+1], 2.5, seed=141)
    k = s.index(min(s, key=lambda p: abs(p[0]-593)+abs(p[1]-705))); d.ink(s[k:-22], 2.2, seed=142, tout=10)
    fold([(563, 709), (555, 713.5), (545, 723)], 1.9, INK, 1, 1, 10, 3); fold([(556, 700), (546, 706), (537, 716)]); fold([(566, 716), (558, 723), (552, 734)]); fold([(533, 712), (540, 709), (549, 700)], 1.2)
    fold([(588, 560), (583, 572), (580, 588)], 1.2); fold([(604, 588), (596, 598), (590, 612)], 1.3); fold([(585, 713), (590, 720), (596, 726)], 1.2, tin=3); fold([(578, 717), (584, 726), (588, 732)], 1.1, tin=3)

MUG = (704, 628)  # Mitte des Becherrands
def mug():
    cx, y = MUG; rx, ry, h, bx = 32, 7.4, 76, 26.5
    # Henkel (links)
    H = curve([(cx-rx+2, y+15), (cx-rx-11, y+13.5), (cx-rx-21, y+20), (cx-rx-25, y+34), (cx-rx-22, y+50), (cx-rx-12, y+61), (cx-rx+5, y+62)])
    a, l, r = ribbon(H[::6] + [H[-1]], [7.5, 7.5]); region(a, '#D98C80', [([(x, z+1.5) for x, z in l] + r[::-1], '#A9564B', .4, None, 'multiply'), (D(circle(650, 653, 10, 6)), '#8E4438', .55, 'b1', 'multiply')]); d.ink(l, 2.1, seed=151); d.ink(r, 2.1, seed=152)
    s = curve([(cx-rx, y, 1), (cx-rx+1.5, y+30), (cx-bx-1, y+h-14), (cx-bx+5, y+h-2.5), (cx-12, y+h+3), (cx, y+h+4), (cx+12, y+h+3), (cx+bx-5, y+h-2.5), (cx+bx+1, y+h-14), (cx+rx-1.5, y+30), (cx+rx, y, 1), (cx+16, y+ry*.88), (cx, y+ry), (cx-16, y+ry*.88)], True)
    region(s, '#EFA79B', [(curve([(cx+rx+4, y), (cx+17, y+6), (cx+16, y+44), (cx+6, y+h+8), (cx+40, y+h+8), (cx+44, y+20)], True), '#C56E62', .55, 'b1', 'multiply'), (curve([(cx-rx+5, y+12), (cx-rx+10, y+13), (cx-bx+6, y+h-18), (cx-bx+2, y+h-20)], True), '#FCE3DA', .9, 'b1'),
                          (rect(cx-40, y+h-10, 80, 20), '#B65F54', .4, 'b3', 'multiply'), (s, '#C56E62', .22, 'mott2', 'multiply'), (s, '#A9564B', .12, 'grain', 'multiply')])
    d.ink(s, 2.4, closed=True, seed=153, press=.2)
    o = circle(cx, y, rx, ry); d.fill(D(o), '#F6C5BA'); i = circle(cx, y+.6, rx-3, ry-1.9)
    region(i, '#B4623B', [(D(circle(cx+4, y+3.4, rx-9, ry-3)), '#D08A55', .8, 'b1'), (rect(cx-40, y-8, 80, 6.5), '#6E331C', .55, 'b1', 'multiply')]); d.ink(i, 1.0, '#7A3A28', closed=True, seed=154); d.ink(o, 2.1, closed=True, seed=155)

def hand_mug(wrist=None):
    # Ihre rechte Hand von außen: man sieht den Handrücken, die Finger greifen von vorn um den Henkel
    # und verschwinden dahinter; der Daumen liegt verdeckt hinter der Hand.
    # wrist: wohin die beiden Enden der Handwurzel wandern (beim Trinken folgt sie der Manschette)
    WT = {(598, 703): 1, (606, 696): .72, (612.6, 686.6): .4, (619, 675.6): .16, (625, 665.6): .04, (609, 726): 1, (620, 715.4): .5, (628.4, 706): .16, (636, 700): .03}
    def bend(p):
        k = WT.get(p[:2], 0)
        if not wrist or not k: return p
        i, o = (0, (598, 703)) if p[:2] in list(WT)[:5] else (1, (609, 726))
        return (p[0] + (wrist[i][0]-o[0])*k, p[1] + (wrist[i][1]-o[1])*k, *p[2:])
    b = curve([bend(p) for p in [(598, 703, 1), (606, 696), (612.6, 686.6), (619, 675.6), (625, 665.6), (630.6, 658.4), (637, 654.2), (645, 652.8), (650, 664), (648, 682), (645, 698.4), (636, 700), (628.4, 706), (620, 715.4), (609, 726, 1)]], True)
    region(b, SKIN, [(curve([(604, 730), (610, 715), (620, 704), (630, 697), (633, 705), (626, 722)], True), SKIN_SH, .5, 'b3', 'multiply'), (D(circle(617, 688, 5, 16, .6)), SKIN_LT, .55, 'b3')])
    near = lambda x, y: b.index(min(b, key=lambda p: abs(p[0]-x)+abs(p[1]-y)))
    d.ink(b[:near(640.5, 653.4)], 2.1, seed=162, tout=5); d.ink(b[near(643, 698.9):], 2.2, seed=163, tin=4)
    # Finger: klein, ring, mittel, zeige. Leicht gefächert, unterschiedlich lang; sie gehen ohne Kante aus dem Handrücken hervor
    F = [([(637, 693.4), (643, 693.8), (649.4, 693.2), (654.6, 691.6)], [10, 10, 9.6, 8.8], 0), ([(637, 682.6), (645, 683), (654, 682.2), (660.6, 680.4)], [11.2, 11.2, 10.8, 10], 5),
         ([(637, 671.2), (646, 671.2), (656.6, 670), (664, 668)], [11.6, 11.6, 11.2, 10.4], 5.5), ([(638, 659.4), (646, 658.8), (655.4, 657.4), (662, 655.8)], [12, 11.8, 11.2, 10.2], 6)]
    for i, (p, w, late) in enumerate(F):
        a, l, r = ribbon(p, w); c = curve(p); e, e2 = c[-1], c[-5]; an = math.atan2(e[1]-e2[1], e[0]-e2[0]); w1 = w[-1]; x0 = p[0][0]
        tp = [(e[0]+math.cos(an+q)*w1*k, e[1]+math.sin(an+q)*w1*k) for q, k in ((-1.1, .52), (-.6, .54), (0, .52), (.6, .53), (1.1, .52))]
        o = curve(r[::8] + [r[-1]] + tp + l[::-1][::8] + [l[0]], False); full = o + [o[0]]
        g = lambda col: d.lin(x0+3, 0, x0+15, 0, [(0, col, 0), (1, col, 1)])
        region(full, d.lin(x0, 0, x0+7, 0, [(0, SKIN, 0), (1, SKIN, 1)]), [(l + [(x, y-2.8) for x, y in l[::-1]], g(SKIN_SH), .6, 'b1', 'multiply'), (D(circle(e[0]+4.4, e[1]+1.4, 5.6, 7.4)), '#9A5636', .5, 'b2', 'multiply'), (D(circle(e[0]-7, e[1]-1.6, 6.5, 1.7, an)), SKIN_LT, .75, 'b1')])
        s0 = 0 if i == 3 else next(k for k, q in enumerate(o) if q[0] > x0 + late)      # Fingerspalten beginnen erst vor den Knöcheln
        s1 = len(o) if i == 0 else max(k for k, q in enumerate(o) if q[0] > x0 + late + 1)
        d.ink(o[s0:s1], 1.65, seed=170+i, tin=3 if i == 3 else 9, tout=4 if i == 0 else 11)
        q = c[int(len(c)*.86)]
        for k in (0, 2.1): d.ink(curve([(q[0]-.5+k, q[1]-1.9), (q[0]+.3+k, q[1]-.2), (q[0]-.2+k, q[1]+1.5)]), .7, '#8A4F33', .4, tin=1.5, tout=1.5)
    for x, y in ((637.6, 660), (636, 671.4), (635, 682.8), (635, 693)): d.fill(D(circle(x, y, 2.8, 3.2)), '#B8714C', .22, 'filter="url(#b1)"')

# --- ihr linker Arm (im Bild rechts), Hand liegt auf dem Kochbuch
def arm_book():
    s = curve([(735, 543.5, 1), (746, 547.5), (759, 553.5), (769, 564), (776.5, 582), (786, 614), (797, 650), (808, 680), (816, 698, 1), (830, 702), (848, 708.5), (865, 715, 1), (857, 738.5, 1), (838, 734.5), (816, 731.5), (799, 728.5), (788.5, 721.5), (780, 706), (770, 680), (758, 650), (747, 624), (739, 598), (736, 566)], True)
    cloth(s, [(curve([(736, 560), (742, 600), (756, 646), (770, 690), (780, 724), (792, 734), (800, 722), (790, 690), (776, 650), (762, 606), (752, 566)], True), BSH, .65, 'b3', 'multiply'),
              (curve([(788, 718), (808, 723), (834, 727), (862, 732), (856, 748), (784, 738)], True), BSH, .8, 'b2', 'multiply'),
              (curve([(816, 698), (807, 706), (799, 717), (807, 715), (819, 707), (831, 705)], True), '#A89E8C', .55, 'b1', 'multiply')])
    k = s.index(min(s, key=lambda p: abs(p[0]-865)+abs(p[1]-715))); d.ink(s[:k-1], 2.5, seed=181)
    k = s.index(min(s, key=lambda p: abs(p[0]-857)+abs(p[1]-738.5))); d.ink(s[k:-22], 2.5, seed=182, tout=10)
    fold([(816, 698), (807, 704), (800, 714)], 1.9, INK, 1, 1, 10, 3); fold([(810, 688), (801, 693), (794, 703)]); fold([(826, 704), (816, 711), (812, 721)])
    fold([(760, 560), (765, 572), (768, 588)], 1.2); fold([(744, 588), (752, 600), (757, 614)], 1.3); fold([(853, 712.5), (850, 721), (849, 731)], 1.2, tin=3); fold([(842, 708.5), (839.5, 718), (839, 726)], 1.1, tin=3)

def hand_book():
    # Handrücken; Handgelenk (858, 743), Finger zeigen nach rechts unten
    d.push('transform="translate(868 730) rotate(9)"')
    # Schatten auf der Seite
    d.add(f'<path d="{D(curve([(4, 8), (30, 18), (60, 14), (82, 10), (80, 18), (50, 24), (30, 34), (14, 22)], True))}" fill="#8C7657" opacity=".45" filter="url(#b2)"/>')
    # Finger: klein, ring, mittel, zeige (Mittellinie, Breiten)
    F = [([(26, -9.5), (38, -12.5), (48, -12), (56, -8.5)], [9, 8.6, 7.8, 6.2]), ([(28, -3.5), (43, -6), (56, -4.6), (66, .5)], [10, 9.4, 8.6, 6.8]),
         ([(29, 3), (45, 1.6), (59, 3), (70, 8)], [10.4, 9.8, 9, 7]), ([(27, 9.5), (42, 9.6), (55, 11), (65.5, 15.5)], [10.4, 9.8, 9, 7])]
    th = curve([(4, 6), (12, 13), (18, 21), (23, 28.5), (28, 34.5), (33, 35.5), (34.5, 31), (31.5, 24), (28, 16), (22, 6)], True)
    region(th, SKIN, [(curve([(4, 8), (14, 20), (24, 34), (32, 40), (28, 28), (18, 14)], True), SKIN_SH, .6, 'b1', 'multiply')]); d.ink(th[:-26], 2.1, seed=191, tin=3, tout=8)
    n = curve([(28.4, 30), (31.8, 29.4), (33, 32.4), (31.6, 34.6), (29, 33.4)], True); d.fill(D(n), '#E6B797'); d.ink(n, .9, '#8A4F33', closed=True, seed=6)
    for i, (p, w) in enumerate(F):
        a, l, r = ribbon(p, w); c = curve(p); e = c[-1]; e2 = c[-5]; an = math.atan2(e[1]-e2[1], e[0]-e2[0]); w1 = w[-1]
        tp = [(e[0]+math.cos(an+b)*w1*k, e[1]+math.sin(an+b)*w1*k) for b, k in ((-.95, .56), (-.4, .66), (.15, .68), (.7, .6), (1.15, .53))]
        o = curve(r[::8] + [r[-1]] + tp + l[::-1][::8] + [l[0]], False)
        full = o + [o[0]]
        region(full, SKIN, [(l + [(x, y-2.6) for x, y in l[::-1]], SKIN_SH, .65, 'b1', 'multiply'), (D(circle(c[len(c)//2][0], c[len(c)//2][1]-1.8, 10, 1.7, an*.4)), SKIN_LT, .7, 'b1')])
        d.ink(o, 1.8, seed=195+i, tin=9, tout=9)
        q = c[int(len(c)*.56)]; d.ink(curve([(q[0]-1, q[1]-2.4), (q[0]+.4, q[1]), (q[0]-.6, q[1]+2.2)]), .9, '#8A4F33', .65, tin=2, tout=2)
        nx, ny = e[0]+math.cos(an)*w1*.18, e[1]+math.sin(an)*w1*.18
        m = circle(nx, ny-.4, 3.1, 2.1, an); d.fill(D(m), '#E6B797'); d.ink(m, .8, '#8A4F33', .9, closed=True, seed=i)
    # Handrücken darüber
    b = curve([(-6, -9.4, 1), (4, -10.4), (16, -13.4), (28, -14.4), (33, -11), (35, -4), (35, 4), (33.5, 11), (29, 15.2), (22, 14.6), (12, 12), (3, 10), (-6, 9.4, 1)], True)
    region(b, SKIN, [(curve([(-6, 4), (10, 7), (30, 11), (30, 20), (-6, 16)], True), SKIN_SH, .5, 'b2', 'multiply'), (D(circle(14, -5, 14, 4, -.06)), SKIN_LT, .7, 'b2')])
    k = b.index(min(b, key=lambda p: abs(p[0]-28)+abs(p[1]+14.4))); d.ink(b[:k+3], 2.2, seed=192, tout=6)
    d.ink(curve([(-6, 9.4), (0, 9.8), (6, 11)]), 2.2, seed=193, tout=5)
    for x, y in ((30.5, -8.4), (33, -1.8), (32.6, 5.2)): d.ink(curve([(x+4, y-.4), (x, y), (x-5, y+.6)]), 1.2, '#7A4229', .8, tin=2, tout=6)
    for x, y in ((29.5, -11.6), (31.4, -5), (31.6, 1.6), (29.4, 9)): d.fill(D(circle(x, y, 2.4, 2)), '#C07A56', .3, 'filter="url(#b1)"')
    d.pop()

def steam():
    cx, y = MUG
    for pts, w, o in (([(cx-7, y-5), (cx-13, y-15), (cx-6, y-26), (cx-11, y-37), (cx-7, y-46)], [3, 8, 10, 7, 1], .42), ([(cx+8, y-6), (cx+3, y-18), (cx+11, y-31), (cx+5, y-44), (cx+11, y-56)], [3, 9, 11, 8, 1], .42)):
        a, l, r = ribbon(pts, w); d.fill(D(a), '#FFF6EA', o, 'filter="url(#b2)"'); a, l, r = ribbon(pts, [x*.4 for x in w]); d.fill(D(a), '#FFFAF2', o, 'filter="url(#b1)"')

def cloud(part=None):
    """part: puff, dot1, dot2, heart oder alles"""
    on = lambda p: part in (None, p)
    d.push('transform="translate(-29 -16)"')
    b = [(503, 397, 21), (527, 405, 17), (543, 424, 16.5), (537, 446, 17), (514, 457, 18), (489, 456, 17), (468, 445, 16.5), (463, 423, 16), (479, 404, 17)]
    def path(dx=0, dy=0):
        pts = []; n = len(b)
        # äußere Bögen zwischen den Schnittpunkten
        def inter(c1, c2):
            x1, y1, r1 = c1; x2, y2, r2 = c2; D_ = math.hypot(x2-x1, y2-y1); a = (r1*r1-r2*r2+D_*D_)/(2*D_); h = math.sqrt(max(0, r1*r1-a*a)); xm, ym = x1+a*(x2-x1)/D_, y1+a*(y2-y1)/D_
            c = [(xm+h*(y2-y1)/D_, ym-h*(x2-x1)/D_), (xm-h*(y2-y1)/D_, ym+h*(x2-x1)/D_)]
            return max(c, key=lambda p: math.hypot(p[0]-503, p[1]-428))
        I = [inter(b[i], b[(i+1) % n]) for i in range(n)]
        for i in range(n):
            p, q = I[i-1], I[i]; x, y, r = b[i]; a0 = math.atan2(p[1]-y, p[0]-x); a1 = math.atan2(q[1]-y, q[0]-x)
            while a1 < a0: a1 += 2*math.pi
            m = int((a1-a0)*r/1.2)+2
            pts += [(x+dx+r*math.cos(a0+(a1-a0)*k/m), y+dy+r*math.sin(a0+(a1-a0)*k/m)) for k in range(m)]
        return pts
    DOTS = [q for q, p in (((568, 435, 8.6), 'dot1'), ((585.5, 440, 5), 'dot2')) if on(p)]
    if on('puff'): d.fill(D(path(5, 6)), '#E7AF9A', .7)
    for x, y, r in DOTS: d.fill(D(circle(x+3, y+3.4, r)), '#E7AF9A', .7)
    if on('puff'): s = path(); region(s, '#FFFAEE', [(D(circle(520, 460, 50, 14)), '#EBDCC2', .7, 'b5', 'multiply')]); d.ink(s, 1.7, closed=True, seed=201)
    for x, y, r in DOTS: o = circle(x, y, r); d.fill(D(o), '#FFFAEE'); d.ink(o, 1.8, closed=True, seed=int(x))
    if on('heart'): heart(503, 428, 16, 1.6)
    d.pop()

VICKY_TF = 'transform="translate(656 797) scale(1.07) translate(-675 -797)"'  # etwas größer: auf dem Handy ist sie die Hauptperson
def compose():
    arch(); stars(); cloud()
    d.push(VICKY_TF); neck(); necklace(); d.push('transform="translate(0 8)"'); head(); d.pop(); torso(); d.pop()
    table(); bowl(); plant(); board(); book()
    d.push(VICKY_TF); arm_mug(); arm_book(); armholes(); mug(); steam(); hand_mug(); cuff((593, 705), (604, 727), 13, 164)
    hand_book(); cuff((865, 715), (857, 738.5), 13, 184); d.pop()
