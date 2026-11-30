// Gemeinsame Typen, Küchenrichtungen und die eingebaute Rezeptsammlung
// (Fallback, wenn keine KI verfügbar ist oder kein API-Schlüssel hinterlegt ist).

export type CuisineKey =
  | 'alle'
  | 'asiatisch'
  | 'italienisch'
  | 'mediterran'
  | 'mexikanisch'
  | 'indisch'
  | 'deutsch'
  | 'orientalisch';

export const CUISINES: { key: CuisineKey; label: string }[] = [
  { key: 'alle', label: 'Egal' },
  { key: 'asiatisch', label: 'Asiatisch' },
  { key: 'italienisch', label: 'Italienisch' },
  { key: 'mediterran', label: 'Mediterran' },
  { key: 'mexikanisch', label: 'Mexikanisch' },
  { key: 'indisch', label: 'Indisch' },
  { key: 'deutsch', label: 'Hausmannskost' },
  { key: 'orientalisch', label: 'Orientalisch' },
];

/** Standard-Grundausstattung; der Nutzer kann sie in der App beliebig ändern. */
export const BASICS = ['Salz', 'Pfeffer', 'Öl', 'Zucker', 'Mehl'];

/** Welche Zeichnung zu einem Gericht passt. */
export type DishKind = 'pfanne' | 'nudeln' | 'schale' | 'topf' | 'fladen' | 'salat' | 'brot' | 'ofen';
export const DISH_KINDS: DishKind[] = ['pfanne', 'nudeln', 'schale', 'topf', 'fladen', 'salat', 'brot', 'ofen'];

const DISH_WORDS: [DishKind, RegExp][] = [
  ['salat', /salat|bowl mit couscous|tabouleh|couscous/],
  ['nudeln', /nudel|pasta|spaghetti|penne|fusilli|ramen|udon|lasagne|gnocchi|makkaroni|spätzle|tagliatelle|linguine/],
  ['fladen', /quesadilla|tortilla|wrap|pfannkuchen|crêpe|crepe|pancake|fladen|taco|burrito|omelett|pizza/],
  ['brot', /brot|bruschetta|toast|sandwich|stulle|crostini/],
  ['ofen', /ofen|auflauf|gratin|überbacken|gebacken|blech|feta/],
  ['topf', /suppe|eintopf|chili|dal|curry|eintopf|brühe|stew|gulasch|ragout|minestrone|porridge|risotto/],
  ['schale', /reis|bowl|schale|bibimbap|congee/],
  ['pfanne', /pfanne|frittata|shakshuka|rührei|spiegelei|bratkartoffel|gebraten|omelette|hash|röst/],
];

/** Sucht anhand des Namens eine passende Zeichnung. Ein gültiger Hinweis (z. B. von der KI) hat Vorrang. */
export function dishKind(name: string, hint?: string): DishKind {
  if (hint && (DISH_KINDS as string[]).includes(hint)) return hint as DishKind;
  const n = name.toLowerCase();
  return DISH_WORDS.find(([, re]) => re.test(n))?.[0] ?? 'pfanne';
}

export function cuisineLabel(key: CuisineKey): string {
  return CUISINES.find((c) => c.key === key)?.label ?? key;
}

/** Ein Rezeptvorschlag, egal ob von der KI oder aus der Sammlung. */
export interface Suggestion {
  name: string;
  cuisine: string;
  timeMinutes: number;
  portions: string;
  why: string;
  used: string[];
  missing: string[];
  basics: string[];
  steps: string[];
  dish: DishKind;
  source: 'ki' | 'sammlung';
}

interface LocalRecipe {
  name: string;
  cuisine: Exclude<CuisineKey, 'alle'>;
  time: number;
  /** Pflichtzutaten (Basics wie Salz/Öl nicht mitzählen) */
  required: string[];
  /** Optionale Zutaten, die das Gericht besser machen */
  optional: string[];
  /** Basics, die das Rezept braucht */
  basics: string[];
  steps: string[];
}

