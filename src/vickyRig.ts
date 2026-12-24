import { ARM, ATLAS_H, ATLAS_W, LIDS, MOUTHS, SPRITES } from './vickyArt.ts';

// Vicky als Gliederpuppe. Das Bild ist in Teile zerlegt (src/vickyArt.ts, erzeugt mit tools/vicky/layers.py);
// jedes Teil ist ein feines Netz, das hier verbogen wird: Der Kopf dreht sich wie eine Kugel, Haare und
// Ohrringe schwingen nach, Brust und Schultern atmen. Der Trinkarm ist in jeder Haltung eigens gezeichnet.
// Alle Koordinaten in Bildeinheiten, alle Zeiten in Sekunden. Ohne React und ohne WebGL, damit man es prüfen kann.

/** Bildausschnitt */
export const VB = { x: 25, y: 165, w: 1155, h: 707 };

const TABLE = 795.4; // Tischkante
const HEAD = { x: 658, y: 402, rx: 62, ry: 118, depth: 46 };
const NECK = { x: 654, y: 488 };
const SHOULDER_R = { x: 567, y: 545.6 }; // ihr rechter Arm (im Bild links), hält den Becher
const SHOULDER_L = { x: 742.7, y: 545.6 };
const ELBOW_L = { x: 779, y: 710.3 };
const HAND_L = { x: 902, y: 741.4 }; // liegt auf dem Kochbuch
const PUFF = { x: 474, y: 412 }; // Gedankenwolke

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const step = (v: number, a: number, b: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
type Ease = (t: number) => number;
const inOut: Ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const outBack: Ease = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

/** Weiches Rauschen −1…1, für kleine unregelmäßige Bewegungen. */
function noise(t: number, seed: number) {
  const h = (i: number) => { const s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
  const i = Math.floor(t), u = t - i, k = u * u * (3 - 2 * u);
  return h(i) * (1 - k) + h(i + 1) * k;
}

/** Folgt einem Ziel wie an einer Feder; w = Tempo, z = Dämpfung (1 = ohne Überschwingen). */
class Spring {
  v = 0; x: number; to: number; w: number; z: number;
  constructor(x: number, w: number, z: number) { this.x = this.to = x; this.w = w; this.z = z; }
  tick(dt: number) {
    this.v += (this.w * this.w * (this.to - this.x) - 2 * this.z * this.w * this.v) * dt;
    this.x += this.v * dt;
  }
}
/** Wert mit festem Zeitverlauf. */
class Tween {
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
  clear() { this.nv = this.ni = 0; }
}
const WHITE = [(SPRITES.white[0] + 3) / ATLAS_W, (SPRITES.white[1] + 3) / ATLAS_H];
type Warp = (x: number, y: number, out: number[]) => void;
const P = [0, 0];

/** Ein Teil als Netz aus nx × ny Feldern; warp verschiebt jeden Punkt, mask schneidet es auf die Form eines anderen Teils zu. */
function put(m: Mesh, name: string, nx: number, ny: number, warp: Warp, alpha = 1, mask?: string, mdx = 0, mdy = 0) {
  if (alpha <= 0.004) return;
  const s = SPRITES[name], k = mask ? SPRITES[mask] : null, base = m.nv;
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const px = (s[2] * i) / nx, py = (s[3] * j) / ny, x = s[4] + px / s[6], y = s[5] + py / s[6];
      warp(x, y, P);
      const o = m.nv++ * STRIDE;
      m.v[o] = P[0]; m.v[o + 1] = P[1];
      m.v[o + 2] = (s[0] + px) / ATLAS_W; m.v[o + 3] = (s[1] + py) / ATLAS_H;
      m.v[o + 4] = k ? (k[0] + (x + mdx - k[4]) * k[6]) / ATLAS_W : WHITE[0];
      m.v[o + 5] = k ? (k[1] + (y + mdy - k[5]) * k[6]) / ATLAS_H : WHITE[1];
      m.v[o + 6] = alpha; m.v[o + 7] = s[6];
    }
  quads(m, base, nx, ny);
}
function quads(m: Mesh, base: number, nx: number, ny: number) {
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = base + j * (nx + 1) + i, b = a + nx + 1;
      m.i[m.ni++] = a; m.i[m.ni++] = a + 1; m.i[m.ni++] = b;
      m.i[m.ni++] = b; m.i[m.ni++] = a + 1; m.i[m.ni++] = b + 1;
    }
}

