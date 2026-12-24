# Neue Zeichnung „Vicky am Tresen“ (Vektor, Koordinaten wie im bisherigen Bild 1200×896).
# Aufruf im Ordner tools/vicky: python3 scene.py bild.svg 2 && node render.js bild.svg bild.png 1
# Freigestellt (ohne Creme): python3 scene.py plate.svg 2 25,165,1155,707 nobg
import sys, math, random
import kit
from kit import *

doc = Doc((25, 165, 1155, 707))
d = doc
for s in (1, 2, 3, 5, 8, 14):
    d.defs.append(f'<filter id="b{s}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="{s}"/></filter>')
def turb(i, fx, fy, oct, k, o, seed):
    d.defs.append(f'<filter id="{i}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="{fx} {fy}" numOctaves="{oct}" seed="{seed}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 {k} 0 0 0 {o}" result="a"/><feComposite in="SourceGraphic" in2="a" operator="in"/></filter>')
turb('mott', 0.018, 0.03, 4, 3.2, -1.35, 4)     # wolkige Gouache-Flecken
turb('mott2', 0.05, 0.07, 3, 3.4, -1.45, 9)
turb('cloudy', 0.004, 0.007, 3, 3.0, -1.2, 5)
turb('cloudy2', 0.005, 0.009, 4, 3.0, -1.3, 11)
turb('grain', 0.8, 0.85, 2, 3.4, -1.65, 7)       # Papierkorn
turb('wood', 0.006, 0.11, 4, 4.2, -1.9, 12)     # Holzmaserung
turb('streakv', 0.16, 0.02, 3, 4.0, -1.8, 21)   # Pinselstriche senkrecht

def region(shape, base, ops):
    """Fläche füllen und darin abgeschnittene Schatten/Lichter malen: ops = (d, Farbe, Deckkraft, Filter, Mischung)."""
    dd = shape if isinstance(shape, str) else D(shape)
    d.fill(dd, base); c = d.clip(dd)
    d.push(f'clip-path="url(#{c})"')
    for o in ops:
        p, col, op, fl, *mb = o
        p = p if isinstance(p, str) else D(p)
        st = f' style="mix-blend-mode:{mb[0]}"' if mb else ''
        d.add(f'<path d="{p}" fill="{col}" opacity="{op}"' + (f' filter="url(#{fl})"' if fl else '') + st + '/>')
    d.pop()
    return c

def rect(x, y, w, h): return f'M{x} {y}h{w}v{h}h{-w}Z'

# ------------------------------------------------------------------ Bogen und Sterne
CREAM = '#FBF4E3'; PINK = '#F3D1BF'
def arch_path(cx, cy, r, bottom): return f'M{cx-r} {bottom}V{cy}A{r} {r} 0 0 1 {cx+r} {cy}V{bottom}Z'
def arch():
    d.fill(arch_path(593.5, 508, 334, 797), CREAM)
    p = arch_path(593.5, 508, 316, 797)
    region(p, PINK, [(p, '#EBBDA9', .22, 'cloudy', 'multiply'), (p, '#FFF1E8', .30, 'cloudy2'), (rect(270, 640, 650, 170), '#E7AF9A', .26, 'b14', 'multiply'),
                     (p, '#C98A76', .13, 'grain', 'multiply')])
    s = curve([(258.5, 798), (258.5, 508)], step=3)[:-1] + [(593.5 - 335*math.cos(a), 508 - 335*math.sin(a)) for a in (math.pi*i/220 for i in range(221))] + curve([(928.5, 508), (928.5, 798)], step=3)[1:]
    d.ink(s, 2.1, '#B9574A', var=.22, seed=5)
def star(x, y, r, c='#C5523F'):
    q = r * .17
    p = f'M{x} {y-r*1.08}Q{x+q*.7} {y-q*.7} {x+r} {y}Q{x+q*.7} {y+q*.7} {x} {y+r*1.12}Q{x-q*.7} {y+q*.7} {x-r} {y}Q{x-q*.7} {y-q*.7} {x} {y-r*1.08}Z'
    d.fill(p, c)
