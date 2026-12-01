import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchLocal, normalize, hasIngredient, BASICS, dishKind } from '../src/recipes.ts';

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
  const r = matchLocal(['3 Eier', 'Reis', 'Sojasauce'], { cuisine: 'asiatisch', maxMinutes: 0, basics: BASICS });
  assert.equal(r[0].name, 'Gebratener Eierreis');
  assert.deepEqual(r[0].missing, []);
});

test('Küchenfilter und Zeitfilter greifen', () => {
  const r = matchLocal(['Eier', 'Tomaten', 'Reis', 'Nudeln', 'Knoblauch'], { cuisine: 'italienisch', maxMinutes: 20, basics: BASICS });
  assert.ok(r.length > 0);
  assert.ok(r.every((x) => x.cuisine === 'Italienisch' && x.timeMinutes <= 20));
});

test('ohne Basics fehlen Basics als Zutat', () => {
  const r = matchLocal(['Eier', 'Milch', 'Mehl', 'Salz'], { cuisine: 'deutsch', maxMinutes: 0, basics: [] });
  const p = r.find((x) => x.name === 'Herzhafte Pfannkuchen');
  assert.ok(p);
  assert.deepEqual(p.missing, ['Öl']);
  const p2 = matchLocal(['Eier', 'Milch', 'Mehl', 'Salz', 'Olivenöl'], { cuisine: 'deutsch', maxMinutes: 0, basics: [] }).find((x) => x.name === 'Herzhafte Pfannkuchen');
  assert.deepEqual(p2?.missing, []);
});

test('zusammengesetzte Wörter', () => {
  assert.ok(hasIngredient(['Bergkäse'], 'käse'));
  assert.ok(hasIngredient(['rote Paprika'], 'paprika'));
  assert.ok(!hasIngredient(['Zwiebel'], 'frühlingszwiebel'));
});

test('Mengen und Einheiten fressen keine Buchstaben', () => {
  assert.equal(normalize('1 Gurke'), 'gurke');
  assert.equal(normalize('1 Limette'), 'limette');
  assert.equal(normalize('2 Dosen Kichererbsen'), 'kichererbsen');
  assert.equal(normalize('1/2 Gurke'), 'gurke');
  assert.equal(normalize('100 gr Käse'), 'käse');
  assert.equal(normalize('ein paar Pilze'), 'pilze');
  assert.equal(normalize('Eier, 3 Stück'), 'ei');
  assert.equal(normalize('Eier.'), 'ei');
});

test('keine falschen Treffer bei zusammengesetzten Wörtern', () => {
  assert.ok(!hasIngredient(['Kokosmilch'], 'milch'));
  assert.ok(!hasIngredient(['Erdnussbutter'], 'butter'));
  assert.ok(!hasIngredient(['Tomatenmark'], 'tomate'));
  assert.ok(!hasIngredient(['Paprikapulver'], 'paprika'));
  assert.ok(!hasIngredient(['Zuckermais'], 'zucker'));
  assert.ok(!hasIngredient(['Olivenöl'], 'oliven'));
  const r = matchLocal(['Kokosmilch', 'Eier'], { cuisine: 'deutsch', maxMinutes: 0, basics: BASICS });
  assert.ok(!r.some((x) => x.name === 'Herzhafte Pfannkuchen' && x.missing.length === 0));
});

test('Plural und Komposita werden erkannt', () => {
  for (const [p, i] of [['Cherrytomaten', 'tomate'], ['Süßkartoffeln', 'kartoffel'], ['Gemüsezwiebeln', 'zwiebel'], ['Linse', 'linsen'], ['Pilz', 'pilze'], ['Basmatireis', 'reis'], ['Vollkornnudeln', 'nudeln'], ['Rapsöl', 'öl']]) {
    assert.ok(hasIngredient([p], i), p + ' sollte ' + i + ' sein');
  }
});

test('nur eine optionale Zutat reicht nicht für einen Vorschlag', () => {
  const r = matchLocal(['Zwiebel'], { cuisine: 'alle', maxMinutes: 0, basics: BASICS });
  assert.ok(r.every((x) => x.missing.length === 0));
});

test('eigene Grundausstattung zählt als vorhanden', () => {
  const r = matchLocal(['Brokkoli', 'Karotte'], { cuisine: 'asiatisch', maxMinutes: 0, basics: [...BASICS, 'Reis', 'Sojasauce'] });
  const g = r.find((x) => x.name === 'Gemüsepfanne mit Reis');
  assert.ok(g, 'Gemüsepfanne sollte mit Reis aus der Grundausstattung passen');
  assert.ok(g.basics.includes('Reis'));
  assert.ok(!g.used.includes('Reis'));
  // Nur Grundausstattung, keine Reste: kein Vorschlag
  assert.equal(matchLocal([], { cuisine: 'alle', maxMinutes: 0, basics: ['Reis', 'Nudeln', 'Knoblauch', 'Sojasauce'] }).length, 0);
});

test('Zeichnung passt zum Gericht', () => {
  assert.equal(dishKind('Spaghetti mit Tomatensoße'), 'nudeln');
  assert.equal(dishKind('Linsen-Dal'), 'curry');
  assert.equal(dishKind('Herzhafte Pfannkuchen'), 'pfannkuchen');
  assert.equal(dishKind('Zitronen-Lachs mit Gemüse'), 'fisch');
  assert.equal(dishKind('Hähnchen-Gemüse-Pfanne'), 'haehnchen');
  assert.equal(dishKind('Bratkartoffeln mit Spiegelei'), 'kartoffel');
  assert.equal(dishKind('Tzatziki mit Brot'), 'dip');
  assert.equal(dishKind('Apfel-Porridge'), 'fruehstueck');
  assert.equal(dishKind('Cremige Kürbissuppe'), 'suppe');
  assert.equal(dishKind('Bohnen-Chili'), 'topf');
  assert.equal(dishKind('Gebratener Eierreis'), 'schale');
  assert.equal(dishKind('Quesadillas'), 'fladen');
  assert.equal(dishKind('Couscous-Salat'), 'salat');
  assert.equal(dishKind('Bruschetta'), 'brot');
  assert.equal(dishKind('Ofen-Feta mit Gemüse'), 'ofen');
  assert.equal(dishKind('Shakshuka'), 'pfanne');
  assert.equal(dishKind('Irgendwas', 'topf'), 'topf');
  assert.equal(dishKind('Irgendwas', 'quatsch'), 'pfanne');
});

test('matchLocal lässt Ofengerichte weg, wenn kein Ofen da ist', () => {
  const withOven = matchLocal(['Feta', 'Zucchini', 'Tomate'], { cuisine: 'mediterran', maxMinutes: 0, basics: BASICS, tools: ['Herd', 'Backofen'] });
  assert.ok(withOven.some((r) => r.name === 'Ofen-Feta mit Gemüse'));
  const noOven = matchLocal(['Feta', 'Zucchini', 'Tomate'], { cuisine: 'mediterran', maxMinutes: 0, basics: BASICS, tools: ['Herd', 'Pfanne'] });
  assert.ok(!noOven.some((r) => r.name === 'Ofen-Feta mit Gemüse'));
});
