"""Zerlegt Vicky am Tresen in Ebenen und packt sie in ein Bild (Atlas): src/vickyArt.ts, dazu das Standbild src/vickyStill.ts.

Aufruf im Ordner tools/vicky:  NODE_PATH=$(npm root -g) python3 layers.py ../../src
Braucht: Python mit Pillow, Node mit Playwright (Chromium).
"""
import sys, json, os, subprocess, base64, io, math
from PIL import Image
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
src = open('scene.py').read().split("if __name__ == '__main__':")[0]
G = {'__name__': 'scene', 'sys': sys}
exec(compile(src, 'scene.py', 'exec'), G); G['BASE'] = list(G['d'].defs)
exec(compile(open('anim.py').read(), 'anim.py', 'exec'), G)
SC = 1.8; SC_MOVE = 1.35                    # Pixel je Bildeinheit im Atlas; der Arm unterwegs braucht weniger
VB = (25, 165, 1155, 707)
TF = G['VICKY_TF']; HTF = 'transform="translate(0 8)"'
def T(x, y): return ((x-675)*1.07+656, (y-797)*1.07+797)
TMP = '/tmp/vicky-ebenen'; os.makedirs(TMP, exist_ok=True)
jobs = []
def sprite(name, fn, box, tf='', head=False, sc=SC, post=None):
    """box in Bildeinheiten (x0, y0, x1, y1); wird auf ganze Pixel gelegt und später beschnitten"""
    x0, y0 = math.floor(box[0]*sc), math.floor(box[1]*sc); x1, y1 = math.ceil(box[2]*sc), math.ceil(box[3]*sc)
    doc = G['Doc']((x0/sc, y0/sc, (x1-x0)/sc, (y1-y0)/sc)); doc.defs = list(G['BASE']); G['d'] = doc
    if tf or head: doc.push(TF)
    if head: doc.push(HTF)
    r = fn()
    if head: doc.pop()
    if tf or head: doc.pop()
    p = f'{TMP}/{name}'; open(p + '.svg', 'w').write(doc.svg(x1-x0, y1-y0)); jobs.append(dict(name=name, x0=x0, y0=y0, sc=sc, post=post)); return r
def L(*b): a, c = T(b[0], b[1]), T(b[2], b[3]); return (*a, *c)     # Kasten in Vickys Koordinaten
g = G
# ---- Grundbild: alles, was steht
def plate(): g['arch'](); g['table'](); g['bowl'](); g['board'](); g['book']()
PSC = 1.4
sprite('plate', plate, (VB[0], VB[1], VB[0]+VB[2], VB[1]+VB[3]), sc=PSC)
# ---- Kleines
for i, s in enumerate(((216, 380, 13.5), (964, 312, 11), (992, 473, 7))): sprite(f'star{i}', lambda s=s: g['star'](*s), (s[0]-18, s[1]-18, s[0]+18, s[1]+18))
sprite('plant', g['plant'], (295, 700, 405, 850))
g['cloud_part'] = None
for p in ('puff', 'dot1', 'dot2', 'heart'): sprite('c_' + p, lambda p=p: g['cloud'](p), (400, 340, 600, 480))
# ---- Figur
sprite('neck', lambda: (g['neck'](), g['necklace']()), L(615, 466, 735, 606), TF)
def cut(im, x0, y0, sc):   # der Körper endet genau an der Tischkante
    y = round(795.4*sc) - y0; im.paste((0, 0, 0, 0), (0, y, im.width, im.height)); return im