def stars():
    star(216, 380, 13.5); star(964, 312, 11); star(992, 473, 7)

# ------------------------------------------------------------------ Tisch
def table():
    top = 'M112 796L1108 796L1174 861L46 861Z'
    ops = [(top, '#B98C58', .55, 'wood', 'multiply'), (top, '#EBCB9C', .5, 'mott2'), (rect(40, 792, 1140, 14), '#A87B4B', .35, 'b3', 'multiply'),
           (top, '#7A5230', .10, 'grain', 'multiply')]
    c = region(top, '#D3AC78', ops)
    d.push(f'clip-path="url(#{c})"')
    # Schlagschatten der Dinge auf dem Tisch
    for cx, cy, rx, ry, o in ((222, 836, 118, 14, .5), (368, 838, 62, 8, .5), (620, 846, 240, 8, .42), (985, 829, 130, 9, .42)):
        d.add(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="#8A5F38" opacity="{o}" filter="url(#b2)" style="mix-blend-mode:multiply"/>')
    # Dielenfugen und Maserung
    for pts, w in (([(96, 812), (300, 813), (700, 811), (1124, 812)], 1.0), ([(74, 833), (420, 835), (800, 833), (1146, 834)], 1.1)):
        d.ink(curve(pts), w, '#8C6238', .55, var=.5, seed=int(w*70))
    rng = random.Random(8)
    for i in range(26):
        x = rng.uniform(80, 1090); y = rng.uniform(801, 857); l = rng.uniform(26, 90)
        d.ink(curve([(x, y), (x+l*.35, y+rng.uniform(-1.2, 1.2)), (x+l, y+rng.uniform(-.6, .6))]), rng.uniform(.7, 1.2), '#A1743F', .5, tin=l*.4, tout=l*.4, seed=i)
    d.pop()
    d.ink(curve([(112, 796), (600, 796), (1108, 796)], step=4), 1.8, seed=2)
    d.ink(curve([(112, 796), (46, 861)]), 2.0, seed=3); d.ink(curve([(1108, 796), (1174, 861)]), 2.0, seed=4)
    d.ink(curve([(30, 861), (600, 861.3), (1176, 861)], step=4), 2.4, var=.1, seed=6)

# ------------------------------------------------------------------ Obst
def grape(x, y, r, seed, ry=None):
    ry = ry or r; s = circle(x, y, r, ry)
    g = d.rad(x - r*.3, y - ry*.35, r*1.45, [(0, '#B0606A', 1), (.45, '#8C3E4B', 1), (.85, '#6B2836', 1), (1, '#5A1F2C', 1)])
    d.fill(D(s), g)
    d.add(f'<path d="M{f(x+r*.1)} {f(y+ry*.74)}Q{f(x+r*.66)} {f(y+ry*.6)} {f(x+r*.74)} {f(y-ry*.02)}" stroke="#C98088" stroke-width="{f(r*.16)}" opacity=".45" fill="none" stroke-linecap="round" filter="url(#b1)"/>')
    d.add(f'<ellipse cx="{f(x-r*.36)}" cy="{f(y-ry*.38)}" rx="{f(r*.17)}" ry="{f(ry*.29)}" fill="#FBE3DC" opacity=".92" transform="rotate(28 {f(x-r*.36)} {f(y-ry*.38)})"/>')
    d.ink(s, 2.3, closed=True, seed=seed, press=.22)
def stem(pts, w=5.4, tip=1.25):
    a, l, r = ribbon(pts, [w*tip, w, w*.92, w*1.1])
    region(a, '#7D6A52', [(l + [(x+1.7, y) for x, y in l[::-1]], '#4F4030', .7, None)])
    d.ink(a, 1.8, closed=True, seed=int(pts[0][0]))
def pear(shape, spots, hl, seed, stemp):
    s = curve(shape, True); xs = [p[0] for p in s]; ys = [p[1] for p in s]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); w = x1-x0; h = y1-y0
    c = region(s, '#D9B64B', [(D(circle(x0+w*.93, y0+h*.62, w*.36, h*.62)), '#A97B26', .55, 'b8', 'multiply'), (D(circle(x0+w*.3, y0+h*.45, w*.26, h*.34)), '#F3DE84', .8, 'b8'),
                              (s, '#B4872A', .35, 'mott2', 'multiply'), (D(circle(x0+w*.62, y1, w*.7, h*.13)), '#8C6322', .5, 'b5', 'multiply')])
    rng = random.Random(seed); d.push(f'clip-path="url(#{c})"')
    for _ in range(spots):
        x = x0 + w*rng.betavariate(2.2, 1.8); y = y0 + h*rng.uniform(.12, .95); r = rng.uniform(.5, 1.25)
        d.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="#7C5418" opacity="{f(rng.uniform(.45,.85))}"/>')
    d.pop()
    d.fill(D(curve(hl, True)), '#FFF3C4', .85, 'filter="url(#b1)"')
    d.ink(s, 2.4, closed=True, seed=seed, press=.22); stem(stemp)
