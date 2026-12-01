# Zerlegt das Bild „Köchin am Tresen“ (src.jpg, 1200×896) in Ebenen für src/VickyScene.tsx.
# Danach die PNGs als WebP in src/vickyArt.ts eintragen.
import numpy as np, cv2
from PIL import Image
src = np.array(Image.open('src.jpg').convert('RGB')).astype(np.float32)
H, W = src.shape[:2]
PINK = np.array([243, 210, 191], np.float32)
def dist(a, c): return np.sqrt(((a - c) ** 2).sum(-1))
def fill_holes(m):
    m = m.astype(np.uint8)
    ff = m.copy(); h, w = m.shape
    mm = np.zeros((h + 2, w + 2), np.uint8)
    cv2.floodFill(ff, mm, (0, 0), 1)
    return m | (1 - ff)
def largest(m, seed=None):
    n, lab = cv2.connectedComponents(m.astype(np.uint8))
    if seed is not None: return (lab == lab[seed[1], seed[0]]).astype(np.uint8)
    best = max(range(1, n), key=lambda i: (lab == i).sum())
    return (lab == best).astype(np.uint8)
def box(x0, y0, x1, y1):
    m = np.zeros((H, W), np.uint8); m[y0:y1, x0:x1] = 1; return m
nonpink = (dist(src, PINK) > 20).astype(np.uint8)

