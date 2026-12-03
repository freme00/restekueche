import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitAmount, joinAmount, guessUnit, tidyEntry, plainName } from '../src/amounts.ts';
import { matchLocal, normalize, hasIngredient, BASICS, dishKind, distinctDishes } from '../src/recipes.ts';
import { minutesIn, mentions, timerPurpose } from '../src/cooktext.ts';
import { toSuggestions, buildUserText } from '../src/aiShared.ts';

const opts = { cuisine: 'alle' as const, maxMinutes: 0, basics: BASICS, persons: 2 };
const names = (p: string[], o: object = {}) => matchLocal(p, { ...opts, ...o }).map((r) => r.name);

test('Eingaben in jeder Schreibweise', () => {
  assert.equal(tidyEntry('Eier (3)'), '3 Eier');
  assert.equal(tidyEntry('Feta 200g'), '200 g Feta');
  assert.equal(tidyEntry('ca. 200 g Reis'), '200 g Reis');
  assert.equal(tidyEntry('2-3 Karotten'), '3 Karotten');
  assert.equal(tidyEntry('3x Eier'), '3 Eier');
  assert.deepEqual(splitAmount('Eier (3)'), { n: 3, unit: 'Stück', name: 'Eier' });
  assert.deepEqual(splitAmount('Feta 200g'), { n: 200, unit: 'g', name: 'Feta' });
  assert.deepEqual(splitAmount('eine halbe Zucchini'), { n: 0.5, unit: 'Stück', name: 'Zucchini' });
  assert.deepEqual(splitAmount('ein paar Tomaten'), { n: null, unit: '', name: 'ein paar Tomaten' });
  assert.equal(plainName('ein paar Tomaten'), 'Tomaten');
  assert.equal(plainName('Rest Feta'), 'Feta');
  assert.deepEqual(splitAmount('Dose Tomaten'), { n: 1, unit: 'Dose', name: 'Tomaten' });
  assert.deepEqual(splitAmount('1 Zehe Knoblauch'), { n: 1, unit: 'Zehe', name: 'Knoblauch' });
  assert.deepEqual(splitAmount('1 Kopf Brokkoli'), { n: 1, unit: 'Stück', name: 'Brokkoli' });
  assert.deepEqual(splitAmount('2 große Zwiebeln'), { n: 2, unit: 'Stück', name: 'große Zwiebeln' });
  assert.deepEqual(splitAmount('1,5 l Milch'), { n: 1500, unit: 'ml', name: 'Milch' });
  assert.deepEqual(splitAmount('500 Hack'), { n: 500, unit: 'g', name: 'Hack' });
});

test('Schlüssel bleibt gleich, wenn eine Menge dazukommt', () => {
  for (const x of ['eine Dose Mais', 'Dose Tomaten', 'Stück Ingwer', 'Bund Möhren', 'Packung Tortillas', 'Glas Gurken', 'halbe Packung Nudeln', 'eine Handvoll Spinat',
    'ein Becher Joghurt', 'Eier (3)', 'Feta 200g', 'ca. 200g Reis', '2-3 Karotten', '3x Eier', '1 Zehe Knoblauch', 'Rest Feta', 'ein paar Tomaten', '2 große Zwiebeln', 'Cherrytomaten', '½ Zucchini']) {
    const a = splitAmount(x);
    const withAmount = joinAmount({ n: 2, unit: a.n != null ? a.unit : guessUnit(a.name), name: plainName(a.name) });
    assert.equal(normalize(withAmount), normalize(x), `${x} -> ${withAmount}`);
    assert.ok(normalize(x), x);
  }
  assert.equal(normalize('eine Dose Mais'), 'mais');
  assert.equal(normalize('Nudelreste'), 'nudeln');
  assert.equal(normalize('3'), '');
  assert.equal(normalize('200 g'), '');
});