// ------------------------------------------------------------------ Trinkarm: 0 Ruhe, 1 Becher am Mund, 2 gekippt
function armAt(a: number) {
  let i = 0;
  while (i < ARM.length - 2 && a > ARM[i + 1][0]) i++;
  const p = ARM[i], q = ARM[i + 1], t = clamp((a - p[0]) / (q[0] - p[0]));
  return { i, t, p: p.map((v, k) => lerp(v, q[k], t)) };
}

type Pt = { x: number; y: number };
/** Nimmt Punkte mit, wenn ein Knochen A→B nach A2→B2 wandert (längs gedehnt, quer gleich breit); gibt den Anteil längs zurück. */
function bone(A: Pt, B: Pt, A2: Pt, B2: Pt) {
  const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, dx = B2.x - A2.x, dy = B2.y - A2.y, M = Math.hypot(dx, dy), nx = -dy / M, ny = dx / M;
  return (x: number, y: number, o: number[]) => {
    const X = x - A.x, Y = y - A.y, a = (X * ux + Y * uy) / L, q = Y * ux - X * uy;
    o[0] = A2.x + dx * a + nx * q; o[1] = A2.y + dy * a + ny * q;
    return a;
  };
}

// Mundform je Buchstabe: [offen, rund]
const VISEME: Record<string, [number, number]> = {
  a: [0.85, 0], ä: [0.7, 0], e: [0.45, 0], i: [0.28, 0], o: [0.62, 1], ö: [0.5, 1], u: [0.3, 1], ü: [0.28, 1], y: [0.3, 0.5],
  m: [0, 0], b: [0, 0], p: [0, 0], f: [0.08, 0], v: [0.08, 0], w: [0.1, 0.5], ' ': [0.04, 0], '…': [0, 0], '?': [0, 0], '!': [0, 0],
};

// Stellen der Gedankenwolke: Versatz und Seite (−1 links vom Kopf, 1 rechts)
const SPOTS: [number, number, number][] = [[0, 0, -1], [-8, -26, -1], [2, 20, -1], [0, 8, 1], [-4, 30, 1]];

export class Vicky {
  t = 0;
  // Kopf: Drehung links/rechts, hoch/runter, Neigung, Versatz
  yaw = new Spring(0, 6.5, 0.9); pitch = new Spring(0, 7, 0.9); roll = new Spring(0, 6, 0.8);
  hx = new Spring(0, 6, 0.95); hy = new Spring(0, 7, 0.95); lean = new Spring(0, 4.5, 1);
  gx = new Spring(0, 42, 1); gy = new Spring(0, 42, 1);
  lids = new Spring(0, 16, 1); // Lider in Ruhe (beim Blick nach unten halb zu)
  blinkT = 9; blinkIn = 1.4;
  brow = new Spring(0, 11, 0.8);
  open = new Spring(0, 34, 1); round = new Spring(0, 24, 1); smile = new Spring(0, 7, 1);
  arm = new Tween(0); blow = new Tween(0);
  handX = new Spring(0, 7, 1); handY = new Spring(0, 9, 0.9); tap = new Tween(0);
  // Wolke: zwei Punkte, Wolke, Herz
  dot1 = new Tween(1); dot2 = new Tween(1); puff = new Tween(1); heart = new Tween(1); cloudOut = new Tween(0);
  beatT = -1; spot = 0; cloudOn = true;
  // Nachschwingen: Locken (zwei Biegungen) und Ohrringe
  sway = [0, 0].map(() => ({ a: 0, va: 0, b: 0, vb: 0 })); hoop = [0, 0].map(() => ({ a: 0, v: 0 }));
  private root = [0, 0, 0, 0]; private rootV = [0, 0]; private mug = [0, 0]; private mugV = [0, 0];
  private queue: { at: number; f: () => void }[] = [];
  private last = ''; private sinceSip = 0; private speech: { t: number; text: string } | null = null;
  talking = false;
  /** Ruhebild: genau das freigegebene Standbild, nichts bewegt sich. */
  still = false;

  private rnd: () => number;

