import { ARMS, ATLAS_H, ATLAS_W, GAZE, LIDS, MOUTHS, SPRITES } from './cuttingArt.ts';
import { type Art, bone, type Box, clamp, type Ease, inOut, lerp, type Mesh, noise, P, type Pt, Puppet, put, Spring, step, Tween, type Warp } from './puppet.ts';

// Vicky beim Schneiden (Ladebildschirm). Sie hebt das Messer, schiebt die Möhre nach und schneidet; jede Scheibe kippt zur Seite,
// schiebt die Reihe weiter und landet am Ende auf dem Haufen. Ist die Möhre aufgebraucht, holt sie unter dem Tisch eine neue.
// Kopf und Körper stehen in puppet.ts, gezeichnet ist alles in tools/vicky/schneiden.py.

/** Bildausschnitt */
export const VB: Box = { x: 207, y: 165, w: 872, h: 707 };
export const ART: Art = { sprites: SPRITES, w: ATLAS_W, h: ATLAS_H, mouths: MOUTHS };

// Punkte stehen hier wie in der Zeichnung (schneiden.py); at() rechnet sie ins Bild um
const K = 1.07;
const at = (x: number, y: number): Pt => ({ x: (x - 675) * K + 656, y: (y - 797) * K + 797 });
const SHOULDER = [at(592, 562), at(756, 562)];
const GRIP = at(582, 775); // Mitte des Messergriffs
const REACH = 109.3; // so weit rechts davon liegt die Messerspitze
const HOLD = at(742, 786); // hier greift die andere Hand die Möhre
const CROWN = at(777, 788); // Ansatz des Möhrengrüns
const MID = at(675, 797); // um diesen Punkt sind Scheiben und Schnittfläche gezeichnet

const CUT = 641; // hier trennt das Messer
const THICK = 5.6; // Dicke einer Scheibe
const FRESH = 36; // so viel länger ist eine neue Möhre
/** Mitte und Halbmesser der Möhre an der Stelle x */
const girth = (x: number): [number, number] => [802.5 - 0.082 * (x - CUT), 14 + 0.059 * (x - CUT)];

// Lage einer Scheibe: Mitte x, y und Bild der Fallfolge (0 aufrecht, 1–5 lehnt, 10 liegt, 11–13 liegt schräg)
type Lie = readonly [number, number, number];
const TILT = [5, 11, 20, 28, 37, 46, 56, 66, 75, 83, 90, 90, 90, 90].map((a) => Math.cos((a * Math.PI) / 180));
/** Plätze der Reihe, vom Messer weg */
const ROW: Lie[] = [[620.8, 807.7, 1], [601.6, 807.7, 3], [582.9, 808.4, 5], [562, 819.7, 10], [540, 817, 10]];
/** Plätze im Haufen, in der Reihenfolge, in der er wächst: unten hinten, unten vorn, zweite Lage, dritte Lage, Spitze */
const HEAP: Lie[] = [
  [515, 811, 10], [501, 812, 11], [529, 812, 12], [508, 818, 13], [522, 818.5, 10], [535, 817.5, 12], [497, 817, 11],
  [525, 807, 10], [500, 808, 11], [512, 806.5, 12], [507, 803, 10], [519, 802, 13], [513, 798.5, 12],
];

/** Ein Bild des Ärmels mit seinem Ellbogen und Handgelenk; from: ab hier wird es auf dem Weg der Hand (CARRY) gezeigt */
type Arm = { name: string; E: Pt; W: Pt; from: number };
const FROM = [-1, 0.33, 1.45, 1.74];
const SLEEVE: Arm[][] = [[{ name: 'armK', E: at(519, 688), W: at(541.25, 723.25), from: -1 }], ARMS.map(([ex, ey, wx, wy], i) => ({ name: `armH${i}`, E: { x: ex, y: ey }, W: { x: wx, y: wy }, from: FROM[i] }))];
const REST = [SLEEVE[0][0], SLEEVE[1][0]]; // so liegen die Arme im Standbild