test('was nicht als die Zutat zählt', () => {
  for (const [p, i] of [['Eis', 'ei'], ['Kaffeebohnen', 'bohnen'], ['grüne Bohnen', 'bohnen'], ['Kichererbsen', 'erbsen'], ['Fruchtjoghurt', 'joghurt'], ['Gewürzgurken', 'gurke'],
    ['Tortilla-Chips', 'tortilla'], ['Knäckebrot', 'brot'], ['Frischkäse', 'käse'], ['Frühlingszwiebeln', 'zwiebel'], ['Paniermehl', 'mehl'], ['Kondensmilch', 'milch'],
    ['Räucherlachs', 'lachs'], ['Paprika edelsüß', 'paprika'], ['Soja-Joghurt', 'sojasauce'], ['Sweet Chili Sauce', 'chili'], ['Kokosmilch', 'milch'], ['Reisnudeln', 'reis'],
    ['Eiernudeln', 'ei'], ['Paprikapulver', 'paprika'], ['Tomatenmark', 'tomate'], ['Kartoffelsalat', 'kartoffel'], ['Reisessig', 'reis'], ['Erdnussbutter', 'butter']]) {
    assert.ok(!hasIngredient([p], i), `${p} ist kein(e) ${i}`);
  }
  for (const [p, i] of [['Hähnchenbrustfilet', 'hähnchen'], ['Tagliatelle', 'nudeln'], ['Brötchen', 'brot'], ['Schafskäse', 'feta'], ['Wrap', 'tortilla'], ['Currypulver', 'curry'],
    ['Broccoli', 'brokkoli'], ['Lauchzwiebeln', 'frühlingszwiebel'], ['Hafermilch', 'milch'], ['Sojasosse', 'sojasauce'], ['Cous Cous', 'couscous'], ['Käsereste', 'käse'],
    ['Cherrytomaten', 'tomate'], ['Bergkäse', 'käse'], ['Basmatireis', 'reis'], ['rote Linsen', 'linsen'], ['Kidneybohnen', 'bohnen'], ['Salatgurke', 'gurke']]) {
    assert.ok(hasIngredient([p], i), `${p} ist ${i}`);
  }
});

test('Rezeptbuch schlägt nur vor, was wirklich geht', () => {
  assert.ok(!names(['Reis']).includes('Gemüsepfanne mit Reis'));
  assert.ok(names(['Reis', 'Brokkoli']).includes('Gemüsepfanne mit Reis'));
  assert.deepEqual(names(['Kokosmilch', 'Milch', 'Eier']).filter((n) => /Curry/.test(n)), []);
  const curry = matchLocal(['Kartoffeln'], opts).find((r) => r.name === 'Kartoffel-Curry');
  assert.deepEqual(curry?.missing, ['Curry']);
  assert.ok(names(['Zucchini', 'Paprika', 'Zwiebel']).includes('Bunte Gemüsepfanne'));
  assert.ok(names(['Brokkoli']).includes('Gemüsesuppe aus Resten'));
  assert.ok(names(['Nudeln', 'Eier', 'Speck']).includes('Carbonara auf die schnelle Art'));
  assert.ok(names(['Nudeln', 'Sahne']).includes('Nudeln in Sahnesoße'));
  assert.ok(!names(['Räucherlachs', 'Zitrone']).includes('Zitronen-Lachs mit Gemüse'));
  assert.deepEqual(matchLocal(['Eis', 'Tomaten'], opts).find((x) => x.name === 'Shakshuka')?.missing, ['Ei']);
  // jeder Rest zählt nur einmal und steht so da, wie er eingetragen wurde
  const r = matchLocal(['Frühlingszwiebeln', 'Reis', '3 Eier', 'Sojasauce'], opts).find((x) => x.name === 'Gebratener Eierreis')!;
  assert.deepEqual([...r.used].sort(), ['3 Eier', 'Frühlingszwiebeln', 'Reis', 'Sojasauce']);
  // nichts Leeres, keine doppelten Namen
  for (const p of [['Eier'], ['Reis', 'Tomaten', 'Käse', 'Nudeln', 'Eier', 'Milch', 'Kartoffeln', 'Brot', 'Zwiebel', 'Karotten', 'Joghurt', 'Gurke', 'Haferflocken', 'Feta', 'Zucchini']]) {
    const list = matchLocal(p, opts);
    assert.ok(list.length > 0 && list.length <= 6);
    assert.equal(new Set(list.map((x) => x.name)).size, list.length);
    assert.ok(list.every((x) => x.steps.length >= 3 && x.used.length > 0));
  }
});