  constructor(rnd: () => number = Math.random) {
    this.rnd = rnd;
    this.mug = ARM[0].slice(1, 3);
    this.dream(true);
  }

  /** Bewegt sich gerade etwas, das die volle Bildrate braucht? */
  get busy() {
    return this.blinkT < 0.3 || !!this.speech || [this.arm, this.puff, this.heart, this.cloudOut, this.tap].some((x) => x.moving)
      || [this.yaw, this.pitch, this.roll].some((x) => Math.abs(x.v) > 0.03) || [this.gx, this.gy, this.brow, this.open, this.handX, this.handY].some((x) => Math.abs(x.v) > 1.5);
  }

  // ---------------------------------------------------------------- Regie
  private later(s: number, f: () => void) { this.queue.push({ at: this.t + s, f }); }
  private r(a: number, b: number) { return a + this.rnd() * (b - a); }
  private look(x: number, y: number, yaw = x * 0.035, pitch = y * 0.03, roll = 0, delay = 0.1) {
    if (Math.abs(this.gx.to - x) + Math.abs(this.gy.to - y) > 3.5 && this.blinkT > 0.6) this.blinkIn = 0.02; // große Blickwechsel gehen mit einem Blinzeln einher
    this.gx.to = x; this.gy.to = y; this.lids.to = LIDS[Math.round(clamp(y * 0.7, 0, 2))];
    this.later(delay, () => { this.yaw.to = yaw; this.pitch.to = pitch; this.roll.to = roll; });
  }
  private viewer(smile = 0.25) { this.look(0, 0, 0, 0, this.r(-0.02, 0.02)); this.brow.to = 0; this.smile.to = smile; this.lean.to = 0; }
  private next(pause = this.r(1.2, 2.6)) {
    this.later(pause, () => {
      this.sinceSip++;
      const w: [string, number][] = [['dream', 5], ['read', 3], ['glance', 1.6], ['sip', this.sinceSip < 2 ? 0 : 1.5 + this.sinceSip * 1.5]];
      const pool = w.filter(([n]) => n !== this.last);
      let x = this.rnd() * pool.reduce((s, p) => s + p[1], 0), pick = pool[0][0];
      for (const [n, k] of pool) { if (x < k) { pick = n; break; } x -= k; }
      this.play(pick);
    });
  }
  play(name: string) {
    this.last = name;
    if (name === 'sip') this.sip(); else if (name === 'read') this.read(); else if (name === 'glance') this.glance(); else this.dream();
  }

  /** Sie denkt an etwas Schönes: Die Wolke steigt auf, das Herz darin schlägt, dann verblasst beides zusammen. */
  dream(first = false) {
    this.last = 'dream';
    const t0 = first ? 1.5 : 0;
    if (first) { this.spot = 0; [this.dot1, this.dot2, this.puff, this.heart].forEach((x) => x.set(1)); }
    else {
      this.spot = (this.spot + 1 + Math.floor(this.rnd() * (SPOTS.length - 1))) % SPOTS.length;
      [this.dot1, this.dot2, this.puff, this.heart].forEach((x) => x.set(0));
    }
    this.cloudOut.set(0); this.cloudOn = true; this.beatT = -1;
    const side = SPOTS[this.spot][2];
    this.later(t0, () => { this.look(side * 3.4, -2, side * 0.17, -0.07, side * 0.045); this.brow.to = 2.2; });
    if (!first) {
      this.later(0.25, () => this.dot2.go(1, 0.32, outBack)); this.later(0.4, () => this.dot1.go(1, 0.36, outBack));
      this.later(0.58, () => this.puff.go(1, 0.55, outBack)); this.later(0.8, () => this.heart.go(1, 0.5, outBack));
    }
    this.later(t0 + 0.7, () => { this.smile.to = 1; this.beatT = 0; });
    this.later(t0 + 1.7, () => { this.brow.to = 1; });
    const end = t0 + (first ? 2.6 : 3.4);
    this.later(end, () => this.cloudOut.go(1, 0.8, inOut));
    this.later(end + 0.45, () => this.viewer(0.9));
    this.later(end + 1.6, () => { this.cloudOn = false; this.smile.to = 0.3; this.next(); });
  }