const drop: Ease = (t) => t * t * (0.6 + 0.4 * t);
const fall: Ease = (t) => t * t;
const easeOut: Ease = (t) => 1 - (1 - t) * (1 - t);

class Slice {
  a: Lie; b: Lie; t = 1; d = 1; wait = 0; arc = 0; f: Ease = easeOut; place = -1;
  r: number; name: string;
  /** Deckkraft; gone: liegt unter einer anderen und verschwindet */
  al = 1; gone = false;
  /** name: eigenes Bild, solange sie liegt */
  constructor(r: number, lie: Lie, place = -1, name = '') { this.r = r; this.a = this.b = lie; this.place = place; this.name = name; }
  go(to: Lie, d: number, wait: number, f: Ease, arc = 0) { this.a = this.lie(); this.b = to; this.t = 0; this.d = d; this.wait = wait; this.f = f; this.arc = arc; }
  tick(dt: number) { if (this.gone) this.al = Math.max(0, this.al - 4 * dt); if (this.wait > 0) this.wait -= dt; else if (this.t < 1) this.t = Math.min(1, this.t + dt / this.d); }
  lie(): Lie {
    const k = this.t >= 1 ? 1 : this.f(this.t), { a, b } = this;
    return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - this.arc * 4 * this.t * (1 - this.t), lerp(a[2], b[2], k)];
  }
}

// Weg der Hand beim Möhrenholen: Versatz x, y, Drehung, Ellbogen x, y. 0 = auf dem Brett, 1 = angehoben, 2 = unter dem Tisch
const CARRY = [[0, 0, 0, 0, 0], [0, -27, -0.04, 5, -18], [-8, -43, -0.08, 8, -32], [-18, -4, -0.1, 2, -12], [-26, 104, -0.12, -9, 14]];
function carryAt(c: number) {
  const x = clamp(c, 0, 2) * 2, i = Math.min(3, Math.floor(x)), t = x - i, p0 = CARRY[Math.max(0, i - 1)], p1 = CARRY[i], p2 = CARRY[i + 1], p3 = CARRY[Math.min(4, i + 2)];
  return p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
}
/** Wie bone(), aber gedehnt wird nur die Mitte: Falten am Ellbogen und Ärmelende behalten ihre Form. */
function forearm(A: Pt, B: Pt, A2: Pt, B2: Pt): Warp {
  const L = Math.hypot(B.x - A.x, B.y - A.y), ux = (B.x - A.x) / L, uy = (B.y - A.y) / L, M = Math.hypot(B2.x - A2.x, B2.y - A2.y), vx = (B2.x - A2.x) / M, vy = (B2.y - A2.y) / M;
  return (x, y, o) => {
    const X = x - A.x, Y = y - A.y, a = X * ux + Y * uy, q = Y * ux - X * uy, d = a + (M - L) * step(a / L, 0.05, 1);
    o[0] = A2.x + vx * d - vy * q; o[1] = A2.y + vy * d + vx * q;
  };
}
/** Dreht um A und verschiebt. */
function turn(A: Pt, a: number, dx: number, dy: number): Warp {
  const c = Math.cos(a), s = Math.sin(a);
  return (x, y, o) => { const X = x - A.x, Y = y - A.y; o[0] = A.x + dx + X * c - Y * s; o[1] = A.y + dy + X * s + Y * c; };
}

const WORK = { yaw: -0.04, pitch: 0.23, roll: -0.045, sink: 8.56, smile: 0.15 }; // Kopfhaltung über dem Brett; sink: so weit senkt sich der Kopf dabei

