"""Werkzeug für layers.py und layers_cut.py: Teile einzeln zeichnen lassen, beschneiden und in ein Bild packen (Atlas).

Braucht: Python mit Pillow, Node mit Playwright (Chromium).
"""
import base64, io, json, math, os, subprocess
from PIL import Image

SC = 1.8                                    # Pixel je Bildeinheit im Atlas
def T(x, y): return ((x-675)*1.07+656, (y-797)*1.07+797)                     # Vickys Koordinaten → Bild
def L(*b): a, c = T(b[0], b[1]), T(b[2], b[3]); return (*a, *c)              # Kasten in Vickys Koordinaten
def webp(im, q): b = io.BytesIO(); im.save(b, 'WEBP', quality=q, alpha_quality=92, method=6); return b.getvalue()
def uri(b): return 'data:image/webp;base64,' + base64.b64encode(b).decode()
def js(o): return json.dumps(o, separators=(',', ':'))

class Ebenen:
    def __init__(self, G, tmp):
        """G: Namensraum der Zeichnung (mit d, Doc, BASE und VICKY_TF)"""
        self.G, self.tmp, self.jobs = G, tmp, []; os.makedirs(tmp, exist_ok=True)

    def sprite(self, name, fn, box, tf='', head=False, sc=SC, post=None):
        """box in Bildeinheiten (x0, y0, x1, y1); wird auf ganze Pixel gelegt und später beschnitten"""
        G = self.G; x0, y0 = math.floor(box[0]*sc), math.floor(box[1]*sc); x1, y1 = math.ceil(box[2]*sc), math.ceil(box[3]*sc)
        doc = G['Doc']((x0/sc, y0/sc, (x1-x0)/sc, (y1-y0)/sc)); doc.defs = list(G['BASE']); G['d'] = doc
        if tf or head: doc.push(G['VICKY_TF'])
        if head: doc.push('transform="translate(0 8)"')
        r = fn()
        if head: doc.pop()
        if tf or head: doc.pop()
        open(f'{self.tmp}/{name}.svg', 'w').write(doc.svg(x1-x0, y1-y0)); self.jobs.append(dict(name=name, x0=x0, y0=y0, sc=sc, post=post)); return r

    def figure(self):
        """Kopf (ohne Augen und Mund), Hals, Rumpf und Schmuck: in beiden Bildern dieselben Teile"""
        g, s = self.G, self.sprite
        s('neck', lambda: (g['neck'](), g['necklace']()), L(615, 466, 735, 606), True)
        def cut(im, x0, y0, sc):            # der Körper endet genau an der Tischkante
            y = round(795.4*sc) - y0; im.paste((0, 0, 0, 0), (0, y, im.width, im.height)); return im
        s('torso', g['torso'], L(580, 500, 770, 800), True, post=cut)
        for i in (0, 1): s(f'ear{i}', lambda i=i: g['ear'](i), L(596, 380, 760, 460), head=True)
        s('hoop0', lambda: g['hoop'](617, 434, 1), L(600, 425, 636, 470), head=True); s('hoop1', lambda: g['hoop'](734, 445, 2), L(716, 436, 754, 482), head=True)
        s('bun', g['head_back'], L(630, 250, 762, 340), head=True)
        s('face', lambda: (g['face_base'](), g['freckles']()), L(615, 330, 742, 500), head=True)
        for i in (0, 1): s(f'brow{i}', lambda i=i: g['brows'](i), L(620, 372, 735, 405), head=True)
        s('nose', g['nose'], L(655, 395, 695, 445), head=True)
        s('cap', g['hair_cap'], L(596, 300, 766, 416), head=True)
        s('lockL', g['lock_left'], L(582, 336, 690, 512), head=True); s('lockR', g['lock_right'], L(690, 336, 772, 516), head=True)

    def render(self):
        json.dump([j['name'] for j in self.jobs], open(self.tmp + '/jobs.json', 'w')); subprocess.run(['node', 'renderall.js', self.tmp], check=True)

    def grab(self, j):
        im = Image.open(f"{self.tmp}/{j['name']}.png").convert('RGBA'); return j['post'](im, j['x0'], j['y0'], j['sc']) if j['post'] else im

    def pack(self, plate='plate', extra=(), W=3072, PAD=6):
        """→ Grundbild, Atlas und Lage der Teile: [x, y, Breite, Höhe im Atlas, x, y im Bild, Pixel im Atlas je Bildeinheit]"""
        pl, items = None, []
        for j in self.jobs:
            im = self.grab(j)
            if j['name'] == plate: pl = im; continue
            bb = im.getchannel('A').point(lambda v: 255 if v > 2 else 0).getbbox()
            if j['name'].startswith('ball'): bb = (0, 0, im.width, im.height)     # Maske für die Iris: braucht durchsichtigen Rand
            bb = (max(0, bb[0]-1), max(0, bb[1]-1), min(im.width, bb[2]+1), min(im.height, bb[3]+1)); items.append((j['name'], im.crop(bb), (j['x0']+bb[0])/j['sc'], (j['y0']+bb[1])/j['sc'], j['sc']))
        items += [(n, im, 0, 0, 1) for n, im in extra] + [('white', Image.new('RGBA', (6, 6), (255, 255, 255, 255)), 0, 0, 1)]      # weißer Punkt: für Teile ohne Maske
        # packen: Skyline, hohe Teile zuerst
        sky = [(0, 0, W)]; H = 0; pos = {}
        for name, im, x, y, sc in sorted(items, key=lambda i: (-i[1].height, -i[1].width)):
            w, h = im.width+PAD, im.height+PAD; best = None
            for i in range(len(sky)):
                x0 = sky[i][0]
                if x0 + w > W: break
                k = i; top = 0; left = w
                while left > 0: top = max(top, sky[k][1]); left -= sky[k][2]; k += 1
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
        atlas.save(self.tmp + '/atlas.png'); pl.save(self.tmp + '/plate.png'); return pl, atlas, SP