  /** Sie liest im Kochbuch und fährt mit der Hand die Zeilen entlang. */
  private read() {
    this.look(3, 2.4, 0.25, 0.13, 0.05); this.lean.to = 3; this.smile.to = 0.1;
    let t = 0.55;
    const lines = this.rnd() < 0.5 ? 2 : 3;
    for (let l = 0; l < lines; l++) {
      for (let k = 0; k < 4; k++) {
        this.later(t, () => { this.gx.to = 2 + k * 0.75; this.gy.to = 2 + l * 0.35; this.handX.to = 2 + k * 2.6; this.handY.to = l * 1.6; this.yaw.to = 0.23 + k * 0.014; });
        t += this.r(0.2, 0.34);
      }
    }
    // mit dem Finger auf die Stelle tippen: „ah, das!“
    this.later(t + 0.1, () => { this.brow.to = 2.6; this.lids.to = LIDS[1]; });
    this.later(t + 0.2, () => this.tap.go(1, 0.16)); this.later(t + 0.38, () => this.tap.go(0, 0.12)); this.later(t + 0.58, () => this.tap.go(1, 0.16)); this.later(t + 0.76, () => this.tap.go(0, 0.12));
    this.later(t + 0.9, () => { this.pitch.to = 0.19; this.smile.to = 0.7; }); this.later(t + 1.12, () => { this.pitch.to = 0.1; });
    this.later(t + 1.4, () => { this.viewer(0.8); this.handX.to = 0; this.handY.to = 0; });
    this.later(t + 2.4, () => { this.smile.to = 0.2; this.next(); });
  }

  /** Kurzer Blick zur Obstschale. */
  private glance() {
    this.look(-3.4, 1.9, -0.2, 0.07, -0.03); this.brow.to = 1.4;
    this.later(this.r(0.9, 1.3), () => { this.gx.to = -3; this.gy.to = 1.2; this.smile.to = 0.7; });
    this.later(1.9, () => this.viewer(0.6)); this.later(2.8, () => { this.smile.to = 0.2; this.next(); });
  }

  /** Tee: anheben, pusten, trinken, genießen. */
  private sip() {
    this.sinceSip = 0;
    this.look(0.6, 2.8, 0.02, 0.09, 0); this.brow.to = 0.6; this.smile.to = 0.2;
    this.later(0.28, () => this.arm.go(0.7, 1.15));
    this.later(1.05, () => { this.pitch.to = 0.12; this.hy.to = 1.5; });
    this.later(1.3, () => { this.open.to = 0.16; this.round.to = 1; this.smile.to = 0; this.brow.to = 1.2; }); // spitzt den Mund
    this.later(1.45, () => this.blow.go(1, 0.3)); this.later(2.15, () => this.blow.go(0, 0.7));
    this.later(2.3, () => { this.arm.go(1, 0.5); this.round.to = 0.6; this.open.to = 0.1; this.pitch.to = 0.05; });
    this.later(2.55, () => { this.lids.to = 1; });
    this.later(2.85, () => { this.arm.go(2, 0.6); this.pitch.to = -0.1; this.hy.to = -1; });
    this.later(3.6, () => this.arm.go(1.86, 0.22)); this.later(3.85, () => this.arm.go(2, 0.25)); // zwei Schlucke
    this.later(4.4, () => { this.arm.go(1, 0.45); this.pitch.to = 0.03; this.hy.to = 0; });
    this.later(4.8, () => { this.arm.go(0, 1.35); this.open.to = 0; this.round.to = 0; });
    this.later(5.1, () => { this.smile.to = 1; this.roll.to = 0.055; this.pitch.to = -0.03; }); // mmh!
    this.later(6.15, () => { this.lids.to = 0; this.viewer(0.7); });
    this.later(7, () => { this.smile.to = 0.25; this.next(); });
  }