test('ein Ei pro Person reicht fürs Spiegelei', () => {
  const r = matchLocal(['6 Kartoffeln', '2 Eier'], opts).find((x) => x.name === 'Bratkartoffeln mit Spiegelei')!;
  assert.ok(!r.why.includes('etwas wenig'), r.why);
  const p = matchLocal(['2 Eier', '500 ml Milch'], { ...opts, persons: 4 }).find((x) => /Pfannkuchen/.test(x.name))!;
  assert.match(p.why, /2 Eier sind für vier etwas wenig, mit einer Beilage werdet ihr trotzdem satt\./);
  const q = matchLocal(['100 ml Milch', '3 Eier'], { ...opts, persons: 1 }).find((x) => /Pfannkuchen/.test(x.name))!;
  assert.match(q.why, /für dich allein etwas wenig, mit einer Beilage wirst du/);
});

test('Wunschsuche im Rezeptbuch', () => {
  const pantry = ['Eier', 'Milch', 'Nudeln', 'Reis', 'Tomaten', 'Käse', 'Kartoffeln', 'Brot', 'Zwiebel', 'Knoblauch', 'Karotten', 'Joghurt', 'Gurke', 'Haferflocken'];
  const wish = (w: string, p = pantry) => matchLocal(p, { ...opts, wish: w }).map((r) => r.name);
  assert.ok(wish('Pfannkuchen').every((n) => /Pfannkuchen/.test(n)) && wish('Pfannkuchen').length === 2);
  assert.ok(wish('Spaghetti').includes('Spaghetti al pomodoro'));
  assert.deepEqual(wish('Bratkartoffeln'), ['Bratkartoffeln mit Spiegelei']);
  assert.deepEqual(wish('Porridge'), ['Apfel-Porridge']);
  assert.deepEqual(wish('Shakshuka'), ['Shakshuka']);
  assert.deepEqual(wish('Carbonara'), ['Carbonara auf die schnelle Art']);
  assert.ok(wish('Curry').every((n) => /Curry/.test(n)) && wish('Curry').length === 2);
  assert.ok(wish('Pasta').length > 0 && wish('Pasta').length <= 3);
  assert.deepEqual(wish('Reis mit Ei').filter((n) => /Frittata|Tzatziki/.test(n)), []);
  assert.deepEqual(wish('Sushi'), []);
  // auch wenn dafür fast alles fehlt: das Rezept kommt, und was fehlt, steht dabei
  const far = matchLocal(['Reis'], { ...opts, wish: 'Pfannkuchen' });
  assert.ok(far.length > 0 && far[0].missing.includes('Ei') && far[0].missing.includes('Milch'));
});

test('Zeichnungen', () => {
  assert.equal(dishKind('Zucchini-Feta-Pfanne'), 'pfanne');
  assert.equal(dishKind('Carbonara auf die schnelle Art'), 'nudeln');
  assert.equal(dishKind('Sandalenpfanne'), 'pfanne');
  const d = distinctDishes(['schale', 'schale', 'schale', 'schale', 'schale', 'schale'].map((dish) => ({ dish: dish as 'schale' }))).map((x) => x.dish);
  assert.ok(d.every((x) => ['schale', 'pfanne', 'topf', 'curry'].includes(x)), d.join());
});

