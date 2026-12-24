"""Zerlegt Vicky beim Schneiden in Ebenen: src/cuttingArt.ts, dazu das Standbild src/cuttingStill.ts.

Aufruf im Ordner tools/vicky:  NODE_PATH=$(npm root -g) python3 layers_cut.py ../../src
"""
import sys, os, subprocess
from PIL import Image
from ebenen import Ebenen, L, T, js, uri, webp
OUT = sys.argv[1] if len(sys.argv) > 1 else 'out'
G = {'__name__': 'schneiden', 'sys': sys}
exec(compile(open('schneiden.py').read().split("\nif __name__ == '__main__':")[0], 'schneiden.py', 'exec'), G)
TMP = '/tmp/vicky-ebenen-schneiden'; E = Ebenen(G, TMP); sprite = E.sprite; g = G; VB = g['VB2']; M = (675, 797)
# ---- Grundbild: alles, was steht
sprite('plate', lambda: (g['arch2'](), g['table2'](), g['props2']()), (VB[0], VB[1], VB[0]+VB[2], VB[1]+VB[3]), sc=1.4)
STARS = ((256, 372, 12.5), (1030, 300, 11), (1052, 452, 7))
for i, s in enumerate(STARS): sprite(f'star{i}', lambda s=s: g['star'](*s), (s[0]-18, s[1]-18, s[0]+18, s[1]+18))
# ---- Figur; Augen in zwei Richtungen: Blick (0 geradeaus … 1 auf die Hände) und Lidschlag
E.figure()
GAZE = [0, .2, .4, .6, .8, 1]; LIDS = [0, .25, .5, .75, 1]
for i, e in enumerate(g['EYES']):
    b = L(e[0]-22, e[1]-18, e[0]+22, e[1]+18)
    sprite(f'iris{i}', lambda e=e: g['eye_iris'](e), b, head=True); sprite(f'glint{i}', lambda e=e: g['eye_glint'](e), b, head=True)
    for j, a in enumerate(GAZE):
        sprite(f'ball{i}_{j}', lambda e=e, a=a: g['eye_ball_down'](e, a) if a else g['eye_ball'](e), b, head=True)
        for k, c in enumerate(LIDS): sprite(f'lid{i}_{j}_{k}', lambda e=e, a=a, c=c: g['eye_lid_down'](e, a, c) if a else g['eye_lid'](e, c), b, head=True)
MOUTHS = [(0, 0, k) for k in (0, .15, .3, .5, .75, 1)]
for i, q in enumerate(MOUTHS): sprite(f'm{i}', lambda q=q: g['mouth_at'](*q), L(640, 438, 708, 480), head=True)
# ---- Arme: Ärmel, Manschette und Hand getrennt, damit sich das Handgelenk dreht
sprite('armK', g['arm_knife'], L(480, 530, 630, 745), True)
for i, q in enumerate(g['ARMS']): sprite(f'armH{i}', lambda q=q: g['arm_hold'](*q), L(725, 530, 860, 850), True)
sprite('cuffK', lambda: g['cuff'](*g['CUFF_K'], 13, 164), L(505, 695, 580, 755), True); sprite('cuffH', lambda: g['cuff'](*g['CUFF_H'], -13, 184), L(765, 705, 835, 770), True)
for i in (0, 1): sprite(f'trim{i}', lambda i=i: g['armhole'](i), L(580, 525, 770, 660), True)
sprite('handK', lambda: g['hand_knife'](10), L(515, 695, 640, 815), True); sprite('handH', lambda: g['hand_hold'](10), L(700, 715, 825, 815), True)
sprite('knife', lambda: (g['knife_handle'](), g['knife_blade']()), L(535, 745, 700, 830), True)
# ---- Möhre, Grün, Scheiben, Schatten
sprite('carrot', lambda: g['carrot'](596), L(590, 765, 790, 825), True); sprite('carrotS', lambda: g['carrot_shade'](596), L(580, 790, 815, 835), True)
sprite('end', lambda: g['cut_face'](*M, 14), L(660, 778, 690, 816), True)
for v in (0, 1): sprite(f'green{v}', lambda v=v: g['greens'](v), L(765, 745, 850, 825), True)
for i, (t, k, s) in enumerate(g['FALL']): sprite(f'fall{i}', lambda t=t, k=k, s=s: g['disc'](*M, 14, t, k, 5.8, s), L(650, 774, 700, 820), True)
for i in (0, 1): sprite(f'flat{i}', lambda i=i: g['disc'](*M, *g['ROW'][i][2:]), L(650, 774, 700, 820), True)
sprite('rowS', g['row_shade'], L(525, 810, 665, 840), True)
# ------------------------------------------------------------------ zeichnen lassen und packen
E.render(); pl, atlas, SP = E.pack(W=2048); plate_b, atlas_b = webp(pl, 88), webp(atlas, 86); W, H = atlas.size
os.makedirs(OUT, exist_ok=True)
open(f'{OUT}/cuttingArt.ts', 'w').write(f'''// Erzeugt mit tools/vicky/layers_cut.py – nicht von Hand ändern.
/** Grundbild ohne Vicky: Bogen, Tisch, Schale, Brett, Kochbuch. */
export const PLATE = '{uri(plate_b)}';
/** Alle beweglichen Teile in einem Bild. */
export const ATLAS = '{uri(atlas_b)}';
export const ATLAS_W = {W};
export const ATLAS_H = {H};
/** Teil: [x, y, Breite, Höhe im Atlas, x, y im Bild, Pixel im Atlas je Bildeinheit] */
export const SPRITES: Record<string, number[]> = {js(SP)};
/** Mundformen: [offen, rund, Lächeln] */
export const MOUTHS: number[][] = {js(MOUTHS)};
/** Der Arm, der die Möhre hält, auf dem Weg unter den Tisch: [Ellbogen x, y, Handgelenk x, y] */
export const ARMS: number[][] = {js([[round(v, 1) for p in q for v in T(*p)] for q in g['ARMS']])};
/** Wie weit der Blick gesenkt ist, und Lidschlag von offen bis zu. */
export const GAZE: number[] = {js(GAZE)};
export const LIDS: number[] = {js(LIDS)};
''')
# ---- dasselbe Bild am Stück, für die iPhone-App ohne Browser
subprocess.run([sys.executable, 'schneiden.py', TMP + '/still.svg', '1.4'], check=True); subprocess.run(['node', 'render.js', TMP + '/still.svg', TMP + '/still.png', '1'], check=True)
still_b = webp(Image.open(TMP + '/still.png').convert('RGB'), 86)
open(f'{OUT}/cuttingStill.ts', 'w').write(f'''// Erzeugt mit tools/vicky/layers_cut.py – nicht von Hand ändern.
/** Vicky beim Schneiden als Standbild. */
export const STILL = '{uri(still_b)}';
''')
print('Standbild', len(still_b)//1024, 'KB')
print('Atlas', W, 'x', H, len(atlas_b)//1024, 'KB; Grundbild', len(plate_b)//1024, 'KB;', len(SP), 'Teile')
