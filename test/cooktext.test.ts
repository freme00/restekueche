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
  assert.equal(minutesIn('5–7 Minuten backen'), 7);
});