test('Wecker und Zutaten im Schritt', () => {
  assert.equal(minutesIn('1,5 Minuten rühren.'), 2);
  assert.equal(minutesIn('Etwa 1 Stunde schmoren.'), 60);
  assert.equal(minutesIn('Eine halbe Stunde ziehen lassen.'), 30);
  assert.equal(minutesIn('Zwiebel 2 Minuten anschwitzen, dann Reis zugeben und 18 Minuten köcheln.'), 18);
  assert.equal(minutesIn('30 Sekunden rühren.'), 0);
  assert.equal(timerPurpose('Zwiebel 2 Minuten anschwitzen. Dann den Reis zugeben und 18 Minuten köcheln.', ['Zwiebel', 'Reis'], 2), 'Reis köcheln');
  assert.equal(timerPurpose('Gehackte Tomaten zugeben. Den Reis unter Rühren etwa 20 Minuten garen und dabei nach und nach heißes Wasser oder Brühe angießen, bis er weich und cremig ist.', ['Reis', 'Tomaten'], 2), 'Reis garen');
  assert.ok(!mentions('Gemüse klein schneiden und in einer Pfanne anbraten.', 'Ei'));
  assert.ok(!mentions('Mit Resten füllen und einrollen.', 'Ei'));
  assert.ok(!mentions('Dabei rühren, bis es fertig ist.', '2 Eier'));
  assert.ok(mentions('Spiegeleier daneben braten.', 'Ei'));
  assert.ok(mentions('Eier hineinschlagen.', '3 Eier'));
  assert.ok(!mentions('Mit Kokosmilch ablöschen.', 'Milch'));
  assert.ok(mentions('Mit Kokosmilch ablöschen.', 'Kokosmilch'));
  assert.ok(!mentions('Mit Paprikapulver würzen.', 'Paprika'));
  assert.ok(mentions('Hack mit Zwiebel anbraten.', '500 g Hackfleisch'));
  assert.ok(mentions('Cherrytomaten halbieren.', 'Tomaten'));
});

test('Antwort der KI wird aufgeräumt', () => {
  const raw = {
    recipes: [
      { name: ' Feta-Pfanne ', cuisine: 'mediterran', timeMinutes: 0, portions: 'für 2', why: 'x', used: ['150 g Feta', { name: 'Zucchini' }, 7, null, 'Feta'], missing: ['Feta', 'Oregano', ''], basics: ['Öl', 'Oregano', 'Öl'],
        steps: ['1. Feta würfeln.', '  ', 'Schritt 2: 2 Eier verquirlen.', '3) 5 Minuten braten.'], dish: 'quatsch' },
      { name: '', steps: ['a'] },
      { name: 'Ohne Schritte', steps: [] },
      null,
      ...Array.from({ length: 8 }, (_, i) => ({ name: 'R' + i, steps: ['a'], timeMinutes: '25' })),
    ],
  };
  const out = toSuggestions(raw, { maxMinutes: 20 });
  assert.equal(out.length, 6);
  assert.deepEqual(out[0], { name: 'Feta-Pfanne', cuisine: 'mediterran', timeMinutes: 20, portions: 'für 2', why: 'x', used: ['150 g Feta', 'Zucchini', '7'], missing: ['Oregano'], basics: ['Öl'],
    steps: ['Feta würfeln.', '2 Eier verquirlen.', '5 Minuten braten.'], dish: 'pfanne', source: 'ki' });
  assert.equal(out[1].timeMinutes, 25);
  assert.equal(toSuggestions(raw, { maxMinutes: 0, wish: 'x' }).length, 3);
  assert.throws(() => toSuggestions({ recipes: 'nein' }, { maxMinutes: 0 }));
  assert.throws(() => toSuggestions(null, { maxMinutes: 0 }));
  const t = buildUserText({ apiKey: '', pantry: ['Reis'], cuisine: 'alle', maxMinutes: 20, persons: 1, basics: [], tools: [], wish: 'Carbonara', avoid: ['Eierreis'] });
  assert.match(t, /weder Herd noch Ofen/);
  assert.match(t, /abweichend von den Regeln/);
  assert.match(t, /schlage andere vor: Eierreis\./);
});
