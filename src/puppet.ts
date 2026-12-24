// Vicky als Gliederpuppe, gemeinsam für beide Zeichnungen (vickyRig: am Tresen, cuttingRig: beim Schneiden).
// Das Bild ist in Teile zerlegt (erzeugt mit tools/vicky); jedes Teil ist ein feines Netz, das hier verbogen wird:
// Der Kopf dreht sich wie eine Kugel, Haare und Ohrringe schwingen nach, Brust und Schultern atmen.
// Alle Koordinaten in Bildeinheiten, alle Zeiten in Sekunden. Ohne React und ohne WebGL, damit man es prüfen kann.

export type Box = { x: number; y: number; w: number; h: number };
/** Alle Teile einer Zeichnung: Lage im Atlas ([x, y, Breite, Höhe, x, y im Bild, Maßstab]), seine Größe und die Mundformen. */
export type Art = { sprites: Record<string, number[]>; w: number; h: number; mouths: number[][] };

export const TABLE = 795.4; // Tischkante
const HEAD = { x: 658, y: 402, rx: 62, ry: 118, depth: 46 };
const NECK = { x: 654, y: 488 };

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const step = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export type Ease = (t: number) => number;
export const inOut: Ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
export const outBack: Ease = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** Weiches Rauschen −1…1, für kleine unregelmäßige Bewegungen. */
export function noise(t: number, seed: number) {
  const h = (i: number) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(t), u = t - i, k = u * u * (3 - 2 * u);
  return h(i) * (1 - k) + h(i + 1) * k;
}

/** Folgt einem Ziel wie an einer Feder; w = Tempo, z = Dämpfung (1 = ohne Überschwingen). */
export class Spring {
  v = 0; x: number; to: number; w: number; z: number;
  constructor(x: number, w: number, z: number) { this.x = this.to = x; this.w = w; this.z = z; }
  tick(dt: number) {
    this.v += (this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}
/** Wert mit festem Zeitverlauf. */
export class Tween {
  a = 0; b: number; x: number; t = 1; d = 1; f: Ease = inOut;
  constructor(x: number) { this.x = this.b = x; }
  go(to: number, dur: number, f: Ease = inOut) { this.a = this.x; this.b = to; this.t = 0; this.d = Math.max(0.001, dur); this.f = f; }
  set(x: number) { this.x = this.b = x; this.t = 1; this.d = 1; }
  tick(dt: number) {
    if (this.t >= 1) return;
    this.t = Math.min(1, this.t + dt / this.d);
    this.x = this.t >= 1 ? this.b : lerp(this.a, this.b, this.f(this.t));
  }
  get moving() { return this.t < 1; }
}

// ------------------------------------------------------------------ Netz: x, y, u, v, Maske u, v, Deckkraft, Maßstab im Atlas
export const STRIDE = 8;
export class Mesh {
  v = new Float32Array(STRIDE * 6000);
  i = new Uint16Array(30000);
  nv = 0;
  ni = 0;
  /** So viele Ecken vom Anfang an gehören hinter den Tisch: Sie werden an der Tischkante abgeschnitten. */
  behind = 0;
  art: Art;
  white: [number, number];
  constructor(art: Art) { this.art = art; const w = art.sprites.white; this.white = [(w[0] + 3) / art.w, (w[1] + 3) / art.h]; }
  clear() { this.nv = this.ni = this.behind = 0; }
}
export type Warp = (x: number, y: number, out: number[]) => void;
export const P = [0, 0];

/** Ein Teil als Netz aus nx × ny Feldern; warp verschiebt jeden Punkt, mask schneidet es auf die Form eines anderen Teils zu, left kürzt es links. */
export function put(m: Mesh, name: string, nx: number, ny: number, warp: Warp, alpha = 1, mask?: string, mdx = 0, mdy = 0, left = -1e9) {
  if (alpha <= 0.004) return;
  const { sprites, w: W, h: H } = m.art, s = sprites[name], k = mask ? sprites[mask] : null, base = m.nv, p0 = clamp((left - s[4]) * s[6], 0, s[2]);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const px = p0 + ((s[2] - p0) * i) / nx, py = (s[3] * j) / ny, x = s[4] + px / s[6], y = s[5] + py / s[6];
      warp(x, y, P);
      const o = m.nv++ * STRIDE;
      m.v[o] = P[0]; m.v[o + 1] = P[1];
      m.v[o + 2] = (s[0] + px) / W; m.v[o + 3] = (s[1] + py) / H;
      m.v[o + 4] = k ? (k[0] + (x + mdx - k[4]) * k[6]) / W : m.white[0];
      m.v[o + 5] = k ? (k[1] + (y + mdy - k[5]) * k[6]) / H : m.white[1];
      m.v[o + 6] = alpha; m.v[o + 7] = s[6];
    }
  quads(m, base, nx, ny);
}
export function quads(m: Mesh, base: number, nx: number, ny: number) {
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + nx + 1;
      m.i[m.ni++] = a; m.i[m.ni++] = a + 1; m.i[m.ni++] = b;
      m.i[m.ni++] = b; m.i[m.ni++] = a + 1; m.i[m.ni++] = b + 1;
    }
}