export class Cutting extends Puppet {
  /** Blick: 1 auf die Hände, 0 geradeaus */
  gaze = new Spring(1, 26, 1);
  // Messer: Hand und Spitze einzeln gehoben, vor und zurück gezogen, zur Seite geschoben
  lift = new Tween(0); tip = new Tween(0); pull = new Tween(0); side = new Tween(0);
  // Möhre: abgeschnitten bis cut, nachgeschoben um feed; die Hand rückt mit (hold) und greift um (grip)
  cut = CUT; feed = new Tween(0); hold = new Tween(0); grip = new Tween(0); carry = new Tween(0); leaf = 0;
  slices: Slice[]; heap = 0;
  hop = new Spring(0, 70, 0.22); wag = new Spring(0, 15, 0.28);
  /** Schnitte insgesamt und seit der letzten Pause */
  cuts = 0; private since = 0; private rest = 4; private pause = 0;
  private feedX = 0; private feedV = 0;

  constructor(rnd?: () => number) {
    super(rnd);
    this.springs.push(this.gaze, this.hop, this.wag); this.tweens.push(this.lift, this.tip, this.pull, this.side, this.feed, this.hold, this.grip, this.carry);
    for (const [s, x] of [[this.yaw, WORK.yaw], [this.pitch, WORK.pitch], [this.roll, WORK.roll], [this.hy, WORK.sink], [this.smile, WORK.smile]] as const) s.x = s.to = x;
    for (const h of this.hoop) h.a = -WORK.roll;
    // im Standbild liegen schon fünf Scheiben
    this.slices = [new Slice(10, ROW[4], 4, 'flat0'), new Slice(12, ROW[3], 3, 'flat1'), new Slice(12.4, ROW[2], 2), new Slice(13.2, ROW[1], 1), new Slice(13.9, ROW[0], 0)];
    this.blinkIn = 2.2;
    this.later(0.45, () => this.go());
  }

  /** Sie schneidet fast immer: volle Bildrate. */
  get busy() { return true; }

  // ---------------------------------------------------------------- Regie
  /** Wie es weitergeht: schneiden, umgreifen, kurz aufschauen oder eine neue Möhre holen. */
  private go() {
    const home = Math.min(0, 20 - this.feed.b), n = Math.floor((this.hold.b + 26) / THICK);
    if (n < 1 && home + 26 < 2 * THICK) return this.fetch();
    if (this.since >= this.rest) { this.since = 0; this.rest = 5 + Math.floor(this.rnd() * 4); this.grab(home); return this.pause++ % 2 ? this.read() : this.smileUp(); }
    if (n < 1) { this.grab(home); return this.later(0.34, () => this.go()); }
    this.chop(Math.min(n, this.rest - this.since));
  }
  /** Umgreifen: Die Hand rutscht auf der Möhre zurück, das Messer hält sie solange fest. */
  private grab(home: number) {
    if (home - this.hold.b < 2) return;
    this.grip.go(1, 0.09); this.hold.go(home, 0.26); this.later(0.2, () => this.grip.go(0, 0.12));
  }