sprite('torso', g['torso'], L(580, 500, 770, 800), TF, post=cut)
for i in (0, 1): sprite(f'ear{i}', lambda i=i: g['ear'](i), L(596, 380, 760, 460), head=True)
sprite('hoop0', lambda: g['hoop'](617, 434, 1), L(600, 425, 636, 470), head=True); sprite('hoop1', lambda: g['hoop'](734, 445, 2), L(716, 436, 754, 482), head=True)
sprite('bun', g['head_back'], L(630, 250, 762, 340), head=True)
sprite('face', lambda: (g['face_base'](), g['freckles']()), L(615, 330, 742, 500), head=True)
E = g['EYES']; LIDS = [0, .17, .34, .5, .66, .83, 1]
for i, e in enumerate(E):
    b = L(e[0]-22, e[1]-18, e[0]+22, e[1]+16)
    sprite(f'ball{i}', lambda e=e: g['eye_ball'](e), b, head=True); sprite(f'iris{i}', lambda e=e: g['eye_iris'](e), b, head=True); sprite(f'glint{i}', lambda e=e: g['eye_glint'](e), b, head=True)
    for j, c in enumerate(LIDS): sprite(f'lid{i}_{j}', lambda e=e, c=c: g['eye_lid'](e, c), b, head=True)
    sprite(f'brow{i}', lambda i=i: g['brows'](i), L(620, 372, 735, 405), head=True)
sprite('nose', g['nose'], L(655, 395, 695, 445), head=True)
OP = [0, .08, .19, .31, .44, .58, .72, .86, 1]; MOUTHS = []
def m(o, r, k): MOUTHS.append((o, r, k)); sprite(f'm{len(MOUTHS)-1}', lambda: g['mouth_at'](o, r, k), L(640, 438, 708, 480), head=True)
for k in (0, .25, .5, .75, 1): m(0, 0, k)
for r in (0, .5, 1):
    for k in ((0, 1) if r < 1 else (0,)):
        for o in OP:
            if not (o == 0 and r == 0): m(o, r, k)
sprite('cap', g['hair_cap'], L(596, 300, 766, 416), head=True)
sprite('lockL', g['lock_left'], L(582, 336, 690, 512), head=True); sprite('lockR', g['lock_right'], L(690, 336, 772, 516), head=True)
sprite('armB', lambda: (g['arm_book'](), g['armhole'](1), g['hand_book'](), g['cuff']((865, 715), (857, 738.5), 13, 184)), L(710, 525, 965, 800), TF)
# ---- Trinkarm: Heben in Schritten, dann Kippen
NS, NT = 22, 6; ARM = []
for i in range(NS + NT):
    s, t = (i/(NS-1), 0) if i < NS else (1, (i-NS+1)/NT)
    for n, part in (('up', 'back'), ('arm', 'front')): P = sprite(f'{n}{i}', lambda s=s, t=t, part=part: g['full_arm'](s, t, part), L(470, 420, 750, 770), TF, sc=SC if i == 0 else SC_MOVE)
    ARM.append((s + t, *T(*P['M']), *T(*P['E']), *T(*P['W']), P['r']))
# ------------------------------------------------------------------ zeichnen lassen
json.dump([j['name'] for j in jobs], open(TMP + '/jobs.json', 'w'))
subprocess.run(['node', 'renderall.js', TMP], check=True)
def grab(j):
    im = Image.open(f"{TMP}/{j['name']}.png").convert('RGBA')
    return j['post'](im, j['x0'], j['y0'], j['sc']) if j['post'] else im
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=92, method=6); return b.getvalue()
pl = grab(jobs[0]); plate_b = webp(pl, 88)
items = []
for j in jobs[1:]:
    im = grab(j); bb = im.getchannel('A').point(lambda v: 255 if v > 2 else 0).getbbox()
    if j['name'].startswith('ball'): bb = (0, 0, im.width, im.height)     # Maske für die Iris: braucht durchsichtigen Rand
    bb = (max(0, bb[0]-1), max(0, bb[1]-1), min(im.width, bb[2]+1), min(im.height, bb[3]+1)); items.append((j['name'], im.crop(bb), (j['x0']+bb[0])/j['sc'], (j['y0']+bb[1])/j['sc'], j['sc']))
# weicher Dampfstreifen und ein weißer Punkt (für Teile ohne Maske)
st = Image.new('RGBA', (32, 128)); px = st.load()
for y in range(128):
    v = min(1, (127-y)/18) * min(1, y/52); v = v*v*(3-2*v)
    for x in range(32): u = (x-15.5)/15.5; px[x, y] = (255, 248, 238, round(255*v*max(0, 1-u*u)**2.2))