export type Pt = { x: number; y: number };
/** Nimmt Punkte mit, wenn ein Knochen A→B nach A2→B2 wandert (längs gedehnt, quer gleich breit); gibt den Anteil längs zurück. */
export function bone(A: Pt, B: Pt, A2: Pt, B2: Pt) {
  const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, dx = B2.x - A2.x, dy = B2.y - A2.y, M = Math.hypot(dx, dy), nx = -dy / M, ny = dx / M;
  return (x: number, y: number, o: number[]) => {
    const X = x - A.x, Y = y - A.y, a = (X * ux + Y * uy) / L, q = Y * ux - X * uy;
    o[0] = A2.x + dx * a + nx * q; o[1] = A2.y + dy * a + ny * q;
    return a;
  };
}

/** Kopf, Rumpf, Atmen, Blinzeln und alles, was nachschwingt. Regie, Arme und Requisiten kommen in den beiden Zeichnungen dazu. */
export abstract class Puppet {
  t = 0;
  // Kopf: Drehung links/rechts, hoch/runter, Neigung, Versatz
  yaw = new Spring(0, 6.5, 0.9); pitch = new Spring(0, 7, 0.9); roll = new Spring(0, 6, 0.8);
  hx = new Spring(0, 6, 0.95); hy = new Spring(0, 7, 0.95); lean = new Spring(0, 4.5, 1);
  gx = new Spring(0, 42, 1); gy = new Spring(0, 42, 1);
  lids = new Spring(0, 16, 1); // Lider in Ruhe
  blinkT = 9; blinkIn = 1.4;
  brow = new Spring(0, 11, 0.8);
  open = new Spring(0, 34, 1); round = new Spring(0, 24, 1); smile = new Spring(0, 7, 1);
  // Nachschwingen: Locken (zwei Biegungen) und Ohrringe
  sway = [0, 0].map(() => ({ a: 0, va: 0, b: 0, vb: 0 })); hoop = [0, 0].map(() => ({ a: 0, v: 0 }));
  private root = [0, 0, 0, 0]; private rootV = [0, 0];
  protected queue: { at: number; f: () => void }[] = [];
  /** Ruhebild: genau das freigegebene Standbild, nichts bewegt sich. */
  still = false;
  protected springs: Spring[] = [this.yaw, this.pitch, this.roll, this.hx, this.hy, this.lean, this.gx, this.gy, this.lids, this.brow, this.open, this.round, this.smile];
  protected tweens: Tween[] = [];
  protected rnd: () => number;

  constructor(rnd: () => number = Math.random) { this.rnd = rnd; }

  /** Bewegt sich gerade etwas, das die volle Bildrate braucht? */
  abstract get busy(): boolean;
  abstract draw(m: Mesh): void;

  protected later(s: number, f: () => void) { this.queue.push({ at: this.t + s, f }); }
  protected r(a: number, b: number) { return a + this.rnd() * (b - a); }