  /** n Schnitte: heben, nachschieben, fallen lassen. */
  private chop(n: number) {
    const q = this.r(0.93, 1.08), high = this.lift.x > 20, up = (high ? 0.24 : 0.35) * q; // high: Das Messer ist schon oben
    if (!high) { this.lift.go(this.r(27, 31), 0.24 * q); this.later(0.035, () => this.tip.go(this.r(45, 51), 0.23 * q)); }
    this.pull.go(-3.5, 0.2 * q);
    this.later(high ? 0.03 : 0.16 * q, () => { this.feed.go(this.cut - CUT + THICK, 0.17 * q); this.hold.go(this.hold.b - THICK, 0.17 * q); });
    this.later(up, () => { this.split(); this.tip.go(0, 0.12, drop); this.pull.go(4, 0.13); });
    this.later(up + 0.025, () => this.lift.go(0, 0.125, drop));
    this.later(up + 0.115, () => this.hit());
    this.later(up + 0.2, () => (n > 1 ? this.chop(n - 1) : this.go()));
  }
  /** Das Stück vor dem Messer wird zur Scheibe. */
  private split() {
    const [y, r] = girth(this.cut);
    this.slices.push(new Slice(r, [this.cut - this.feed.b + 2.9, y - 0.25, 0]));
    this.cut += THICK;
  }
  /** Das Messer trifft aufs Brett: Die neue Scheibe kippt und schiebt die Reihe weiter. */
  private hit() {
    this.cuts++; this.since++;
    this.hop.v -= 95; this.wag.v += 1.1; this.pitch.v += 0.16; this.hy.v += 7;
    const s = this.slices[this.slices.length - 1];
    this.shove(0); s.place = 0; s.go(this.tilted(ROW[0]), 0.13, 0, fall);
  }
  /** Macht Platz p in der Reihe frei. */
  private shove(p: number) {
    const s = this.slices.find((x) => x.place === p);
    if (!s) return;
    if (p === 4) return this.pile(s, 0.1, 9);
    this.shove(p + 1); s.place = p + 1;
    s.go(this.tilted(ROW[p + 1]), p === 2 ? 0.2 : 0.15, 0.015 + 0.025 * p, p === 2 ? fall : easeOut);
  }
  private tilted(l: Lie): Lie { return l[2] >= 10 ? [l[0] + this.r(-1.2, 1.2), l[1] + this.r(-0.6, 0.4), 10 + (this.rnd() < 0.5 ? 0 : 1 + Math.floor(this.rnd() * 3))] : l; }
  /** Ab auf den Haufen. Ist er voll, landet sie oben, und die Scheibe darunter verschwindet. */
  private pile(s: Slice, wait: number, arc: number) {
    const [x, y, f] = s.lie();
    s.a = s.b = [x + this.push(s) / K, y, f]; s.t = 1;
    const n = HEAP.length, h = this.heap++, i = h < n ? h : n - 1 - ((h - n) % 3), old = this.slices.find((x) => x.place === 10 + i), p = HEAP[i];
    s.place = 10 + i;
    s.go(p, 0.2 + Math.abs(s.b[0] - p[0]) * 0.0022, wait, inOut, arc + Math.max(0, s.b[1] - p[1]) * 0.35);
    if (old) { old.place = -2; this.later(wait + 0.4, () => (old.gone = true)); }
  }

  /** So weit schiebt die Klinge eine Scheibe der Reihe gerade zur Seite. */
  push(s: Slice) { return s.place >= 0 && s.place < 3 ? 0.85 * this.side.x : 0; }