# --- Kopf (Haare, Gesicht, Ohrringe), unten bis knapp unters Kinn
hb = box(596, 252, 764, 503)
head = nonpink & hb
head = cv2.morphologyEx(head, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
n, lab = cv2.connectedComponents(head)
keep = np.zeros_like(head)
for i in range(1, n):
    c = lab == i
    if c.sum() > 25: keep |= c.astype(np.uint8)
head = fill_holes(keep) & hb
# Halsansatz unter dem Kinn nur bis y 500
head_rm = head.copy(); head_rm[499:] = 0
head[507:] = 0

# --- Gedankenwolke samt Pünktchen und rosa Schatten
cb = box(444, 383, 603, 482)
cloud = (dist(src, PINK) > 14).astype(np.uint8) & cb
cloud = cv2.morphologyEx(cloud, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
cloud = fill_holes(cloud) & cb
n, lab = cv2.connectedComponents(cloud)
keep = np.zeros_like(cloud)
for i in range(1, n):
    c = lab == i
    if c.sum() > 30: keep |= c.astype(np.uint8)
cloud = keep & (1 - head)

# --- Hand mit Becher
hand = nonpink & box(488, 688, 548, 760)
hand = fill_holes(cv2.morphologyEx(hand, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)))
hand = largest(hand, seed=(512, 725)); hand[:689] = 0
mug = np.zeros((H, W), np.uint8)
cv2.rectangle(mug, (533, 679), (610, 759), 1, -1)
cv2.rectangle(mug, (549, 740), (594, 776), 1, -1)
cv2.circle(mug, (549, 759), 16, 1, -1); cv2.circle(mug, (594, 759), 16, 1, -1)
cv2.rectangle(mug, (525, 686), (545, 760), 1, -1)
mug[777:] = 0
handmug = (hand | mug)

# --- Ärmel (wird als Zeichnung neu gemalt) und Dampf: nur entfernen
sleeve = np.zeros((H, W), np.uint8)
cv2.fillPoly(sleeve, [np.array([[600, 542], [565, 553], [500, 700], [525, 702], [560, 690], [598, 640], [599, 560]])], 1)
steam = box(548, 600, 600, 682) & (dist(src, PINK) > 12).astype(np.uint8)
steam &= (dist(src, np.array([55, 70, 50], np.float32)) > 40).astype(np.uint8)  # Pullunder-Grün behalten

def feather(m, r=1):
    return cv2.GaussianBlur(cv2.dilate(m, np.ones((3, 3), np.uint8)).astype(np.float32), (2 * r + 1, 2 * r + 1), 0)

def sprite(m, name, tight=False):
    a = np.clip((cv2.GaussianBlur(m.astype(np.float32), (3, 3), 0.8) if tight else feather(m)) * 255, 0, 255).astype(np.uint8)
    ys, xs = np.where(a > 0)
    x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = np.dstack([src.astype(np.uint8), a])[y0:y1, x0:x1]
    Image.fromarray(rgba, 'RGBA').save(name + '.png')
    print(name, x0, y0, x1 - x0, y1 - y0)
    return (x0, y0)

sprite(head, 'head'); sprite(cloud, 'cloud'); sprite(handmug, 'handmug', tight=True)

# --- Grundbild: alles Bewegliche heraus, Lücken auffüllen
def vest_edge(y):
    return 611 - (y - 560) * 23 / 80 if y < 640 else 588
left = np.zeros((H, W), np.uint8)
for y in range(H):
    left[y, :int(vest_edge(y)) - 1] = 1
sleeve &= left
rm = cv2.dilate(head_rm | cloud | sleeve | steam, np.ones((5, 5), np.uint8))
rm |= cv2.dilate(handmug, np.ones((5, 5), np.uint8))
plate = src.copy()
# Rosa auffüllen: geglättetes Rosa aus der Umgebung (ohne Linien hineinzuziehen)
pinkish = ((dist(src, PINK) < 14) & (rm == 0)).astype(np.float32)
num = cv2.GaussianBlur(src * pinkish[..., None], (0, 0), 14)
den = cv2.GaussianBlur(pinkish, (0, 0), 14)[..., None]
smooth = num / np.maximum(den, 1e-4)
num2 = cv2.GaussianBlur(src * pinkish[..., None], (0, 0), 45)
den2 = cv2.GaussianBlur(pinkish, (0, 0), 45)[..., None]
smooth2 = num2 / np.maximum(den2, 1e-6)
wgt = np.clip(den / 0.08, 0, 1)
smooth = smooth * wgt + smooth2 * (1 - wgt)
rng = np.random.default_rng(3)
smooth += rng.normal(0, 1.4, smooth.shape[:2])[..., None]
fillp = rm.astype(bool)
plate[fillp] = smooth[fillp]
# Hinter dem Becher: Pullunder senkrecht weiterführen (Zeile 675 nach unten), Thekenkante von rechts
for y in range(676, 778):
    xs = np.arange(588 - 3, 616)
    plate[y, xs] = src[675, xs]
plate[779:792, 515:625] = src[779:792, 470:471]
# Linke Kante des Pullunders sauber neu ziehen
pts = [(572, 611), (596, 607), (625, 600), (676, 590), (778, 588)]
VEST = src[720, 620:635].mean(0)
for y in range(572, 779):
    xe = np.interp(y, [p[0] for p in pts], [p[1] for p in pts])
    xi = int(round(xe))
    plate[y, 555:xi - 1] = smooth[y, 555:xi - 1]
    for x in range(xi + 1, xi + 40):
        if dist(plate[y, x], VEST) > 30: plate[y, x] = VEST
    plate[y, xi - 1:xi + 1] = (34, 36, 30)
plate = np.clip(plate, 0, 255).astype(np.uint8)
Image.fromarray(plate).save('plate_full.png')

# Creme-Hintergrund freistellen (App-Creme scheint durch)
CREAM = np.array([243, 235, 212], np.float32)
p = plate.astype(np.float32)
d = dist(p, CREAM)
a = np.clip((d - 7) / 20, 0, 1)
a = cv2.GaussianBlur(a, (3, 3), 0)
col = (p - (1 - a[..., None]) * CREAM) / np.maximum(a[..., None], 1e-3)
col = np.clip(col, 0, 255)
rgba = np.dstack([col, a * 255]).astype(np.uint8)
CROP = (25, 165, 1180, 872)
Image.fromarray(rgba, 'RGBA').crop(CROP).save('plate.png')
print('crop', CROP)
