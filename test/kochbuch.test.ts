import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillSteps, matchLocal, BASICS, dishKind } from '../src/recipes.ts';
import { toPhotoItems, buildUserText, mealOf } from '../src/aiShared.ts';

test('Schritte nennen nur, was da ist', () => {
  const has = (x: string) => x === 'ei';
  assert.deepEqual(fillSteps(['{ei|Eier unterrühren.}', '{!ei|Ohne Ei.}', 'A {sojasauce|mit Soja}{!sojasauce|mit Salz} würzen.', '{tofu|Tofu braten.}'], has), ['Eier unterrühren.', 'A mit Salz würzen.']);
});

test('Rezeptbuch sagt ehrlich, was übrig bleibt, und mag „muss bald weg“', () => {
  const p = ['2 Eier', '200 g Feta', '½ Zucchini', 'Reis vom Vortag', 'Frühlingszwiebeln'];
  const list = matchLocal(p, { cuisine: 'alle', maxMinutes: 40, basics: BASICS, persons: 2 });
  const pfanne = list.find((r) => r.name === 'Bunte Reste-Reispfanne')!;
  assert.match(pfanne.why, /Feta wartet aufs nächste Mal/);
  assert.ok(!pfanne.steps.join(' ').includes('Tofu'));
  assert.ok(pfanne.steps.join(' ').includes('Eier'));
  assert.ok(!pfanne.steps.join(' ').includes('gar kochen'));
  const soon = matchLocal(p, { cuisine: 'alle', maxMinutes: 40, basics: BASICS, persons: 2, soon: ['200 g Feta'] });
  assert.ok(soon[0].used.some((u) => /feta/i.test(u)));
  const nope = matchLocal(p, { cuisine: 'alle', maxMinutes: 40, basics: BASICS, persons: 2, disliked: ['Frittata mit Resten'] });
  assert.ok(!nope.some((r) => r.name === 'Frittata mit Resten'));
});

test('Neue Zeichnungen für Puffer und Omelett', () => {
  assert.equal(dishKind('Zucchini-Feta-Puffer'), 'puffer');
  assert.equal(dishKind('Kartoffelrösti'), 'puffer');
  assert.equal(dishKind('Fluffiges Omelett'), 'omelett');
  assert.equal(dishKind('Süße Pfannkuchen'), 'pfannkuchen');
});

test('Foto-Antwort wird aufgeräumt', () => {
  assert.deepEqual(toPhotoItems({ items: ['2 Eier', 'eier', '', 'Feta', 42, { name: 'Milch' }] }), ['2 Eier', 'Feta', '42', 'Milch'].filter((x) => x !== '42'));
  assert.deepEqual(toPhotoItems(null), []);
});

test('Anfrage nennt bald fällige Reste, Vorlieben und Tageszeit', () => {
  const t = buildUserText({ apiKey: '', pantry: ['Feta'], cuisine: 'alle', maxMinutes: 20, persons: 2, basics: [], soon: ['Feta'], loved: ['Shakshuka'], disliked: ['Linsen-Dal'], hour: 8 });
  assert.match(t, /müssen bald weg.*Feta/);
  assert.match(t, /mochten wir sehr.*Shakshuka/);
  assert.match(t, /nicht geschmeckt.*Linsen-Dal/);
  assert.match(t, /Frühstück/);
  assert.equal(mealOf(19), 'abend');
});
