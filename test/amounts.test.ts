import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitAmount, joinAmount, amountLabel, stepAmount, guessUnit } from '../src/amounts.ts';
import { matchLocal, normalize, BASICS } from '../src/recipes.ts';

test('splitAmount liest Zahl, Einheit und Zutat', () => {
  assert.deepEqual(splitAmount('200g Feta'), { n: 200, unit: 'g', name: 'Feta' });
  assert.deepEqual(splitAmount('3 Eier'), { n: 3, unit: 'Stück', name: 'Eier' });
  assert.deepEqual(splitAmount('½ Zucchini'), { n: 0.5, unit: 'Stück', name: 'Zucchini' });
  assert.deepEqual(splitAmount('halbe Zucchini'), { n: 0.5, unit: 'Stück', name: 'Zucchini' });
  assert.deepEqual(splitAmount('1 Dose Kichererbsen'), { n: 1, unit: 'Dose', name: 'Kichererbsen' });
  assert.deepEqual(splitAmount('eine Dose Mais'), { n: 1, unit: 'Dose', name: 'Mais' });
  assert.deepEqual(splitAmount('1,5 kg Kartoffeln'), { n: 1500, unit: 'g', name: 'Kartoffeln' });
  assert.deepEqual(splitAmount('Feta'), { n: null, unit: '', name: 'Feta' });
  assert.deepEqual(splitAmount('Rest Feta'), { n: null, unit: '', name: 'Rest Feta' });
});

test('joinAmount und normalize passen zusammen', () => {
  for (const [a, key] of [
    [{ n: 200, unit: 'g', name: 'Feta' }, 'feta'],
    [{ n: 1.5, unit: 'Stück', name: 'Zucchini' }, 'zucchini'],
    [{ n: 2, unit: 'Dose', name: 'Kichererbsen' }, 'kichererbsen'],
    [{ n: 3, unit: 'Scheiben', name: 'Brot' }, 'brot'],
    [{ n: 1, unit: 'Handvoll', name: 'Spinat' }, 'spinat'],
    [{ n: 1, unit: 'Packung', name: 'Tofu' }, 'tofu'],
  ] as const) {
    const text = joinAmount(a);
    assert.equal(normalize(text), key, text);
    assert.deepEqual(splitAmount(text), a, text);
  }
  assert.equal(joinAmount({ n: 2, unit: 'Dose', name: 'Mais' }), '2 Dosen Mais');
});

test('Anzeige und Stufen', () => {
  assert.equal(amountLabel({ n: 1.5, unit: 'Stück' }), '1½ Stück');
  assert.equal(amountLabel({ n: 1500, unit: 'g' }), '1½ kg');
  assert.equal(stepAmount(200, 'g', 1), 250);
  assert.equal(stepAmount(200, 'g', -1), 150);
  assert.equal(stepAmount(1, 'Stück', -1), 0.5);
  assert.equal(stepAmount(null, 'g', 1), 200);
  assert.equal(guessUnit('Eier'), 'Stück');
  assert.equal(guessUnit('Kichererbsen'), 'Dose');
  assert.equal(guessUnit('Feta'), 'g');
});

test('Mengen verschieben die Rezeptvorschläge', () => {
  const opts = { cuisine: 'alle' as const, maxMinutes: 0, basics: BASICS, persons: 2 };
  // viel Hack, nur ein Ei: Hackgericht vor dem Eiergericht
  const a = matchLocal(['500 g Hackfleisch', '1 Ei', 'Nudeln', 'Reis', 'Milch'], opts);
  const iHack = a.findIndex((r) => /bolognese|hack/i.test(r.name));
  const iEi = a.findIndex((r) => /pfannkuchen|frittata|eierreis/i.test(r.name));
  assert.ok(iHack >= 0 && (iEi < 0 || iHack < iEi), a.map((r) => r.name).join(', '));
  // knappe Menge wird ehrlich gesagt und die Menge steht in der Zutatenliste
  const b = matchLocal(['1 Ei', '200 ml Milch'], { ...opts, cuisine: 'deutsch' });
  const p = b.find((r) => /pfannkuchen/i.test(r.name))!;
  assert.ok(p.why.includes('etwas wenig'), p.why);
  assert.ok(p.used.includes('1 Ei'), p.used.join());
});

test('Zahl ohne Einheit bekommt die passende Einheit', () => {
  assert.deepEqual(splitAmount('200 Feta'), { n: 200, unit: 'g', name: 'Feta' });
  assert.deepEqual(splitAmount('500 Milch'), { n: 500, unit: 'ml', name: 'Milch' });
  assert.deepEqual(splitAmount('2 Paprika'), { n: 2, unit: 'Stück', name: 'Paprika' });
});