def apple(shape, cx, cy, seed, greenish, dimple, stemp, hl):
    s = curve(shape, True); xs = [p[0] for p in s]; ys = [p[1] for p in s]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); w = x1-x0; h = y1-y0
    c = region(s, '#B9483B', [(D(circle(x0+w*greenish, y0+h*.38, w*.2, h*.5, .25)), '#C6BC63', .95, 'b8'), (D(circle(x0+w*.12, y0+h*.32, w*.16, h*.36)), '#C98A52', .6, 'b5'),
                              (D(circle(x1-w*.02, y0+h*.62, w*.3, h*.66)), '#7A231F', .55, 'b8', 'multiply'), (D(circle(cx, y0, w*.36, h*.12)), '#CDBB6A', .8, 'b5')])
    rng = random.Random(seed); d.push(f'clip-path="url(#{c})"')
    for i in range(54):   # Streifen vom Stielansatz nach unten
        a = rng.uniform(-1.0, 1.0); x = cx + a*w*.56; t0 = rng.uniform(.10, .55); t1 = t0 + rng.uniform(.18, .4)
        def P(t): return (cx + a*w*.56*math.sin(min(1, t*1.25)*math.pi/2)*(1 + .05*math.sin(t*3)), y0 + h*(.08 + .95*t))
        col = rng.choice(['#8E2C26', '#D9775A', '#E2A067', '#A6382E', '#D4C36F'])
        L = h*(t1-t0)
        d.ink(curve([P(t0), P((t0+t1)/2), P(t1)]), rng.uniform(.9, 2.2), col, round(rng.uniform(.25, .6), 2), tin=L*.4, tout=L*.5, seed=i)
    d.pop()
    d.fill(D(curve(hl, True)), '#FFF1DD', .92, 'filter="url(#b1)"')
    d.ink(s, 2.5, closed=True, seed=seed, press=.22)
    dd = curve(dimple); d.ink(dd, 2.0, tin=6, tout=8, seed=seed+1)
    stem(stemp)