items.append(('steam', st, 0, 0, 1)); items.append(('white', Image.new('RGBA', (6, 6), (255, 255, 255, 255)), 0, 0, 1))
# packen: Skyline, hohe Teile zuerst
W = 3072; PAD = 6; sky = [(0, 0, W)]; H = 0; pos = {}
for name, im, x, y, sc in sorted(items, key=lambda i: (-i[1].height, -i[1].width)):
    w, h = im.width+PAD, im.height+PAD; best = None
    for i in range(len(sky)):
        x0 = sky[i][0]
        if x0 + w > W: break
        k = i; top = 0; left = w
        while left > 0: top = max(top, sky[k][1]); left -= sky[k][2] - (0 if k > i else 0); k += 1
        if best is None or top < best[0]: best = (top, i, x0)
    top, i, x0 = best; pos[name] = (x0, top); H = max(H, top + h); new = []; x1 = x0 + w
    for a, b, c in sky:
        if a + c <= x0 or a >= x1: new.append((a, b, c)); continue
        if a < x0: new.append((a, b, x0-a))
        if a + c > x1: new.append((x1, b, a+c-x1))
    new.append((x0, top+h, w)); new.sort(); sky = []
    for s in new:
        if sky and sky[-1][1] == s[1] and sky[-1][0]+sky[-1][2] == s[0]: sky[-1] = (sky[-1][0], s[1], sky[-1][2]+s[2])
        else: sky.append(s)
atlas = Image.new('RGBA', (W, H)); SP = {}
for name, im, x, y, sc in items: atlas.paste(im, pos[name]); SP[name] = [pos[name][0], pos[name][1], im.width, im.height, round(x, 2), round(y, 2), sc]
atlas_b = webp(atlas, 86); atlas.save(TMP + '/atlas.png'); pl.save(TMP + '/plate.png')
u = lambda b: 'data:image/webp;base64,' + base64.b64encode(b).decode()
os.makedirs(OUT, exist_ok=True)
js = lambda o: json.dumps(o, separators=(',', ':'))
open(f'{OUT}/vickyArt.ts', 'w').write(f'''// Erzeugt mit tools/vicky/layers.py – nicht von Hand ändern.
/** Grundbild ohne Vicky: Bogen, Tisch, Schale, Brett, Kochbuch. */
export const PLATE = '{u(plate_b)}';
/** Alle beweglichen Teile in einem Bild. */
export const ATLAS = '{u(atlas_b)}';
export const ATLAS_W = {W};
export const ATLAS_H = {H};
/** Teil: [x, y, Breite, Höhe im Atlas, x, y im Bild, Pixel im Atlas je Bildeinheit] */
export const SPRITES: Record<string, number[]> = {js(SP)};
/** Haltungen des Trinkarms: [Fortschritt (0 Ruhe, 1 am Mund, 2 gekippt), Becherrand x, y, Ellbogen x, y, Handgelenk x, y, Neigung des Bechers] */
export const ARM: number[][] = {js([[round(v, 3) for v in a] for a in ARM])};
/** Mundformen: [offen, rund, Lächeln] */
export const MOUTHS: number[][] = {js(MOUTHS)};
/** Lidstellungen von offen bis zu. */
export const LIDS: number[] = {js(LIDS)};
''')
# ---- dasselbe Bild am Stück, für die iPhone-App ohne Browser
subprocess.run([sys.executable, 'scene.py', TMP + '/still.svg', '1.2'], check=True); subprocess.run(['node', 'render.js', TMP + '/still.svg', TMP + '/still.png', '1'], check=True)
still_b = webp(Image.open(TMP + '/still.png').convert('RGB'), 86)
open(f'{OUT}/vickyStill.ts', 'w').write(f'''// Erzeugt mit tools/vicky/layers.py – nicht von Hand ändern.
/** Vicky am Tresen als Standbild. */
export const STILL = '{u(still_b)}';
''')
print('Standbild', len(still_b)//1024, 'KB')
print('Atlas', W, 'x', H, len(atlas_b)//1024, 'KB; Grundbild', len(plate_b)//1024, 'KB;', len(items), 'Teile')
