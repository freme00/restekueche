import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SPRITES as CUT_SPRITES } from '../src/cuttingArt.ts';
import { ART as CUT_ART, Cutting, VB as CUT_VB } from '../src/cuttingRig.ts';
import { type Box, Mesh, type Puppet, STRIDE } from '../src/puppet.ts';
import { ARM, SPRITES } from '../src/vickyArt.ts';
import { ART, VB, Vicky } from '../src/vickyRig.ts';

const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
/** Jeder Punkt muss eine Zahl sein und in der Nähe des Bilds liegen. */
function sane(v: Puppet, m: Mesh, note: string, box: Box = VB, below = 40) {
  v.draw(m);
  assert.ok(m.nv > 1000 && m.nv * STRIDE <= m.v.length && m.ni <= m.i.length, `${note}: ${m.nv} Punkte, ${m.ni} Ecken`);
  for (let k = 0; k < m.nv; k++) {
    const x = m.v[k * STRIDE], y = m.v[k * STRIDE + 1], a = m.v[k * STRIDE + 6];
    if (!(x > box.x - 40 && x < box.x + box.w + 40 && y > box.y - 60 && y < box.y + box.h + below && a > -0.01 && a < 1.3)) assert.fail(`${note}: Punkt ${k} bei ${x}, ${y}, Deckkraft ${a}`);
  }
}

test('Vicky bleibt bei jeder Bildrate heil, auch bei Pausen und Zwischenrufen', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rnd = dice(seed), v = new Vicky(dice(seed + 100)), m = new Mesh(ART), seen = new Set<string>();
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
  const v = new Vicky(dice(3)), m = new Mesh(ART);
  v.still = true; v.tick(1); sane(v, m, 'Ruhebild');
  const s = SPRITES.arm0;
  let hit = false;
  for (let k = 0; k < m.nv; k++) hit ||= Math.hypot(m.v[k * STRIDE] - s[4], m.v[k * STRIDE + 1] - s[5]) < 0.02;
  assert.ok(hit, 'der Arm liegt unverschoben');
  assert.equal(ARM.length, Object.keys(SPRITES).filter((n) => /^arm\d+$/.test(n)).length);
});

test('Beim Schneiden geht es immer weiter: Scheiben fallen, der Haufen wächst, neue Möhren kommen', () => {
  for (let seed = 1; seed <= 6; seed++) {
    const rnd = dice(seed), v = new Cutting(dice(seed + 100)), m = new Mesh(CUT_ART);
    let carrots = 0, away = false, gazeUp = false;
    v.tick(0);
    for (let t = 0; t < 180; ) {
      const dt = [0, 1 / 120, 1 / 60, 1 / 30, 0.09, 4][Math.floor(rnd() * rnd() * 6)];
      v.tick(dt); t += Math.min(dt, 0.1);
      if (v.carry.x > 1.95 && !away) { carrots++; away = true; } if (v.carry.x < 0.05) away = false;
      gazeUp ||= v.gaze.x < 0.05;
      if (rnd() < 0.2) sane(v, m, `Schneiden ${seed}, ${t.toFixed(2)} s`, CUT_VB, 110);
      assert.ok(v.slices.length <= 24, `${v.slices.length} Scheiben sind zu viele`);
      for (const s of v.slices) { const [x, y, f] = s.lie(); if (!(x > 480 && x < 660 && y > 760 && y < 825 && f >= 0 && f <= 13)) assert.fail(`Scheibe bei ${x}, ${y}, Bild ${f}`); }
    }
    assert.ok(v.cuts > 120 && carrots > 8 && v.heap > 100 && gazeUp, `Lauf ${seed}: ${v.cuts} Schnitte, ${carrots} Möhren`);
  }
});

test('Beim Schneiden springt nichts', () => {
  const v = new Cutting(dice(11));
  const last = new Map<object, readonly number[]>(); let hold = 0, side = 0, carry = 0;
  for (let i = 0; i < 60 * 120; i++) {
    v.tick(1 / 60);
    for (const s of v.slices) {
      const [x, y, f] = s.lie(), p = [x + v.push(s) / 1.07, y, f], q = last.get(s); last.set(s, p); // push: so weit schiebt sie das Messer gerade
      if (q && (Math.hypot(p[0] - q[0], p[1] - q[1]) > 8 || Math.abs(p[2] - q[2]) > 2)) assert.fail(`Scheibe springt bei ${v.t.toFixed(2)} s von ${q} nach ${p}`);
    }
    if (Math.abs(v.hold.x - hold) > 3.5 || Math.abs(v.side.x - side) > 4 || Math.abs(v.carry.x - carry) > 0.08) assert.fail(`Hand springt bei ${v.t.toFixed(2)} s`);
    hold = v.hold.x; side = v.side.x; carry = v.carry.x;
  }
});

test('Ruhebild beim Schneiden: Arme, Messer und Scheiben liegen wie gezeichnet', () => {
  const v = new Cutting(dice(3)), m = new Mesh(CUT_ART);
  v.still = true; v.tick(1); sane(v, m, 'Ruhebild', CUT_VB);
  for (const n of ['armK', 'armH0', 'handK', 'handH', 'knife', 'cuffK', 'cuffH']) {
    const s = CUT_SPRITES[n]; let hit = false;
    for (let k = 0; k < m.nv; k++) hit ||= Math.hypot(m.v[k * STRIDE] - s[4], m.v[k * STRIDE + 1] - s[5]) < 0.02;
    assert.ok(hit, `${n} liegt unverschoben`);
  }
  assert.equal(v.slices.length, 5);
});