def bowl():
    # Trauben und hintere Früchte
    for a, b in (((100, 676), (113, 700)), ((106, 684), (103, 690)), ((111, 684), (118, 690))):
        d.ink(curve([a, ((a[0]+b[0])/2+1, (a[1]+b[1])/2), b]), 4.2, INK); d.ink(curve([a, ((a[0]+b[0])/2+1, (a[1]+b[1])/2), b]), 1.8, '#8B775C')
    stem([(89, 675.5), (98, 675), (106, 670.5), (113, 664.5)], 4.6)
    pear([(130, 700), (131, 684), (130, 668), (131, 654), (136, 645), (143, 641), (152, 641.5), (160, 646), (168, 653), (180, 662), (190, 676), (192, 700), (170, 720), (140, 716)], 34,
         [(136, 654), (139, 653), (140, 662), (138.5, 669), (136, 666)], 21, [(138.5, 626), (138, 634), (140, 641), (142, 645)])
    apple([(172, 682), (174, 670), (181, 661), (192, 655.5), (204, 655), (211, 657.5), (219, 655), (232, 656), (243, 663), (250, 674), (251, 690), (246, 708), (230, 722), (205, 726), (184, 716), (174, 700)], 210, 662, 31, .42,
          [(200, 661), (206, 664.5), (212, 664.5), (219, 661)], [(201, 641), (205, 648), (208, 655), (209.5, 663)], [(187, 667), (192, 665.5), (193, 670), (188, 675), (184.5, 674)])
    lf = curve([(212, 655, 1), (214, 647), (220, 640), (228, 636), (238, 633, 1), (237, 643), (232, 651), (224, 656)], True)
    region(lf, '#8FA06C', [(D(curve([(212, 655), (226, 646), (238, 633), (240, 660), (220, 664)], True)), '#5E7444', .6, None, 'multiply'), (lf, '#4F6638', .4, 'mott2', 'multiply')])
    d.ink(curve([(212, 655), (223, 646), (235, 636)]), 1.3, tout=8); 
    for t in (0.3, .5, .7): x, y = 212+23*t, 655-19*t; d.ink([(x, y), (x+1, y-5)], .8, op=.7); d.ink([(x, y), (x+6, y+.5)], .8, op=.7)
    d.ink(lf, 2.0, closed=True, seed=9)
    pear([(251, 677), (262, 671), (271, 661), (279, 654.5), (288, 653), (297, 656), (302, 664), (302.5, 676), (300.5, 690), (302, 706), (303, 722), (280, 734), (256, 728), (250, 700)], 46,
         [(271, 669), (277, 661), (281, 660), (279, 667), (273, 674)], 23, [(296, 639), (296.5, 646), (294.5, 653), (292, 658)])
    grape(122.5, 688, 9.6, 1); grape(97, 699, 11, 2); grape(113.5, 706, 11, 3)
    apple([(116, 712), (119, 700), (127, 690), (139, 683), (152, 680.5), (166, 681), (180, 687), (191, 698), (198, 712), (200, 727), (196, 742), (186, 756), (160, 760), (130, 757), (119, 740), (115.5, 725)], 149, 697, 33, .4,
          [(137, 699), (143, 701.5), (151, 700.5), (158, 695)], [(147.5, 673), (146, 682), (148, 690), (150.5, 699)], [(131, 704), (135, 703.5), (134, 711), (130, 717), (127.5, 714)])
    pear([(201, 713), (212, 708), (220, 701), (227, 694), (236, 690.5), (245, 693), (252, 701), (258, 714), (262, 730), (258, 750), (230, 760), (205, 756), (199, 738)], 40,
         [(217, 711), (225, 702), (230, 701), (227, 708), (220, 716)], 25, [(241, 684.5), (240, 689), (238.5, 693), (238.5, 696)])
    grape(87, 718, 11.4, 4); grape(105, 724.5, 10.5, 5, 11)
    # Schale
    rim_y = lambda x: 747 - 21*(((x-199)/118)**2) ** 1.0
    body = curve([(82.5, 727, 1), (81.5, 740), (85, 757), (93, 777), (106, 796), (122, 811), (142, 823), (168, 830), (199, 832.5), (230, 830.5), (256, 823), (277, 810), (294, 793), (307, 771), (314, 748), (316, 734), (313.5, 723.5, 1),
                  (300, 734), (270, 743), (235, 746.5), (199, 747), (160, 744.5), (125, 739.5), (98, 733.5)], True)
    foot = curve([(142, 820, 1), (142.5, 829), (150, 836), (170, 841), (199, 843), (228, 841.5), (247, 837), (254, 830), (255, 820, 1)], False) + [(199, 830)]
    region(foot, '#D9C6A8', [(rect(140, 818, 120, 14), '#8F7657', .6, 'b2', 'multiply'), (rect(205, 818, 60, 30), '#8F7657', .5, 'b3', 'multiply')])
    d.ink(foot[:-1], 2.3, seed=41)
    def band(y0, y1, k=1.0):   # Streifen folgen der Wölbung
        a = [(x, y0 + 17*k*(1-((x-199)/118)**2)) for x in range(76, 326, 6)]; b = [(x, y1 + 17*k*(1-((x-199)/118)**2)) for x in range(76, 326, 6)]
        return a + b[::-1]
    shadow = curve([(262, 744), (257, 768), (243, 789), (222, 805), (194, 815), (166, 818), (140, 815), (150, 850), (330, 850), (330, 720), (290, 730)], True)
    c = region(body, '#EADBBE', [(band(735, 746), '#DDAE8E', .75, None), (band(761, 772), '#DDAE8E', .85, None), (band(760, 761.6), '#A9745B', .4, None), (band(771, 772.6), '#A9745B', .35, None),
                                 (shadow, '#A98E6D', .55, None, 'multiply'), (rect(80, 800, 240, 40), '#8F7657', .4, 'b8', 'multiply'), (body, '#8C6F4C', .16, 'grain', 'multiply'), (body, '#B79A74', .3, 'mott2', 'multiply'),
                                 (curve([(96, 748), (100, 752), (109, 772), (124, 793), (139, 808), (132, 806), (112, 788), (99, 766)], True), '#FFFBEF', .8, 'b1')])
    lip = curve([(82.5, 727, 1), (98, 733.5), (125, 739.5), (160, 744.5), (199, 747), (235, 746.5), (270, 743), (300, 734), (313.5, 723.5, 1), (315, 731), (302, 741), (272, 750), (235, 754), (199, 754.5), (160, 752), (122, 746), (92, 738)], True)
    d.fill(D(lip), '#F3E8D0')
    for pts in ([(84, 733), (92, 739), (112, 745)], [(119, 747), (132, 749.5), (146, 751)], [(163, 753), (184, 754.5), (204, 754)], [(226, 753.6), (244, 752), (262, 749)], [(302, 741), (310, 736), (315, 729)]):
        d.ink(curve(pts), 1.5, tin=6, tout=8, seed=int(pts[0][0]))
    d.ink(curve([(82.5, 727), (98, 733.5), (125, 739.5), (160, 744.5), (199, 747), (235, 746.5), (270, 743), (300, 734), (313.5, 723.5)]), 2.3, seed=44)
    d.ink(body[:body.index(min(body, key=lambda p: abs(p[0]-313.5)+abs(p[1]-723.5)))+1], 2.7, seed=43, press=.2)
    for x, y, r, q in ((265, 706, 10, 9.6), (284, 716.5, 10, 9.6), (303, 721, 9, 9.4), (265.5, 731, 10.4, 11), (294.5, 737, 9.6, 10.4), (275, 749.5, 9.6, 10.8), (291.5, 762, 10, 11.4)): grape(x, y, r, int(x), q)