  /** Spricht einen kurzen Satz (die Sprechblase zeichnet die App); null = fertig. */
  talk(text: string | null) {
    if (!text) { if (this.talking) { this.talking = false; this.speech = null; this.open.to = 0; this.round.to = 0; this.queue = []; this.viewer(0.5); this.later(0.9, () => (this.smile.to = 0.2)); this.next(); } return; }
    this.talking = true; this.queue = [];
    if (this.cloudOn && this.cloudOut.b < 1) { this.cloudOut.go(1, 0.25); this.later(0.3, () => (this.cloudOn = false)); }
    this.blow.go(0, 0.2); this.tap.go(0, 0.1); this.handX.to = 0; this.handY.to = 0; this.hy.to = 0; this.lean.to = 0;
    const down = this.arm.x > 0.02 ? 0.35 + 0.55 * Math.min(1, this.arm.x) : 0;
    if (down) this.arm.go(0, down);
    this.gx.to = 0; this.gy.to = 0; this.lids.to = 0; if (this.blinkT > 0.6) this.blinkIn = 0.02;
    this.yaw.to = 0.03; this.pitch.to = -0.04; this.roll.to = this.r(0.03, 0.055) * (this.rnd() < 0.5 ? -1 : 1); this.brow.to = 2.6; this.smile.to = 0.55;
    this.later(down * 0.6 + 0.12, () => (this.speech = { t: 0, text: text.toLowerCase() }));
    this.later(down * 0.6 + 0.3, () => { this.pitch.to = 0.06; }); this.later(down * 0.6 + 0.52, () => { this.pitch.to = -0.02; this.brow.to = 1; });
  }

  // ---------------------------------------------------------------- Zeit
  /** Einen Schritt weiter; lange Pausen (Seite verdeckt) werden übersprungen. */
  tick(dt: number) {
    if (this.still || !(dt > 0)) return;
    dt = Math.min(dt, 0.1);
    for (let n = Math.max(1, Math.round(dt * 120)), h = dt / n; n > 0; n--) this.small(h);
  }
  private small(dt: number) {
    this.t += dt;
    if (this.queue.length) {
      const due = this.queue.filter((q) => q.at <= this.t).sort((a, b) => a.at - b.at);
      if (due.length) { this.queue = this.queue.filter((q) => q.at > this.t); due.forEach((q) => q.f()); }
    }
    // Sprechen: Buchstabe für Buchstabe, mit weichen Übergängen
    if (this.speech) {
      const s = this.speech, i = Math.floor(s.t / 0.085), c = s.text[i];
      if (c == null) { this.speech = null; this.open.to = 0; this.round.to = 0; this.smile.to = 0.9; }
      else { const v = VISEME[c] ?? [0.2, 0.15]; this.open.to = v[0]; this.round.to = v[1]; this.smile.to = 0.45 * (1 - v[1]); }
      s.t += dt;
    }
    // Blinzeln
    this.blinkT += dt; this.blinkIn -= dt;
    if (this.blinkIn <= 0) { this.blinkT = 0; this.blinkIn = this.rnd() < 0.16 ? 0.32 : this.r(2, 5.4); }
    for (const s of [this.yaw, this.pitch, this.roll, this.hx, this.hy, this.lean, this.gx, this.gy, this.lids, this.brow, this.open, this.round, this.smile, this.handX, this.handY]) s.tick(dt);
    for (const s of [this.arm, this.blow, this.tap, this.dot1, this.dot2, this.puff, this.heart, this.cloudOut]) s.tick(dt);
    if (this.beatT >= 0) this.beatT += dt;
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
    const [, mx, my] = armAt(this.arm.x).p;
    this.mugV[0] = lerp(this.mugV[0], (mx - this.mug[0]) / dt, 0.06); this.mugV[1] = lerp(this.mugV[1], (my - this.mug[1]) / dt, 0.06); this.mug = [mx, my];
  }