  private look(gaze: number, x: number, yaw: number, pitch: number, roll: number, sink: number) {
    if (Math.abs(this.gaze.to - gaze) > 0.3 && this.blinkT > 0.5) this.blinkIn = 0; // große Blickwechsel gehen mit einem Blinzeln einher
    this.later(0.07, () => { this.gaze.to = gaze; this.gx.to = x; });
    this.later(0.1, () => { this.yaw.to = yaw; this.pitch.to = pitch; this.roll.to = roll; this.hy.to = sink; });
  }
  private work(smile = WORK.smile) { this.look(1, 0, WORK.yaw, WORK.pitch, WORK.roll, WORK.sink); this.brow.to = 0; this.smile.to = smile; }
  /** Schaut auf und lächelt. */
  private smileUp() {
    this.look(0, 0, 0.02, -0.01, this.r(0.02, 0.05) * (this.rnd() < 0.5 ? -1 : 1), 0); this.later(0.12, () => { this.brow.to = 2.2; this.smile.to = 1; });
    this.later(0.8, () => (this.brow.to = 1)); const end = this.r(1.35, 1.7);
    this.later(end, () => this.work(0.3)); this.later(end + 0.45, () => this.go());
  }
  /** Liest im Kochbuch nach. */
  private read() {
    this.look(0.6, 2.2, 0.27, 0.15, 0.04, 4); this.lean.to = 2.5;
    for (let k = 0; k < 4; k++) this.later(0.5 + k * 0.2, () => (this.gx.to = 1.8 + k * 0.8));
    this.later(1.3, () => { this.gx.to = 2; this.pitch.to = 0.21; this.brow.to = 1.6; this.smile.to = 0.6; }); this.later(1.52, () => (this.pitch.to = 0.13)); // „ah, ja.“
    this.later(1.85, () => { this.work(0.25); this.lean.to = 0; }); this.later(2.25, () => this.go());
  }
  /** Der Rest der Möhre geht unter den Tisch, eine neue kommt herauf; das Messer schiebt solange die Scheiben zusammen. */
  private fetch() {
    this.since = 0; this.rest = 4 + Math.floor(this.rnd() * 4);
    this.look(0.75, 1.6, 0.1, 0.17, 0.01, 5);
    this.carry.go(2, 1.0);
    this.later(0.4, () => this.side.go(-46, 0.5));
    [4, 3, 2, 1, 0].forEach((p, i) => this.later(0.4 + i * 0.07, () => { const s = this.slices.find((x) => x.place === p); if (s) this.pile(s, 0, 10); }));
    this.later(0.55, () => { this.look(0, 0, 0.03, -0.01, 0.03, 0); this.brow.to = 2; this.smile.to = 0.95; });
    this.later(1.0, () => { this.side.go(0, 0.5); this.lift.go(29, 0.35); this.tip.go(48, 0.35); });
    this.later(0.72, () => this.hold.go(0, 0.6)); this.later(1.08, () => { this.cut = CUT - FRESH; this.feed.set(-FRESH); this.leaf ^= 1; }); // sieht man nicht, die Hand ist unter dem Tisch
    this.later(1.15, () => this.carry.go(0, 1.0));
    this.later(1.6, () => this.work(0.35));
    this.later(2.1, () => { this.hop.v -= 40; this.wag.v -= 2; });
    this.later(2.12, () => this.go());
  }

  protected after(dt: number) {
    for (const s of this.slices) s.tick(dt);
    if (this.slices.some((s) => !s.al)) this.slices = this.slices.filter((s) => s.al);
    // das Grün wippt nach, wenn sich die Möhre bewegt
    const x = -this.feed.x * K + carryAt(this.carry.x)[0] + 0.6 * carryAt(this.carry.x)[1], v = (x - this.feedX) / dt;
    if (Math.abs(v) < 900) this.wag.v += clamp((v - this.feedV) * 0.012, -0.6, 0.6);
    this.feedX = x; this.feedV = Math.abs(v) < 900 ? v : 0;
  }