def plant():
    st = [(348.5, 776), (348.5, 762), (349, 748), (349.5, 736)]
    def leaf(pts, vein, tone, seed, sh):
        s = curve(pts, True)
        region(s, tone, [(sh, '#3F5E3C', .5, None, 'multiply'), (s, '#4C6B45', .35, 'mott2', 'multiply'), (D(circle(pts[2][0], pts[2][1]+6, 9, 6)), '#B4C796', .55, 'b3')])
        d.ink(curve(vein), 1.7, tout=12, seed=seed)
        d.ink(s, 2.2, closed=True, seed=seed, press=.2)
    leaf([(348, 752, 1), (337, 746), (331.5, 736), (333, 726), (340, 720), (348.5, 713, 1), (357, 719), (364.5, 727), (366, 738), (360, 747)], [(349, 750), (349, 738), (348.6, 724)], '#86A273', 1, curve([(349, 712), (349, 755), (370, 755), (372, 712)]))
    leaf([(346, 763, 1), (334, 766), (322, 764), (312, 757), (309.5, 750), (316, 743.5), (328, 740), (339, 745), (346, 755)], [(346, 761), (336, 754), (320, 751.5)], '#7E9B6C', 2, curve([(346, 760), (334, 756), (310, 752), (308, 772), (346, 772)], True))
    leaf([(352, 762, 1), (363, 763.5), (376, 762), (386, 754), (388, 746), (381, 740), (369, 738), (359, 743), (352, 754)], [(352, 760), (360, 752.5), (374, 749)], '#8AA776', 3, curve([(352, 760), (366, 754), (390, 750), (390, 770), (352, 770)], True))
    a, l, r = ribbon(st, [6.4, 5.6, 5, 2.5]); d.fill(D(a), '#5C7A50'); d.ink(l, 1.8, seed=4); d.ink(r, 1.8, seed=5)
    pot = curve([(313, 786, 1), (319, 835.5, 1), (349, 837), (380, 835.5, 1), (385.5, 786, 1)], True)
    region(pot, '#CF6F4C', [(curve([(372, 786), (368, 806), (356, 824), (338, 838), (392, 842), (392, 784)], True), '#9A4630', .5, None, 'multiply'), (rect(308, 784, 84, 9), '#8C3E2A', .5, 'b2', 'multiply'),
                            (curve([(319, 795), (324, 795), (327, 822), (323, 822)], True), '#F2A680', .7, 'b1'), (pot, '#8C3E2A', .28, 'grain', 'multiply'), (pot, '#E08C66', .4, 'mott2')])
    d.ink(pot, 2.4, closed=True, seed=51, press=.2)
    rim = curve([(308, 772.5, 1), (349, 774), (390, 772.5, 1), (389, 785.5, 1), (349, 787.5), (309, 785.5, 1)], True)
    region(rim, '#D67B57', [(curve([(374, 770), (370, 790), (394, 790), (394, 770)], True), '#9A4630', .5, None, 'multiply'), (rim, '#F0B08C', .55, 'grain'), (rect(308, 772, 90, 3.4), '#F2AE8A', .6, 'b1')])
    d.ink(rim, 2.4, closed=True, seed=52, press=.2)

