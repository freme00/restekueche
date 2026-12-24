import { ARM, ATLAS_H, ATLAS_W, LIDS, MOUTHS, SPRITES } from './vickyArt.ts';
import { type Art, type Box, bone, clamp, inOut, lerp, Mesh, noise, outBack, Puppet, put, quads, Spring, step, STRIDE, Tween, type Warp } from './puppet.ts';

// Vicky am Tresen: Regie und alles, was nur zu diesem Bild gehört (Teebecher, Kochbuch, Gedankenwolke).
// Kopf und Körper stehen in puppet.ts. Der Trinkarm ist in jeder Haltung eigens gezeichnet.

/** Bildausschnitt */
export const VB: Box = { x: 25, y: 165, w: 1155, h: 707 };
export const ART: Art = { sprites: SPRITES, w: ATLAS_W, h: ATLAS_H, mouths: MOUTHS };

const SHOULDER_R = { x: 567, y: 545.6 }; // ihr rechter Arm (im Bild links), hält den Becher
const SHOULDER_L = { x: 742.7, y: 545.6 };
const ELBOW_L = { x: 779, y: 710.3 };
const HAND_L = { x: 902, y: 741.4 }; // liegt auf dem Kochbuch
const PUFF = { x: 474, y: 412 }; // Gedankenwolke

// Trinkarm: 0 Ruhe, 1 Becher am Mund, 2 gekippt
function armAt(a: number) {
  let i = 0;
  while (i < ARM.length - 2 && a > ARM[i + 1][0]) i++;
  const p = ARM[i], q = ARM[i + 1], t = clamp((a - p[0]) / (q[0] - p[0]));
  return { i, t, p: p.map((v, k) => lerp(v, q[k], t)) };
}

// Mundform je Buchstabe: [offen, rund]
const VISEME: Record<string, [number, number]> = {
  a: [0.85, 0], ä: [0.7, 0], e: [0.45, 0], i: [0.28, 0], o: [0.62, 1], ö: [0.5, 1], u: [0.3, 1], ü: [0.28, 1], y: [0.3, 0.5],
  m: [0, 0], b: [0, 0], p: [0, 0], f: [0.08, 0], v: [0.08, 0], w: [0.1, 0.5], ' ': [0.04, 0], '…': [0, 0], '?': [0, 0], '!': [0, 0],
};

// Stellen der Gedankenwolke: Versatz und Seite (−1 links vom Kopf, 1 rechts)
const SPOTS: [number, number, number][] = [[0, 0, -1], [-8, -26, -1], [2, 20, -1], [0, 8, 1], [-4, 30, 1]];

export class Vicky extends Puppet {
  arm = new Tween(0); blow = new Tween(0);
  handX = new Spring(0, 7, 1); handY = new Spring(0, 9, 0.9); tap = new Tween(0);
  // Wolke: zwei Punkte, Wolke, Herz
  dot1 = new Tween(1); dot2 = new Tween(1); puff = new Tween(1); heart = new Tween(1); cloudOut = new Tween(0);
  beatT = -1; spot = 0; cloudOn = true;
  private mug: number[]; private mugV = [0, 0];
  private last = ''; private sinceSip = 0; private speech: { t: number; text: string } | null = null;
  talking = false;

  constructor(rnd?: () => number) {
    super(rnd);
    this.springs.push(this.handX, this.handY); this.tweens.push(this.arm, this.blow, this.tap, this.dot1, this.dot2, this.puff, this.heart, this.cloudOut);
    this.mug = ARM[0].slice(1, 3);
    this.dream(true);
  }

  /** Bewegt sich gerade etwas, das die volle Bildrate braucht? */
  get busy() {
    return this.blinkT < 0.3 || !!this.speech || [this.arm, this.puff, this.heart, this.cloudOut, this.tap].some((x) => x.moving)
      || [this.yaw, this.pitch, this.roll].some((x) => Math.abs(x.v) > 0.03) || [this.gx, this.gy, this.brow, this.open, this.handX, this.handY].some((x) => Math.abs(x.v) > 1.5);
  }

  // ---------------------------------------------------------------- Regie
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
  protected before(dt: number) {
    // Sprechen: Buchstabe für Buchstabe, mit weichen Übergängen
    if (this.speech) {
      const s = this.speech, i = Math.floor(s.t / 0.085), c = s.text[i];
      if (c == null) { this.speech = null; this.open.to = 0; this.round.to = 0; this.smile.to = 0.9; }
      else { const v = VISEME[c] ?? [0.2, 0.15]; this.open.to = v[0]; this.round.to = v[1]; this.smile.to = 0.45 * (1 - v[1]); }
      s.t += dt;
    }
    if (this.beatT >= 0) this.beatT += dt;
  }
  protected after(dt: number) {
    const [, mx, my] = armAt(this.arm.x).p;
    this.mugV[0] = lerp(this.mugV[0], (mx - this.mug[0]) / dt, 0.06); this.mugV[1] = lerp(this.mugV[1], (my - this.mug[1]) / dt, 0.06); this.mug = [mx, my];
  }

  // ---------------------------------------------------------------- Zeichnen
  draw(m: Mesh) {
    m.clear(); this.pose();
    const t = this.t, on = this.still ? 0 : 1, B = this.body.bind(this), Q = [0, 0];
    this.stars(m, [[216, 380], [964, 312], [992, 473]]);
    // Pflanze wiegt sich
    const leaf = on * (1.3 * noise(t * 0.42, 8) + 0.5 * noise(t * 1.1, 9));
    put(m, 'plant', 4, 10, (x, y, o) => { const w = clamp((770 - y) / 56); o[0] = x + leaf * w * w * 1.6; o[1] = y + leaf * w * (x - 349) * 0.018; });
    if (this.cloudOn) this.cloud(m);

    this.figure(m);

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

  protected eyes(m: Mesh, lid: number) {
    const t = this.t, dart = this.still ? 0 : 0.35, gx = this.gx.x + dart * noise(t * 1.7, 10) * (this.gx.to ? 0.5 : 1), gy = this.gy.x + dart * 0.5 * noise(t * 1.5, 11), H: Warp = (x, y, o) => this.head(x, y, o);
    let li = 0;
    while (li < LIDS.length - 2 && lid > LIDS[li + 1]) li++;
    const lt = clamp((lid - LIDS[li]) / (LIDS[li + 1] - LIDS[li])), la = step(lt, 0.02, 0.98);
    for (const e of [0, 1]) {
      put(m, `ball${e}`, 3, 2, H);
      put(m, `iris${e}`, 2, 2, (x, y, o) => H(x + gx, y + gy, o), 1, `ball${e}`, gx, gy);
      put(m, `glint${e}`, 1, 1, (x, y, o) => H(x + gx * 0.8, y + gy * 0.8, o), 1, `ball${e}`, gx * 0.8, gy * 0.8);
      put(m, `lid${e}_${li}`, 4, 3, H, Math.min(1, 2 - 2 * la)); put(m, `lid${e}_${li + 1}`, 4, 3, H, Math.min(1, 2 * la));
    }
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
          m.v[o + 4] = m.white[0]; m.v[o + 5] = m.white[1]; m.v[o + 6] = al; m.v[o + 7] = 1;
        }
      }
      quads(m, base, 2, n);
    });
  }
}
