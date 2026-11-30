import { test } from 'node:test';
import assert from 'node:assert/strict';
import { minutesIn, timerPurpose } from '../src/cooktext.ts';

const ings = ['Eier', 'Feta', 'halbe Zucchini', 'Spaghetti', 'Öl'];

test('Wecker-Namen aus dem Schritt', () => {
  assert.equal(timerPurpose('Eier darübergießen, Deckel drauf und 8 Minuten stocken lassen.', ings, 3), 'Eier stocken lassen');
  assert.equal(timerPurpose('Zucchini in Scheiben schneiden und in 1 EL Öl 4 Minuten anbraten.', ings, 1), 'Zucchini anbraten');
  assert.equal(timerPurpose('Die Spaghetti in Salzwasser 9 Minuten al dente kochen.', ings, 2), 'Spaghetti al dente kochen');
  assert.equal(timerPurpose('Alles bei mittlerer Hitze 10 Minuten köcheln lassen, dabei umrühren.', [], 4), 'Köcheln lassen');
  assert.equal(timerPurpose('Ohne Zeitangabe.', ings, 5), 'Schritt 5');
  assert.equal(
    timerPurpose('Bring in einem großen Topf etwa 2 Liter Wasser mit 1 Esslöffel Salz zum Kochen und gib ca. 300 g Nudeln hinein. Sie brauchen je nach Sorte 8 bis 10 Minuten.', ['Nudeln', 'Salz', 'Wasser'], 1),
    'Nudeln kochen',
  );
  assert.equal(timerPurpose('Alles 25 Minuten im Ofen backen, bis der Käse goldbraun ist.', ['Feta', 'Käse'], 2), 'Im Ofen backen');
  assert.equal(timerPurpose('Den Reis 15 Minuten quellen lassen.', ['Reis', 'Wasser'], 3), 'Reis quellen lassen');
  assert.equal(timerPurpose('Nach 10 Minuten die Hähnchenstücke wenden.', ['Hähnchen'], 4), 'Schritt 4');
  assert.equal(timerPurpose('Brat die Zwiebeln mit 1 Prise Zucker 4 bis 5 Minuten bei mittlerer bis hoher Hitze, bis sie weich und goldbraun sind.', ['2 Zwiebeln', 'Zucker'], 4), 'Zwiebeln braten');
  assert.equal(timerPurpose('Koch den Reis 12 Minuten.', ['Reis'], 2), 'Reis kochen');
  assert.equal(minutesIn('5–7 Minuten backen'), 7);
});
