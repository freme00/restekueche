import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARM, SPRITES } from '../src/vickyArt.ts';
import { Mesh, STRIDE, VB, Vicky } from '../src/vickyRig.ts';

const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** Jeder Punkt muss eine Zahl sein und in der Nähe des Bilds liegen. */
function sane(v: Vicky, m: Mesh, note: string) {
  v.draw(m);
  assert.ok(m.nv > 1000 && m.nv * STRIDE <= m.v.length && m.ni <= m.i.length, `${note}: ${m.nv} Punkte, ${m.ni} Ecken`);
  for (let k = 0; k < m.nv; k++) {
    const x = m.v[k * STRIDE], y = m.v[k * STRIDE + 1], a = m.v[k * STRIDE + 6];
    if (!(x > VB.x - 40 && x < VB.x + VB.w + 40 && y > VB.y - 60 && y < VB.y + VB.h + 40 && a > -0.01 && a < 1.3)) assert.fail(`${note}: Punkt ${k} bei ${x}, ${y}, Deckkraft ${a}`);
  }
}

test('Vicky bleibt bei jeder Bildrate heil, auch bei Pausen und Zwischenrufen', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rnd = dice(seed), v = new Vicky(dice(seed + 100)), m = new Mesh(), seen = new Set<string>();
    v.tick(0); // erstes Bild: noch keine Zeit vergangen
    for (let t = 0; t < 240; ) {
      const dt = [0, 1 / 120, 1 / 60, 1 / 30, 0.09, 4][Math.floor(rnd() * rnd() * 6)];
      v.tick(dt); t += Math.min(dt, 0.1);
      if (rnd() < 0.004) v.talk(['Bom dia', 'So…', 'Mein Freund!'][Math.floor(rnd() * 3)]);
      if (rnd() < 0.02) v.talk(null);
      if (rnd() < 0.2) sane(v, m, `Lauf ${seed}, ${t.toFixed(2)} s`);
      if (v.arm.x > 1.9) seen.add('trinkt'); if (v.gx.to >= 2 && v.handX.x > 4) seen.add('liest'); if (v.beatT > 2) seen.add('Herz');
    }
    assert.deepEqual([...seen].sort(), ['Herz', 'liest', 'trinkt'], `Lauf ${seed}`);
  }
});

test('Nach dem Sprechen steht der Becher wieder unten und es geht weiter', () => {
  const v = new Vicky(dice(7));
  v.play('sip');
  for (let i = 0; i < 180; i++) v.tick(1 / 60);
  assert.ok(v.arm.x > 1, 'mitten im Trinken');
  v.talk('Tudo bem?');
  for (let i = 0; i < 90; i++) v.tick(1 / 60);
  assert.ok(v.arm.x < 0.01, 'Becher ist unten');
  v.talk(null);
  let moved = false;
  for (let i = 0; i < 60 * 20; i++) { v.tick(1 / 60); moved ||= v.cloudOn || v.arm.x > 0.5 || v.handX.x > 2; }
  assert.ok(moved, 'die nächste Szene beginnt');
});

test('Ruhebild ist genau das gezeichnete Standbild', () => {
  const v = new Vicky(dice(3)), m = new Mesh();
  v.still = true; v.tick(1); sane(v, m, 'Ruhebild');
  const s = SPRITES.arm0;
  let hit = false;
  for (let k = 0; k < m.nv; k++) hit ||= Math.hypot(m.v[k * STRIDE] - s[4], m.v[k * STRIDE + 1] - s[5]) < 0.02;
  assert.ok(hit, 'der Arm liegt unverschoben');
  assert.equal(ARM.length, Object.keys(SPRITES).filter((n) => /^arm\d+$/.test(n)).length);
});