  // ---------------------------------------------------------------- Zeichnen
  draw(m: Mesh) {
    m.clear(); this.pose();
    const on = this.still ? 0 : 1;
    this.stars(m, [[256, 372], [1030, 300], [1052, 452]]);
    this.figure(m);

    // Messer samt Hand: Hand und Spitze sind einzeln gehoben, daraus folgt die Neigung
    const up = this.lift.x, idle = on * (1 - step(up, 0, 6)) * 0.35 * noise(this.t * 0.6, 21), a = Math.asin(clamp((up - this.tip.x) / REACH, -0.5, 0.5));
    const knife = turn(GRIP, a, this.pull.x + this.side.x + idle, -up - 0.4 * this.b2);
    knife(REST[0].W.x, REST[0].W.y, P);
    const w0 = { x: P[0], y: P[1] }, dx = w0.x - REST[0].W.x, dy = w0.y - REST[0].W.y, e0 = { x: REST[0].E.x + 0.45 * dx - 0.14 * up, y: REST[0].E.y + 0.62 * dy };
    // Möhre samt Hand
    const [cx, cy, ca, ex, ey] = carryAt(this.carry.x), away = this.carry.x > 1, hop = this.hop.x, carried = turn(HOLD, ca, cx, cy);
    const holdX = this.hold.x * K, gripY = -3.2 * this.grip.x - 0.4 * this.b2, hand: Warp = (x, y, o) => carried(x + holdX, y + gripY, o);
    hand(REST[1].W.x, REST[1].W.y, P);
    const w1 = { x: P[0], y: P[1] }, e1 = { x: REST[1].E.x + ex + 0.35 * holdX, y: REST[1].E.y + ey + 0.3 * gripY };
    const jig = 0.35 * hop, feed = -this.feed.x * K, carrot: Warp = (x, y, o) => carried(x + feed, y + jig, o);

    // Ist die Hand unter dem Tisch, wird alles daran an der Tischkante abgeschnitten
    if (!away) m.behind = m.ni;
    if (!away) { // der Schatten endet weich, wo die Möhre endet
      const s = SPRITES.carrotS, x0 = s[4], x1 = x0 + s[2] / s[6], xl = at(this.cut - 12, 0).x;
      put(m, 'carrotS', 2, 1, (x, y, o) => { o[0] = xl + ((x - x0) * (x1 - xl)) / (x1 - x0) + feed; o[1] = y; }, 1 - step(-cy, 0, 26));
    }
    const green = turn(CROWN, this.wag.x * 0.1, 0, 0), [y, r] = girth(this.cut), c = at(this.cut, y), k = r / 14;
    put(m, `green${this.leaf}`, 3, 3, (x, y, o) => { green(x, y, o); carrot(o[0], o[1], o); });
    put(m, 'carrot', 4, 2, carrot, 1, undefined, 0, 0, c.x);
    put(m, 'end', 1, 1, (x, y, o) => carrot(c.x + (x - MID.x) * k, c.y + (y - MID.y) * k, o));
    put(m, 'handH', 4, 4, hand); this.sleeve(m, 1, e1, w1, ca);
    if (away) m.behind = m.ni;

    put(m, 'knife', 2, 2, knife); put(m, 'handK', 4, 4, knife); this.sleeve(m, 0, e0, w0, a);
    this.board(m, hop);
  }

  /** Ärmel aus zwei Knochen: Oberarm und Unterarm, am Ellbogen weich ineinander geblendet. Die Manschette dreht sich ein wenig mit der Hand (a). */
  private sleeve(m: Mesh, i: number, E2: Pt, W2: Pt, a: number) {
    const S = SHOULDER[i], Q = [0, 0], R = [0, 0];
    const arm = ({ name, E, W }: Arm, alpha: number) => {
      const U = bone(S, E, S, E2), F = forearm(E, W, E2, W2), lu = Math.hypot(E.x - S.x, E.y - S.y), lf = Math.hypot(W.x - E.x, W.y - E.y);
      const bx = (E.x - S.x) / lu + (W.x - E.x) / lf, by = (E.y - S.y) / lu + (W.y - E.y) / lf, bl = Math.hypot(bx, by);
      put(m, name, 10, 18, (x, y, o) => {
        this.body(x, Math.min(y, 640), Q);
        const u = step(U(x, y, o), 0, 0.45), ax = lerp(Q[0], o[0], u), ay = lerp(y + Q[1] - Math.min(y, 640), o[1], u), w = step(((x - E.x) * bx + (y - E.y) * by) / bl, -17, 17);
        F(x, y, R); o[0] = lerp(ax, R[0], w); o[1] = lerp(ay, R[1], w);
      }, alpha);
    };
    // an der Grenze gehen zwei Bilder kurz ineinander über
    const list = SLEEVE[i], c = i ? this.carry.x : 0, D = 0.06;
    let k = 0; while (k < list.length - 1 && c > list[k + 1].from - D) k++;
    const t = step(c, list[k].from - D, list[k].from + D);
    if (t < 1) arm(list[k - 1], Math.min(1, 2 - 2 * t));
    arm(list[k], Math.min(1, 2 * t));
    put(m, `trim${i}`, 2, 6, (x, y, o) => this.body(x, y, o));
    const { E, W } = REST[i];
    let d = Math.atan2(W2.y - E2.y, W2.x - E2.x) - Math.atan2(W.y - E.y, W.x - E.x);
    d = Math.atan2(Math.sin(d), Math.cos(d));
    put(m, i ? 'cuffH' : 'cuffK', 2, 2, turn(W, 0.7 * d + 0.3 * a, W2.x - W.x, W2.y - W.y));
  }