const DB: LocalRecipe[] = [
  { name: 'Gebratener Eierreis', cuisine: 'asiatisch', time: 15, required: ['reis', 'ei', 'sojasauce'], optional: ['frühlingszwiebel', 'erbsen', 'karotte', 'paprika'], basics: ['Öl'], steps: ['Reis (am besten vom Vortag) bereitlegen.', 'Gemüse klein schneiden und in Öl scharf anbraten.', 'Reis dazugeben und 3 Minuten braten. An den Rand schieben, Eier in die Lücke schlagen und stocken lassen.', 'Alles mischen und mit Sojasauce abschmecken.'] },
  { name: 'Nudeln in Erdnusssauce', cuisine: 'asiatisch', time: 15, required: ['nudeln', 'erdnussbutter', 'sojasauce'], optional: ['karotte', 'gurke', 'frühlingszwiebel', 'chili', 'limette'], basics: ['Zucker'], steps: ['Nudeln kochen.', 'Erdnussbutter, Sojasauce, etwas Zucker und Nudelwasser glatt rühren.', 'Mit den Nudeln und rohem Gemüse in Streifen mischen.'] },
  { name: 'Gemüsepfanne mit Reis', cuisine: 'asiatisch', time: 25, required: ['reis'], optional: ['brokkoli', 'karotte', 'paprika', 'zucchini', 'sojasauce', 'ingwer', 'knoblauch'], basics: ['Öl', 'Salz'], steps: ['Reis kochen.', 'Gemüse in Streifen schneiden und scharf anbraten.', 'Mit Sojasauce, Ingwer und Knoblauch würzen und zum Reis servieren.'] },
  { name: 'Nudeln aglio e olio', cuisine: 'italienisch', time: 15, required: ['nudeln', 'knoblauch'], optional: ['chili', 'petersilie', 'parmesan', 'zitrone'], basics: ['Öl', 'Salz'], steps: ['Nudeln in Salzwasser kochen.', 'Knoblauch in Scheiben in reichlich Öl langsam goldgelb werden lassen, Chili dazu.', 'Nudeln mit etwas Kochwasser in die Pfanne geben und schwenken, bis es sämig wird.'] },
  { name: 'Frittata mit Resten', cuisine: 'italienisch', time: 20, required: ['ei'], optional: ['zucchini', 'kartoffel', 'paprika', 'käse', 'zwiebel', 'spinat', 'schinken'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Gemüse klein schneiden und in einer Pfanne anbraten.', 'Eier mit Salz, Pfeffer und etwas Käse verquirlen und darübergießen.', 'Bei kleiner Hitze zugedeckt etwa 8 Minuten stocken lassen.'] },
  { name: 'Tomaten-Risotto', cuisine: 'italienisch', time: 35, required: ['reis', 'tomate'], optional: ['zwiebel', 'parmesan', 'butter', 'knoblauch'], basics: ['Öl', 'Salz'], steps: ['Zwiebel anschwitzen, Reis kurz mitrösten.', 'Gehackte Tomaten und nach und nach heißes Wasser oder Brühe zugeben, dabei rühren.', 'Nach etwa 20 Minuten mit Butter und Käse cremig rühren.'] },
  { name: 'Bruschetta', cuisine: 'italienisch', time: 10, required: ['brot', 'tomate'], optional: ['knoblauch', 'basilikum', 'zwiebel'], basics: ['Öl', 'Salz'], steps: ['Brot rösten und mit Knoblauch einreiben.', 'Tomaten würfeln und mit Öl, Salz und Kräutern mischen.', 'Auf das Brot geben.'] },
  { name: 'Ofen-Feta mit Gemüse', cuisine: 'mediterran', time: 25, required: ['feta'], optional: ['tomate', 'paprika', 'zwiebel', 'oliven', 'zucchini'], basics: ['Öl', 'Pfeffer'], steps: ['Feta in eine Form legen, Gemüse drumherum verteilen.', 'Mit Öl, Oregano und Pfeffer würzen.', 'Etwa 20 Minuten bei 200 °C backen und mit Brot essen.'] },
  { name: 'Kichererbsen-Pfanne', cuisine: 'mediterran', time: 20, required: ['kichererbsen'], optional: ['spinat', 'tomate', 'zwiebel', 'knoblauch', 'joghurt'], basics: ['Öl', 'Salz'], steps: ['Zwiebel und Knoblauch anbraten.', 'Kichererbsen dazugeben und knusprig braten, mit Paprikapulver würzen.', 'Spinat oder Tomaten unterheben und mit Joghurt servieren.'] },
  { name: 'Quesadillas', cuisine: 'mexikanisch', time: 15, required: ['tortilla', 'käse'], optional: ['bohnen', 'mais', 'paprika', 'zwiebel', 'hähnchen'], basics: [], steps: ['Eine Tortilla-Hälfte mit Käse und Resten belegen.', 'Zuklappen und in der trockenen Pfanne von beiden Seiten knusprig braten.', 'In Stücke schneiden.'] },
  { name: 'Bohnen-Chili', cuisine: 'mexikanisch', time: 30, required: ['bohnen', 'tomate'], optional: ['zwiebel', 'mais', 'paprika', 'chili', 'reis'], basics: ['Öl', 'Salz'], steps: ['Zwiebel und Paprika anbraten, Gewürze dazu.', 'Bohnen und Tomaten zugeben und 20 Minuten köcheln.', 'Mit Reis oder Brot servieren.'] },
  { name: 'Linsen-Dal', cuisine: 'indisch', time: 30, required: ['linsen'], optional: ['zwiebel', 'knoblauch', 'ingwer', 'tomate', 'kokosmilch', 'curry'], basics: ['Öl', 'Salz'], steps: ['Zwiebel, Knoblauch und Ingwer anbraten, Curry kurz mitrösten.', 'Linsen und die dreifache Menge Wasser zugeben und 20 Minuten köcheln.', 'Mit Tomate oder Kokosmilch verfeinern und salzen.'] },
  { name: 'Kartoffel-Curry', cuisine: 'indisch', time: 30, required: ['kartoffel'], optional: ['zwiebel', 'curry', 'kokosmilch', 'erbsen', 'tomate', 'spinat'], basics: ['Öl', 'Salz'], steps: ['Kartoffeln würfeln und mit Zwiebel anbraten.', 'Curry dazugeben, mit Kokosmilch oder Wasser ablöschen.', 'Etwa 15 Minuten köcheln, bis die Kartoffeln weich sind.'] },
  { name: 'Bratkartoffeln mit Spiegelei', cuisine: 'deutsch', time: 25, required: ['kartoffel', 'ei'], optional: ['zwiebel', 'speck', 'gurke'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Kartoffeln (gern gekocht vom Vortag) in Scheiben schneiden.', 'In Öl knusprig braten, Zwiebel und Speck dazu.', 'Spiegeleier daneben braten und servieren.'] },
  { name: 'Herzhafte Pfannkuchen', cuisine: 'deutsch', time: 20, required: ['ei', 'milch'], optional: ['käse', 'schinken', 'spinat', 'pilze'], basics: ['Mehl', 'Salz', 'Öl'], steps: ['Mehl, Milch, Eier und Salz zu einem glatten Teig rühren.', 'Dünn in der Pfanne ausbacken.', 'Mit Resten füllen und einrollen.'] },
  { name: 'Käsenudeln mit Röstzwiebeln', cuisine: 'deutsch', time: 20, required: ['nudeln', 'käse'], optional: ['zwiebel', 'butter', 'milch'], basics: ['Salz'], steps: ['Nudeln kochen.', 'Zwiebeln in Butter langsam braun braten.', 'Nudeln mit Käse und etwas Milch schmelzen lassen, Zwiebeln darüber.'] },
  { name: 'Shakshuka', cuisine: 'orientalisch', time: 25, required: ['ei', 'tomate'], optional: ['paprika', 'zwiebel', 'knoblauch', 'kreuzkümmel', 'feta'], basics: ['Öl', 'Salz'], steps: ['Zwiebel und Paprika weich braten, Knoblauch und Gewürze dazu.', 'Tomaten zugeben und 10 Minuten einkochen.', 'Mulden machen, Eier hineinschlagen und zugedeckt stocken lassen.'] },
  { name: 'Couscous-Salat', cuisine: 'orientalisch', time: 15, required: ['couscous'], optional: ['gurke', 'tomate', 'paprika', 'zitrone', 'minze', 'feta', 'kichererbsen'], basics: ['Öl', 'Salz'], steps: ['Couscous mit kochendem Salzwasser übergießen und 5 Minuten quellen lassen.', 'Gemüse würfeln.', 'Alles mit Zitrone und Öl mischen.'] },
];

const ALIAS: Record<string, string> = {
  eier: 'ei', tomaten: 'tomate', dosentomaten: 'tomate', passata: 'tomate', kartoffeln: 'kartoffel',
  zwiebeln: 'zwiebel', pasta: 'nudeln', spaghetti: 'nudeln', penne: 'nudeln', fusilli: 'nudeln', soja: 'sojasauce',
  sojasoße: 'sojasauce', karotten: 'karotte', möhre: 'karotte', möhren: 'karotte', tortillas: 'tortilla',
  wraps: 'tortilla', toast: 'brot', gouda: 'käse', mozzarella: 'käse', cheddar: 'käse', emmentaler: 'käse',
  kidneybohnen: 'bohnen', bohne: 'bohnen', champignons: 'pilze', champignon: 'pilze', pilz: 'pilze',
  zucchinis: 'zucchini', paprikaschote: 'paprika', paprikaschoten: 'paprika', paprikas: 'paprika',
  linse: 'linsen', erbse: 'erbsen', kichererbse: 'kichererbsen', gurken: 'gurke', zitronen: 'zitrone',
  limetten: 'limette', knoblauchzehe: 'knoblauch', knoblauchzehen: 'knoblauch', hähnchenbrust: 'hähnchen',
  hühnchen: 'hähnchen', frühlingszwiebeln: 'frühlingszwiebel',
};

// Zusammengesetzte Wörter, die trotz gleicher Endung NICHT als die Zutat zählen.
const NOT_A: Record<string, string[]> = {
  milch: ['kokosmilch', 'sojamilch', 'hafermilch', 'mandelmilch', 'reismilch', 'buttermilch'],
  butter: ['erdnussbutter', 'mandelbutter', 'kakaobutter'],
  pfeffer: [],
};

const NUMBER_WORDS = /^(ein|eine|einen|zwei|drei|vier|fünf|sechs|ein paar|paar|einige|halbe?|halber|etwas|rest|reste|bisschen|wenig|viel)\s+/;

/** "3 Eier", "Rest Feta", "200g Reis", "2 Dosen Kichererbsen" -> "ei", "feta", "reis", "kichererbsen" */
export function normalize(item: string): string {
  let w = item.toLowerCase().trim().replace(/[.!]+$/, '');
  // "Eier, 3 Stück" -> Mengen hinten abschneiden
  w = w.replace(/[,(]?\s*\d+([.,/]\d+)?\s*(stück|stk|g|gr|kg|ml|l)?\.?\)?$/, '').trim();
  // Menge + optionale Einheit vorne; Einheit nur als ganzes Wort
  w = w
    .replace(/^(?:\d+(?:[.,/]\d+)?|[½¼¾])\s*(?:x\s+)?(?:(?:g|gr|kg|ml|l|liter|stk|stück|dosen?|gläser|glas|packung(?:en)?|pck|bund|el|tl|becher|scheiben?|handvoll)\.?(?=\s|$))?\s*/, '')
    .trim();
  for (let i = 0; i < 2; i++) w = w.replace(NUMBER_WORDS, '').trim();
  return ALIAS[w] ?? w;
}

function variants(word: string): string[] {
  // einfache Plural-Formen abschneiden: tomaten -> tomate, pilze -> pilz
  const v = [word];
  if (word.endsWith('en')) v.push(word.slice(0, -1), word.slice(0, -2));
  else if (word.endsWith('n') || word.endsWith('s') || word.endsWith('e')) v.push(word.slice(0, -1));
  return v.map((x) => ALIAS[x] ?? x);
}

export function hasIngredient(pantry: string[], ingredient: string): boolean {
  // Wortweise vergleichen, damit z. B. "Reis" nicht als "Ei" zählt,
  // aber "Cherrytomaten" als "Tomate" und "Bergkäse" als "Käse".
  // "Kokosmilch" zählt dagegen nicht als "Milch".
  return pantry.some((p) => {
    const n = normalize(p);
    if (n === ingredient) return true;
    return n.split(/[\s-]+/).some((w) => {
      if ((NOT_A[ingredient] ?? []).some((x) => w.startsWith(x))) return false;
      return variants(ALIAS[w] ?? w).some(
        (word) =>
          word === ingredient ||
          ((ingredient.length >= 4 || ingredient === 'öl') && word.length > ingredient.length && word.endsWith(ingredient)) ||
          (ingredient.length >= 4 && word === ingredient + 'n'),
      );
    });
  });
}

export interface MatchOptions {
  cuisine: CuisineKey;
  maxMinutes: number; // 0 = egal
  /** Wie viele Personen mitessen */
  persons?: number;
  /** Grundausstattung, die immer da ist (z. B. Salz, Öl, Reis) */
  basics: string[];
  limit?: number;
}

/** Sucht passende Rezepte aus der eingebauten Sammlung. Höchstens eine Pflichtzutat darf fehlen. */
export function matchLocal(pantry: string[], opts: MatchOptions): Suggestion[] {
  return DB.filter((r) => opts.cuisine === 'alle' || r.cuisine === opts.cuisine)
    .filter((r) => !opts.maxMinutes || r.time <= opts.maxMinutes)
    .map((r) => {
      const inPantry = (x: string) => hasIngredient(pantry, x);
      const inBasics = (x: string) => hasIngredient(opts.basics, x);
      const used = [...r.required, ...r.optional].filter(inPantry);
      const missing = r.required.filter((x) => !inPantry(x) && !inBasics(x));
      // Zutaten, die aus der Grundausstattung kommen
      const fromBasics = [
        ...[...r.required, ...r.optional].filter((x) => !inPantry(x) && inBasics(x)).map(cap),
        ...r.basics.filter((b) => !inPantry(b.toLowerCase()) && inBasics(b.toLowerCase())),
      ];
      const missingBasics = r.basics.filter((b) => !inPantry(b.toLowerCase()) && !inBasics(b.toLowerCase()));
      const covered = r.required.length - missing.length;
      const score = covered / r.required.length + used.length * 0.1 - missingBasics.length * 0.2;
      return { r, used, fromBasics, missing: [...missing, ...missingBasics], score };
    })
    // Mindestens eine Pflichtzutat muss da sein und mindestens ein Rest muss verwendet werden
    .filter((x) => x.missing.length <= 1 && x.used.length > 0 && x.r.required.some((q) => hasIngredient([...pantry, ...opts.basics], q)))
    .sort((a, b) => b.score - a.score)
    .slice(0, opts.limit ?? 6)
    .map(({ r, used, fromBasics, missing }) => ({
      name: r.name,
      cuisine: cuisineLabel(r.cuisine),
      timeMinutes: r.time,
      portions: opts.persons ? `für ${opts.persons} ${opts.persons === 1 ? 'Person' : 'Personen'}` : '1–2 Portionen',
      why: missing.length ? `Fast alles da, nur ${cap(missing[0])} fehlt.` : 'Alles Nötige ist da.',
      used: used.map(cap),
      missing: missing.map(cap),
      basics: fromBasics,
      steps: r.steps,
      dish: dishKind(r.name),
      source: 'sammlung' as const,
    }));
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