  // ---------------------------------------------------------------- Haltung aus allen Werten
  private b = 0; private b2 = 0; private ry = 0; private rp = 0; private rr = 0; private sy = 0; private sp = 0; private tx = 0; private ty = 0; private cr = 1; private sr = 0;
  private pose() {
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
  private head(x: number, y: number, o: number[], z?: number, extra = 0) {
    let X = x - HEAD.x, Y = y - HEAD.y;
    const q = 1 - (X / HEAD.rx) ** 2 - (Y / HEAD.ry) ** 2, d = z ?? HEAD.depth * Math.sqrt(q > 0 ? q : 0) + extra;
    X += d * this.sy - X * this.sy * this.sy * 0.25; Y += d * this.sp;
    const ax = X + HEAD.x - NECK.x, ay = Y + HEAD.y - NECK.y;
    o[0] = NECK.x + ax * this.cr - ay * this.sr + this.tx; o[1] = NECK.y + ax * this.sr + ay * this.cr + this.ty;
  }
  /** Punkt auf dem Oberkörper: atmet, steht aber fest an der Tischkante. */
  private body(x: number, y: number, o: number[]) {
    const w = clamp((TABLE - y) / 265), k = w * w * (3 - 2 * w), chest = 4 * w * (1 - w);
    o[0] = x + this.lean.x * k + (x - 654) * 0.012 * this.b * chest; o[1] = y - 1.5 * this.b * k;
  }

  // ---------------------------------------------------------------- Zeichnen
  draw(m: Mesh) {
    m.clear(); this.pose();
    const t = this.t, on = this.still ? 0 : 1, H = this.head.bind(this), B = this.body.bind(this), Q = [0, 0], R = [0, 0];
    // Sterne funkeln, Pflanze wiegt sich
    ([[216, 380], [964, 312], [992, 473]] as const).forEach(([cx, cy], i) => {
      const p = (t / (3.1 + i * 0.8) + i * 0.37) % 1, k = 1 + on * (0.16 * Math.sin(p * 2 * Math.PI) - 0.1 * Math.max(0, Math.sin(p * 4 * Math.PI))), r = on * 0.12 * Math.sin(p * 2 * Math.PI + 1), c = Math.cos(r) * k, s = Math.sin(r) * k;
      put(m, `star${i}`, 1, 1, (x, y, o) => { o[0] = cx + (x - cx) * c - (y - cy) * s; o[1] = cy + (x - cx) * s + (y - cy) * c; }, 0.8 + 0.2 * k);
    });
    const leaf = on * (1.3 * noise(t * 0.42, 8) + 0.5 * noise(t * 1.1, 9));
    put(m, 'plant', 4, 10, (x, y, o) => { const w = clamp((770 - y) / 56); o[0] = x + leaf * w * w * 1.6; o[1] = y + leaf * w * (x - 349) * 0.018; });
    if (this.cloudOn) this.cloud(m);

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
    const jaw = this.open.x * (4.2 - 1.6 * this.round.x);
    put(m, 'face', 10, 14, (x, y, o) => H(x, y + jaw * step(y, 436, 470) * (1 - 0.5 * Math.min(1, Math.abs(x - 658) / 60)), o));
    const bt = this.blinkT, lid = clamp(Math.max(this.lids.x, bt < 0.075 ? inOut(bt / 0.075) : bt < 0.12 ? 1 : bt < 0.27 ? 1 - inOut((bt - 0.12) / 0.15) : 0) * on);
    const dart = on * 0.35, gx = this.gx.x + dart * noise(t * 1.7, 10) * (this.gx.to ? 0.5 : 1), gy = this.gy.x + dart * 0.5 * noise(t * 1.5, 11), eye: Warp = (x, y, o) => H(x, y, o);
    let li = 0;
    while (li < LIDS.length - 2 && lid > LIDS[li + 1]) li++;
    const lt = clamp((lid - LIDS[li]) / (LIDS[li + 1] - LIDS[li])), la = step(lt, 0.02, 0.98);
    for (const e of [0, 1]) {
      put(m, `ball${e}`, 3, 2, eye);
      put(m, `iris${e}`, 2, 2, (x, y, o) => H(x + gx, y + gy, o), 1, `ball${e}`, gx, gy);
      put(m, `glint${e}`, 1, 1, (x, y, o) => H(x + gx * 0.8, y + gy * 0.8, o), 1, `ball${e}`, gx * 0.8, gy * 0.8);
      put(m, `lid${e}_${li}`, 4, 3, eye, Math.min(1, 2 - 2 * la)); put(m, `lid${e}_${li + 1}`, 4, 3, eye, Math.min(1, 2 * la));
    }
    put(m, 'nose', 2, 3, (x, y, o) => H(x, y, o, undefined, 7 * step(y, 385, 415)));
    let mi = 0, best = 9;
    const mo = clamp(this.open.x), mr = clamp(this.round.x), mk = clamp(this.smile.x);
    MOUTHS.forEach((q, i) => { const d = Math.abs(q[0] - mo) + 0.5 * Math.abs(q[1] - mr) + 0.12 * Math.abs(q[2] - mk); if (d < best) { best = d; mi = i; } });
    put(m, `m${mi}`, 5, 2, (x, y, o) => H(x, y, o, undefined, 2));
    const bw = this.brow.x - 1.2 * lid * (bt < 0.3 ? 1 : 0) - 0.5 * mk;
    put(m, 'brow0', 4, 1, (x, y, o) => H(x, y - bw * (0.7 + 0.3 * step(x, 620, 650)), o)); put(m, 'brow1', 4, 1, (x, y, o) => H(x, y - bw * (0.7 + 0.3 * step(x, 700, 670)), o));
    put(m, 'cap', 12, 8, eye);
    // Locken: oben fest, unten schwingen sie
    for (const k of [0, 1]) {
      const s = this.sway[k], y0 = k ? 392 : 386, len = 106;
      put(m, k ? 'lockR' : 'lockL', 3, 16, (x, y, o) => {
        const u = clamp((y - y0) / len), w = Math.pow(u, 1.45), f = step(y, 372, 420);
        const q = 1 - ((x - HEAD.x) / HEAD.rx) ** 2 - ((y - HEAD.y) / HEAD.ry) ** 2, z = lerp(HEAD.depth * Math.sqrt(q > 0 ? q : 0), 15, f);
        H(x - len * (s.a * w + s.b * (w * u - 0.4 * u)), y - len * 0.5 * s.a * s.a * w, o, z);
      });
    }

    // Arm auf dem Kochbuch: Schulter atmet mit, die Hand bewegt sich auf der Seite
    const hx = this.handX.x, hy = this.handY.x, tp = this.tap.x;
    put(m, 'armB', 12, 12, (x, y, o) => {
      const a = 1 / ((x - SHOULDER_L.x) ** 2 + (y - SHOULDER_L.y) ** 2 + 300), b = 1 / ((x - ELBOW_L.x) ** 2 + (y - ELBOW_L.y) ** 2 + 300), c = x > 862 ? 1 : 1 / ((x - HAND_L.x) ** 2 + (y - HAND_L.y) ** 2 + 300), s = x > 862 ? 1 : a + b + c;
      const wa = x > 862 ? 0 : a / s, wb = x > 862 ? 0 : b / s, wc = c / s;
      B(x, Math.min(y, 640), Q);
      o[0] = x + (Q[0] - x) * wa + hx * (0.35 * wb + wc); o[1] = y + (Q[1] - Math.min(y, 640)) * (wa + 0.35 * wb) + hy * (0.3 * wb + wc) - tp * 3.4 * step(x, 888, 925) * step(y, 775, 752);
    });

    // Trinkarm: Die beiden nächsten Zeichnungen gehen ineinander über. Vorher bringt sie das Netz zur Deckung,
    // Knochen für Knochen: Oberarm (hinten), dann Unterarm mit Hand und Becher (vorn)
    const A = armAt(this.arm.x), calm = 1 - step(this.arm.x, 0, 0.4), mvx = on * calm * 0.5 * noise(t * 0.33, 12), mvy = -1.0 * this.b2 * (0.55 + 0.45 * calm);
    const [, mx, my, ex, ey, wx, wy, tilt] = A.p, S = SHOULDER_R, E = { x: ex, y: ey + mvy * 0.6 }, W = { x: wx + mvx, y: wy + mvy };
    const both = [[A.i, Math.min(1, 2 - 2 * A.t)], [A.i + 1, Math.min(1, 2 * A.t)]];
    for (const [n, al] of both) {
      const up = bone(S, { x: ARM[n][3], y: ARM[n][4] }, S, E);
      put(m, `up${n}`, 8, 10, (x, y, o) => {
        B(x, Math.min(y, 640), Q); const w = step(up(x, y, o), 0, 0.45);
        o[0] = lerp(Q[0], o[0], w); o[1] = lerp(y + Q[1] - Math.min(y, 640), o[1], w);
      }, al);
    }
    for (const [n, al] of both) {
      const F = ARM[n], fore = bone({ x: F[3], y: F[4] }, { x: F[5], y: F[6] }, E, W), c = Math.cos(tilt - F[7]), s = Math.sin(tilt - F[7]);
      put(m, `arm${n}`, 10, 12, (x, y, o) => {
        const w = step(fore(x, y, o), 0.9, 1.3), X = x - F[1], Y = y - F[2];
        o[0] = lerp(o[0], mx + mvx + X * c - Y * s, w); o[1] = lerp(o[1], my + mvy + X * s + Y * c, w);
      }, al);
    }
    this.steam(m, mx + mvx, my + mvy);
  }

  /** Gedankenwolke: Punkte und Wolke poppen auf, das Herz schlägt („bu-bumm“). */
  private cloud(m: Mesh) {
    const [dx, dy, side] = SPOTS[this.spot], out = this.cloudOut.x, t = this.t, on = this.still ? 0 : 1;
    const fl = on * 2.2 * Math.sin(t * 1.5), fx = on * 1.4 * Math.sin(t * 0.9);
    const at = (name: string, cx: number, cy: number, k: number, lift: number, al: number) => {
      const px = side > 0 ? 1308 - cx - dx : cx + dx, flip = side > 0 && name !== 'c_heart' ? -k : k;
      put(m, name, 1, 1, (x, y, o) => { o[0] = px + (x - cx) * flip + fx; o[1] = cy + dy + (y - cy) * k + fl - lift; }, al);
    };
    const g = 1 - 0.25 * out, a = 1 - out;
    at('c_dot2', 556.5, 424, this.dot2.x * g, 0, a * clamp(this.dot2.x * 2)); at('c_dot1', 539, 419, this.dot1.x * g, 2 * out, a * clamp(this.dot1.x * 2)); at('c_puff', PUFF.x, PUFF.y, this.puff.x * g, 6 * out, a * clamp(this.puff.x * 2));
    let beat = 0;
    if (this.beatT >= 0) { const p = this.beatT % 1.05, hit = (c: number, w: number) => Math.exp(-(((p - c) / w) ** 2)); beat = 0.2 * hit(0.16, 0.075) + 0.12 * hit(0.4, 0.085); }
    at('c_heart', PUFF.x, PUFF.y, this.heart.x * (1 + beat) * g, 6 * out, a * clamp(this.heart.x * 2));
  }

  /** Dampf: zwei Schwaden, die sich nach oben schlängeln; beim Pusten weichen sie aus. */
  private steam(m: Mesh, mx: number, my: number) {
    const t = this.t, s = SPRITES.steam, fade = 1 - step(this.arm.x, 0.95, 1.3), bl = this.blow.x, n = 22;
    if (fade <= 0.01) return;
    ([[-8, 46, 0, 0.27, 8], [7, 57, 1.7, 0.23, 9.5], [0, 38, 3.4, 0.31, 6.5]] as const).forEach(([x0, h, ph, f, wd], k) => {
      const base = m.nv;
      for (let j = 0; j <= n; j++) {
        const u = j / n, v = 1 - u; // v: Höhe über dem Tee
        const wave = Math.sin(2 * Math.PI * (v * 1.15 - t * f) + ph) * (1.5 + 4.6 * v) + 1.6 * noise(v * 3 - t * 0.7, 20 + k) * v;
        const cx = mx + x0 + wave - this.mugV[0] * 0.1 * v + bl * (10 + 34 * v) * v, cy = my - 3 - h * 1.07 * v * (1 - 0.35 * bl) - this.mugV[1] * 0.07 * v;
        const w = wd * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1))) * (1 + 0.5 * bl * v), al = fade * (k === 2 ? 0.4 : 0.72) * (0.72 + 0.28 * noise(v * 2.2 - t * 0.55, 30 + k)) * (1 - 0.55 * bl * v);
        for (let i = 0; i <= 2; i++) {
          const o = m.nv++ * STRIDE;
          m.v[o] = cx + (i - 1) * w; m.v[o + 1] = cy;
          m.v[o + 2] = (s[0] + 0.5 + ((s[2] - 1) * i) / 2) / ATLAS_W; m.v[o + 3] = (s[1] + 0.5 + (s[3] - 1) * u) / ATLAS_H;
          m.v[o + 4] = WHITE[0]; m.v[o + 5] = WHITE[1]; m.v[o + 6] = al; m.v[o + 7] = 1;
        }
      }
      quads(m, base, 2, n);
    });
  }
}