# ------------------------------------------------------------------ Brett
def board():
    top = [(412, 803.5), (785, 803.5)] + curve([(789, 804), (792, 806.5), (805, 825), (806, 828.5), (802, 830.5)]) + curve([(395, 830.5), (391, 828.5), (392, 825), (405, 806.5), (408, 804)])
    top = resample(top + [top[0]], 700)[:-1]
    front = [(391.4, 829), (805.6, 829)] + curve([(806, 838), (805, 841.5), (800, 843)]) + curve([(397, 843), (392, 841.5), (391, 838)]); front = resample(front + [front[0]], 700)[:-1]
    region(front, '#C08F57', [(front, '#8C5F33', .6, 'wood', 'multiply'), (rect(388, 837, 422, 8), '#7A4F2A', .4, 'b2', 'multiply')])
    d.ink(front, 2.2, closed=True, seed=61)
    region(top, '#E4C28D', [(top, '#C4935A', .6, 'wood', 'multiply'), (top, '#FBE6BE', .6, 'mott2'), (rect(585, 800, 175, 12), '#9C6B3D', .45, 'b3', 'multiply')])
    rng = random.Random(4)
    for i in range(16):
        x = rng.uniform(410, 740); y = rng.uniform(807, 827); l = rng.uniform(30, 90)
        d.ink(curve([(x, y), (x+l*.5, y+rng.uniform(-1, 1)), (min(796, x+l), y+rng.uniform(-.5, .5))]), rng.uniform(.6, 1.1), '#A9773F', .5, tin=l*.4, tout=l*.4, seed=i)
    g = curve([(421, 808, 1), (776, 808), (784, 811), (792, 822), (787, 825.4), (411, 825.4), (405, 822), (412, 811)], True)
    d.ink(g, 1.2, '#A06F3B', .7, closed=True, seed=7)
    d.ink(top, 2.2, closed=True, seed=62)

