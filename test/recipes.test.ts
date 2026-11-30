import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchLocal, normalize, hasIngredient } from '../src/recipes.ts';

test('normalize entfernt Mengen und Füllwörter', () => {
  assert.equal(normalize('3 Eier'), 'ei');
  assert.equal(normalize('Rest Feta'), 'feta');
  assert.equal(normalize('200g Spaghetti'), 'nudeln');
  assert.equal(normalize('halbe Zucchini'), 'zucchini');
});

test('hasIngredient findet Teilwörter', () => {
  assert.ok(hasIngredient(['Cherrytomate'], 'tomate'));
  assert.ok(!hasIngredient(['Reis'], 'ei'));
});

test('matchLocal findet Eierreis bei passenden Resten', () => {
  const r = matchLocal(['3 Eier', 'Reis', 'Sojasauce'], { cuisine: 'asiatisch', maxMinutes: 0, basicsAvailable: true });
  assert.equal(r[0].name, 'Gebratener Eierreis');
  assert.deepEqual(r[0].missing, []);
});

test('Küchenfilter und Zeitfilter greifen', () => {
  const r = matchLocal(['Eier', 'Tomaten', 'Reis', 'Nudeln', 'Knoblauch'], { cuisine: 'italienisch', maxMinutes: 20, basicsAvailable: true });
  assert.ok(r.length > 0);
  assert.ok(r.every((x) => x.cuisine === 'Italienisch' && x.timeMinutes <= 20));
});

test('ohne Basics fehlen Basics als Zutat', () => {
  const r = matchLocal(['Eier', 'Milch'], { cuisine: 'deutsch', maxMinutes: 0, basicsAvailable: false });
  assert.ok(r.every((x) => x.basics.length === 0));
});

test('zusammengesetzte Wörter', () => {
  assert.ok(hasIngredient(['Bergkäse'], 'käse'));
  assert.ok(hasIngredient(['rote Paprika'], 'paprika'));
  assert.ok(!hasIngredient(['Zwiebel'], 'frühlingszwiebel'));
});