  /** Scheiben: Reihe und Haufen, mit ihrem Schatten. */
  private board(m: Mesh, hop: number) {
    let row = 0, pile = 0;
    for (const s of this.slices) { if (s.place >= 10) pile += s.t >= 1 ? 1 : s.t; else if (s.place >= 0) row++; }
    const shade = (x: number, y: number, kx: number, ky: number, al: number) => { const c = at(595, 824), q = at(x, y); put(m, 'rowS', 1, 1, (X, Y, o) => { o[0] = q.x + (X - c.x) * kx; o[1] = q.y + (Y - c.y) * ky; }, al); };
    if (pile) shade(509, 823, 0.45 + 0.02 * Math.min(8, pile), 1, Math.min(1, pile / 3));
    shade(595, 824, 1, 1, Math.min(1, row / 3));
    for (const s of this.slices) {
      const [x, y, f] = s.lie(), i = Math.round(f), lay = i >= 9, own = !!s.name && lay, k = own ? 1 : s.r / 14, c = at(x + this.push(s) / K, y + (14 - s.r) * TILT[i]), j = s.place >= 10 ? 0.25 * hop : (0.5 + 0.3 * Math.abs(s.place - 1)) * hop;
      put(m, own ? s.name : `fall${i}`, 1, 1, (X, Y, o) => { o[0] = c.x + (X - MID.x) * k; o[1] = c.y + (Y - MID.y) * k + Math.min(0, j); }, s.al);
    }
  }

  protected eyes(m: Mesh, lid: number) {
    const t = this.t, on = this.still ? 0 : 1, g = clamp(this.gaze.x), H: Warp = (x, y, o) => this.head(x, y, o);
    const dx = this.gx.x + on * 0.3 * noise(t * 1.7, 10), dy = this.gy.x + 5.1 * g + on * 0.15 * noise(t * 1.5, 11);
    // zwei Nachbarbilder gehen ineinander über: beim Blinzeln die Lidstellungen, sonst die Blickhöhen
    const near = (list: number[], v: number) => { let i = 0; while (i < list.length - 2 && v > list[i + 1]) i++; return [i, step(clamp((v - list[i]) / (list[i + 1] - list[i])), 0.02, 0.98)]; };
    const [gi, gt] = near(GAZE, g), [li, lt] = near(LIDS, lid), gn = gt > 0.5 ? gi + 1 : gi;
    const pair: [string, number][] = lid > 0.02 ? [[`${gn}_${li}`, lt], [`${gn}_${li + 1}`, 1 - lt]] : [[`${gi}_0`, gt], [`${gi + 1}_0`, 1 - gt]];
    for (const e of [0, 1]) {
      const ball = `ball${e}_${gn}`;
      put(m, ball, 3, 2, H);
      put(m, `iris${e}`, 2, 2, (x, y, o) => H(x + dx, y + dy, o), 1, ball, dx, dy);
      put(m, `glint${e}`, 1, 1, (x, y, o) => H(x + dx * 0.8, y + dy * 0.8, o), 1 - step(g, 0.3, 0.8), ball, dx * 0.8, dy * 0.8);
      for (const [n, away] of pair) put(m, `lid${e}_${n}`, 4, 3, H, Math.min(1, 2 - 2 * away));
    }
  }
}