# ------------------------------------------------------------------ Kochbuch auf dem Ständer
def book():
    for a, b in (((878, 790), (850, 827)), ((1046, 790), (1074, 827))):
        dx = 5.2
        s = [(a[0]-dx, a[1]), (a[0]+dx, a[1]), (b[0]+dx, b[1]), (b[0]-dx, b[1])]
        region(s, '#9C6B45', [([(a[0]+1, a[1]), (a[0]+dx, a[1]), (b[0]+dx, b[1]), (b[0]+1, b[1])], '#5F3B22', .5, None, 'multiply')]); d.ink(s, 2.0, closed=True, seed=int(a[0]))
    cover = curve([(806, 668, 1), (830, 659), (862, 655), (900, 656.5), (935, 662), (962, 671, 1), (989, 662), (1024, 656.5), (1062, 655), (1094, 659), (1118, 668, 1), (1123, 786, 1), (1092, 780), (1056, 778), (1020, 780), (986, 785), (962, 793, 1), (938, 785), (904, 780), (868, 778), (832, 780), (801, 786, 1)], True)
    region(cover, '#C4473A', [(cover, '#8E2A22', .45, 'mott2', 'multiply'), (rect(1096, 650, 40, 150), '#7D211B', .45, 'b5', 'multiply'), (rect(796, 774, 334, 20), '#7D211B', .45, 'b3', 'multiply'),
                              (curve([(806, 668), (830, 659), (862, 655), (900, 656.5), (935, 662), (962, 671), (935, 665), (900, 660), (862, 659), (830, 663)], True), '#EE8A74', .75, 'b1'),
                              (curve([(962, 671), (989, 662), (1024, 656.5), (1062, 655), (1094, 659), (1118, 668), (1094, 663), (1062, 659), (1024, 660), (989, 665)], True), '#EE8A74', .75, 'b1')])
    d.ink(cover, 2.5, closed=True, seed=71, press=.2)
    L = lambda o: curve([(818+o, 676+o*.4, 1), (842, 669.5+o*.3), (872, 667+o*.2), (908, 669+o*.1), (938, 675), (961, 685, 1), (961, 783, 1), (938, 775-o*.3), (906, 770-o*.4), (870, 768-o*.4), (840, 769.5-o*.5), (814+o, 774-o*.6, 1)], True)
    R = lambda o: [(1924-x, y) for x, y in L(o)]
    for P, sgn in ((L, 1), (R, -1)):
        for o, col in ((0, '#E9DCC0'), (3, '#F4EAD3'), (6, '#FFFAEE')):
            s = P(o); d.fill(D(s), col)
            d.ink(s, 1.7 if o == 0 else .9, INK if o == 0 else '#A08E70', 1 if o == 0 else .8, closed=True, seed=72+o)
        s = P(6); xs = 961 if sgn > 0 else 963
        g = d.lin(xs, 0, xs - sgn*44, 0, [(0, '#A8977A', .85), (.25, '#CDBFA2', .6), (1, '#FFFAEE', 0)])
        c = d.clip(D(s)); d.push(f'clip-path="url(#{c})"'); d.fill(rect(min(xs, xs-sgn*46), 660, 46, 130), g); d.fill(D(s), '#B9A27C', .16, 'filter="url(#grain)"'); d.pop()
    d.ink(curve([(962, 672), (961.4, 730), (962, 792)]), 2.4, seed=77)
    # linke Seite: das Rezeptbild, eine dampfende Schüssel im rosa Kreis
    d.fill(D(circle(899, 695, 20.8, 20.4)), '#F3CFC0'); d.fill(D(circle(899, 695, 20.8, 20.4)), '#E7AF9A', .5, 'filter="url(#mott2)"')
    d.push('transform="translate(173.3 116.6) scale(.82)"')
    sch = curve([(868, 706, 1), (871, 716), (878, 722.5), (892, 722.5), (899, 716), (902, 706, 1), (885, 708.5)], True)
    region(sch, '#C4473A', [(curve([(893, 700), (892, 716), (884, 726), (906, 726), (906, 700)], True), '#8E2A22', .5, None, 'multiply')]); d.ink(sch, 1.5, closed=True, seed=3)
    d.fill(D(circle(885, 706, 17, 3.4)), '#F6E2B8'); d.ink(circle(885, 706, 17, 3.4), 1.3, closed=True, seed=4)
    for x, k in ((878, 1), (885, -1), (892, 1)): d.ink(curve([(x, 701), (x+2.2*k, 697), (x-1.6*k, 692.5), (x+.8*k, 688)]), 1.3, '#8E5548', .8, tin=3, tout=4, seed=x)
    d.pop()
    d.ink(curve([(925, 693), (936, 695.5), (948, 699)]), 2.0, '#C4473A', .9, tin=2, tout=3)
    for y, w in ((710, 28), (718, 24), (726, 27)): d.ink(curve([(926, y-5), (926+w*.45, y-3.2), (926+w*.9, y-.4)]), 1.7, '#B5A78E', .95, tin=3, tout=4, seed=y)
    # rechte Seite: Rezepttext
    d.ink(curve([(985, 698), (1005, 692), (1026, 689.5)]), 2.8, '#C4473A', .9, tin=3, tout=5, seed=1)
    rng = random.Random(2)
    for i, w in enumerate((92, 86, 95, 70, 80, 46)):
        y = 711 + i*9.6; pts = [(985 + w*t, y - 9.5*math.sin(t*w/95*1.45) + rng.uniform(-.5, .5)) for t in (0, .2, .4, .6, .8, 1)]
        d.ink(curve(pts), 1.8, '#B5A78E', .95, tin=3, tout=5, seed=i)
    heart(1084, 753, 8.4)
    # Leiste des Ständers
    led = curve([(836, 786, 1), (962, 794.5), (1088, 786, 1), (1088, 793.5, 1), (962, 802), (836, 793.5, 1)], True)
    region(led, '#A9774D', [(rect(830, 793, 270, 12), '#5F3B22', .45, 'b2', 'multiply'), (led, '#6F4426', .4, 'wood', 'multiply')]); d.ink(led, 2.1, closed=True, seed=78)

