"""Zerlegt Vicky am Tresen in Ebenen und packt sie in ein Bild (Atlas): src/vickyArt.ts, dazu das Standbild src/vickyStill.ts.

Aufruf im Ordner tools/vicky:  NODE_PATH=$(npm root -g) python3 layers.py ../../src
"""
import sys, os, subprocess
from PIL import Image
from ebenen import Ebenen, L, SC, T, js, uri, webp
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
src = open('scene.py').read().split("if __name__ == '__main__':")[0]
G = {'__name__': 'scene', 'sys': sys}
exec(compile(src, 'scene.py', 'exec'), G); G['BASE'] = list(G['d'].defs)
exec(compile(open('anim.py').read(), 'anim.py', 'exec'), G)
SC_MOVE = 1.35                              # der Arm unterwegs braucht weniger Pixel
VB = (25, 165, 1155, 707)
TMP = '/tmp/vicky-ebenen'; E = Ebenen(G, TMP); sprite = E.sprite; g = G
# ---- Grundbild: alles, was steht
def plate(): g['arch'](); g['table'](); g['bowl'](); g['board'](); g['book']()
sprite('plate', plate, (VB[0], VB[1], VB[0]+VB[2], VB[1]+VB[3]), sc=1.4)
# ---- Kleines
for i, s in enumerate(((216, 380, 13.5), (964, 312, 11), (992, 473, 7))): sprite(f'star{i}', lambda s=s: g['star'](*s), (s[0]-18, s[1]-18, s[0]+18, s[1]+18))
sprite('plant', g['plant'], (295, 700, 405, 850))
for p in ('puff', 'dot1', 'dot2', 'heart'): sprite('c_' + p, lambda p=p: g['cloud'](p), (400, 340, 600, 480))
# ---- Figur
E.figure()
LIDS = [0, .17, .34, .5, .66, .83, 1]
for i, e in enumerate(g['EYES']):
    b = L(e[0]-22, e[1]-18, e[0]+22, e[1]+16)
    sprite(f'ball{i}', lambda e=e: g['eye_ball'](e), b, head=True); sprite(f'iris{i}', lambda e=e: g['eye_iris'](e), b, head=True); sprite(f'glint{i}', lambda e=e: g['eye_glint'](e), b, head=True)
    for j, c in enumerate(LIDS): sprite(f'lid{i}_{j}', lambda e=e, c=c: g['eye_lid'](e, c), b, head=True)
OP = [0, .08, .19, .31, .44, .58, .72, .86, 1]; MOUTHS = []
def m(o, r, k): MOUTHS.append((o, r, k)); sprite(f'm{len(MOUTHS)-1}', lambda: g['mouth_at'](o, r, k), L(640, 438, 708, 480), head=True)
for k in (0, .25, .5, .75, 1): m(0, 0, k)
for r in (0, .5, 1):
    for k in ((0, 1) if r < 1 else (0,)):
        for o in OP:
            if not (o == 0 and r == 0): m(o, r, k)
sprite('armB', lambda: (g['arm_book'](), g['armhole'](1), g['hand_book'](), g['cuff']((865, 715), (857, 738.5), 13, 184)), L(710, 525, 965, 800), True)
# ---- Trinkarm: Heben in Schritten, dann Kippen
NS, NT = 22, 6; ARM = []
for i in range(NS + NT):
    s, t = (i/(NS-1), 0) if i < NS else (1, (i-NS+1)/NT)
    for n, part in (('up', 'back'), ('arm', 'front')): P = sprite(f'{n}{i}', lambda s=s, t=t, part=part: g['full_arm'](s, t, part), L(470, 420, 750, 770), True, sc=SC if i == 0 else SC_MOVE)
    ARM.append((s + t, *T(*P['M']), *T(*P['E']), *T(*P['W']), P['r']))
# ------------------------------------------------------------------ zeichnen lassen und packen
E.render()
# weicher Dampfstreifen
st = Image.new('RGBA', (32, 128)); px = st.load()
for y in range(128):
    v = min(1, (127-y)/18) * min(1, y/52); v = v*v*(3-2*v)
    for x in range(32): u = (x-15.5)/15.5; px[x, y] = (255, 248, 238, round(255*v*max(0, 1-u*u)**2.2))
pl, atlas, SP = E.pack(extra=[('steam', st)]); plate_b, atlas_b = webp(pl, 88), webp(atlas, 86); W, H = atlas.size
os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/vickyArt.ts', 'w').write(f'''// Erzeugt mit tools/vicky/layers.py – nicht von Hand ändern.
/** Grundbild ohne Vicky: Bogen, Tisch, Schale, Brett, Kochbuch. */
export const PLATE = '{uri(plate_b)}';
/** Alle beweglichen Teile in einem Bild. */
export const ATLAS = '{uri(atlas_b)}';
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
export const STILL = '{uri(still_b)}';
''')
print('Standbild', len(still_b)//1024, 'KB')
print('Atlas', W, 'x', H, len(atlas_b)//1024, 'KB; Grundbild', len(plate_b)//1024, 'KB;', len(SP), 'Teile')