  // ---------------------------------------------------------------- Zeit
  /** Einen Schritt weiter; lange Pausen (Seite verdeckt) werden übersprungen. */
  tick(dt: number) {
    if (this.still || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    for (let n = Math.max(1, Math.round(dt * 120)), h = dt / n; n > 0; n--) this.small(h);
  }
  /** Was die einzelne Zeichnung in jedem Schritt tut: vor und nach der Bewegung des Kopfes. */
  protected before(_dt: number) {}
  protected after(_dt: number) {}
  private small(dt: number) {
    this.t += dt;
    if (this.queue.length) {
      const due = this.queue.filter((q) => q.at <= this.t).sort((a, b) => a.at - b.at);
      if (due.length) { this.queue = this.queue.filter((q) => q.at > this.t); due.forEach((q) => q.f()); }
    }
    this.before(dt);
    // Blinzeln
    this.blinkT += dt; this.blinkIn -= dt;
    if (this.blinkIn <= 0) { this.blinkT = 0; this.blinkIn = this.rnd() < 0.16 ? 0.32 : this.r(2, 5.4); }
    for (const s of this.springs) s.tick(dt);
    for (const s of this.tweens) s.tick(dt);
    this.pose();
    // Locken und Ohrringe hängen am Kopf und schwingen nach
    const wind = 0.02 * noise(this.t * 0.45, 5) + 0.012 * noise(this.t * 1.3, 6);
    for (let k = 0; k < 2; k++) {
      this.head(k ? 726 : 600, 425, P, 0);
      const v = (P[0] - this.root[k * 2]) / dt, acc = this.root[k * 2] ? clamp((v - this.rootV[k]) / dt, -900, 900) : 0;
      this.root[k * 2] = P[0]; this.rootV[k] = v;
      const s = this.sway[k], eq = -0.55 * this.rr + wind * (k ? 1 : 0.85), w1 = 7.2 + k * 0.5, w2 = 13;
      s.va += (-w1 * w1 * (s.a - eq) - 2 * 0.17 * w1 * s.va - acc / 95) * dt; s.a += s.va * dt;
      s.vb += (-w2 * w2 * (s.b + s.va * 0.05) - 2 * 0.2 * w2 * s.vb) * dt; s.b += s.vb * dt;
      const e = this.hoop[k], w3 = 11.5 + k;
      e.v += (-w3 * w3 * (e.a + 0.9 * this.rr - wind) - 2 * 0.07 * w3 * e.v - acc / 22) * dt; e.a += e.v * dt;
    }
    this.after(dt);
  }

  // ---------------------------------------------------------------- Haltung aus allen Werten
  protected b = 0; protected b2 = 0;
  private ry = 0; private rp = 0; private rr = 0; private sy = 0; private sp = 0; private tx = 0; private ty = 0; private cr = 1; private sr = 0;
  protected pose() {
    const t = this.t, on = this.still ? 0 : 1;
    // Atem: ein ruhiger Zug in 4,2 Sekunden, Ausatmen etwas länger
    const ph = (t / 4.2) % 1, br = (x: number) => { const p = ((x % 1) + 1) % 1; return p < 0.42 ? inOut(p / 0.42) : 1 - inOut((p - 0.42) / 0.58); };
    this.b = on * br(ph); this.b2 = on * br(ph - 0.06);
    this.ry = this.yaw.x + on * (0.022 * noise(t * 0.31, 1) + 0.008 * noise(t * 0.9, 2)); this.rp = this.pitch.x + on * 0.016 * noise(t * 0.37, 3) - 0.008 * this.b;
    this.rr = this.roll.x + on * 0.011 * noise(t * 0.26, 4);
    this.sy = Math.sin(this.ry); this.sp = Math.sin(this.rp); this.cr = Math.cos(this.rr); this.sr = Math.sin(this.rr);
    this.tx = this.lean.x + this.hx.x + on * 0.8 * noise(t * 0.29, 7) + 9 * this.sy * 0.5; this.ty = this.hy.x - 1.5 * this.b2 + 5 * Math.max(0, this.sp);
  }
  /** Punkt auf dem Kopf: z ist die Tiefe (ohne Angabe die Kopfkugel), extra hebt z. B. die Nase heraus. */
  protected head(x: number, y: number, o: number[], z?: number, extra = 0) {
    let X = x - HEAD.x, Y = y - HEAD.y;
    const q = 1 - (X / HEAD.rx) ** 2 - (Y / HEAD.ry) ** 2, d = z ?? HEAD.depth * Math.sqrt(q > 0 ? q : 0) + extra;
    X += d * this.sy - X * this.sy * this.sy * 0.25; Y += d * this.sp;
    const ax = X + HEAD.x - NECK.x, ay = Y + HEAD.y - NECK.y;
    o[0] = NECK.x + ax * this.cr - ay * this.sr + this.tx; o[1] = NECK.y + ax * this.sr + ay * this.cr + this.ty;
  }
  /** Punkt auf dem Oberkörper: atmet, steht aber fest an der Tischkante. */
  protected body(x: number, y: number, o: number[]) {
    const w = clamp((TABLE - y) / 265), k = w * w * (3 - 2 * w), chest = 4 * w * (1 - w);
    o[0] = x + this.lean.x * k + (x - 654) * 0.012 * this.b * chest; o[1] = y - 1.5 * this.b * k;
  }
  /** Lider jetzt: 0 offen … 1 zu (Ruhelage oder Blinzeln, was weiter zu ist). */
  protected lid() {
    const bt = this.blinkT;
    return clamp(Math.max(this.lids.x, bt < 0.075 ? inOut(bt / 0.075) : bt < 0.12 ? 1 : bt < 0.27 ? 1 - inOut((bt - 0.12) / 0.15) : 0) * (this.still ? 0 : 1));
  }

  // ---------------------------------------------------------------- Zeichnen
  /** Sterne funkeln. */
  protected stars(m: Mesh, at: readonly (readonly [number, number])[]) {
    const t = this.t, on = this.still ? 0 : 1;
    at.forEach(([cx, cy], i) => {
      const p = (t / (3.1 + i * 0.8) + i * 0.37) % 1, k = 1 + on * (0.16 * Math.sin(p * 2 * Math.PI) - 0.1 * Math.max(0, Math.sin(p * 4 * Math.PI))), r = on * 0.12 * Math.sin(p * 2 * Math.PI + 1), c = Math.cos(r) * k, s = Math.sin(r) * k;
      put(m, `star${i}`, 1, 1, (x, y, o) => { o[0] = cx + (x - cx) * c - (y - cy) * s; o[1] = cy + (x - cx) * s + (y - cy) * c; }, 0.8 + 0.2 * k);
    });
  }
  protected abstract eyes(m: Mesh, lid: number): void;
  /** Kopf, Hals und Rumpf, ohne Arme. */
  protected figure(m: Mesh) {
    const H = this.head.bind(this), B = this.body.bind(this), Q = [0, 0], R = [0, 0];
    // hinter dem Gesicht
    put(m, 'bun', 4, 3, (x, y, o) => H(x, y, o, -30 * step(y, 300, 262) + 6));
    put(m, 'ear0', 1, 2, (x, y, o) => H(x, y, o, -5)); put(m, 'ear1', 1, 2, (x, y, o) => H(x, y, o, -5));
    ([[594, 418], [719.2, 429]] as const).forEach(([hx, hy], i) => {
      const a = this.hoop[i].a, c = Math.cos(a), s = Math.sin(a);
      put(m, `hoop${i}`, 1, 1, (x, y, o) => H(hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c, o, -2));
    });
    // Hals verbindet Kopf und Körper
    put(m, 'neck', 3, 8, (x, y, o) => { B(x, y, Q); H(x, Math.min(y, 474), R, 10); const w = 0.75 * step(y, 520, 452); o[0] = lerp(Q[0], x + R[0] - x, w); o[1] = lerp(Q[1], y + R[1] - Math.min(y, 474), w); });
    put(m, 'torso', 6, 14, B);

    // Gesicht: Beim Sprechen sinkt der Kiefer
    const jaw = this.open.x * (4.2 - 1.6 * this.round.x), lid = this.lid();
    put(m, 'face', 10, 14, (x, y, o) => H(x, y + jaw * step(y, 436, 470) * (1 - 0.5 * Math.min(1, Math.abs(x - 658) / 60)), o));
    this.eyes(m, lid);
    put(m, 'nose', 2, 3, (x, y, o) => H(x, y, o, undefined, 7 * step(y, 385, 415)));
    let mi = 0, best = 9;
    const mo = clamp(this.open.x), mr = clamp(this.round.x), mk = clamp(this.smile.x);
    m.art.mouths.forEach((q, i) => { const d = Math.abs(q[0] - mo) + 0.5 * Math.abs(q[1] - mr) + 0.12 * Math.abs(q[2] - mk); if (d < best) { best = d; mi = i; } });
    put(m, `m${mi}`, 5, 2, (x, y, o) => H(x, y, o, undefined, 2));
    const bw = this.brow.x - 1.2 * lid * (this.blinkT < 0.3 ? 1 : 0) - 0.5 * mk;
    put(m, 'brow0', 4, 1, (x, y, o) => H(x, y - bw * (0.7 + 0.3 * step(x, 620, 650)), o)); put(m, 'brow1', 4, 1, (x, y, o) => H(x, y - bw * (0.7 + 0.3 * step(x, 700, 670)), o));
    put(m, 'cap', 12, 8, (x, y, o) => H(x, y, o));
    // Locken: oben fest, unten schwingen sie
    for (const k of [0, 1]) {
      const s = this.sway[k], y0 = k ? 392 : 386, len = 106;
      put(m, k ? 'lockR' : 'lockL', 3, 16, (x, y, o) => {
        const u = clamp((y - y0) / len), w = Math.pow(u, 1.45), f = step(y, 372, 420);
        const q = 1 - ((x - HEAD.x) / HEAD.rx) ** 2 - ((y - HEAD.y) / HEAD.ry) ** 2, z = lerp(HEAD.depth * Math.sqrt(q > 0 ? q : 0), 15, f);
        H(x - len * (s.a * w + s.b * (w * u - 0.4 * u)), y - len * 0.5 * s.a * s.a * w, o, z);
      });
    }
  }
}