def heart(x, y, r, ink=1.3, col='#C93F33'):
    s = curve([(x, y-r*.45, 1), (x+r*.38, y-r*.92), (x+r*.92, y-r*.78), (x+r*1.05, y-r*.2), (x+r*.62, y+r*.45), (x, y+r*1.08, 1), (x-r*.62, y+r*.45), (x-r*1.05, y-r*.2), (x-r*.92, y-r*.78), (x-r*.38, y-r*.92)], True)
    region(s, col, [(curve([(x+r*.75, y-r), (x+r*.5, y), (x-r*.2, y+r*.9), (x+r*.4, y+r*1.4), (x+r*1.4, y)], True), '#8E1F1A', .5, None, 'multiply'), (D(circle(x-r*.45, y-r*.42, r*.2, r*.13, -.6)), '#FBD5C8', .85, None)])
    if ink: d.ink(s, ink, '#5C1A14', closed=True, seed=int(x))

exec(open('vicky.py').read())

if __name__ == '__main__':
    out = sys.argv[1]; sc = float(sys.argv[2]) if len(sys.argv) > 2 else 1; bg = None if len(sys.argv) > 4 else '#F7F0DC'
    if len(sys.argv) > 3:
        doc.vb = tuple(float(v) for v in sys.argv[3].split(','))
    compose()
    open(out, 'w').write(d.svg(round(doc.vb[2]*sc), round(doc.vb[3]*sc), bg))
