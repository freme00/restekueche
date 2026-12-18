import { plainName, servesFor, splitAmount, tidyEntry } from './amounts.ts';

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
  { key: 'alle', label: 'Überrasch mich' },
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

/** Küchenhelfer zum schnellen Antippen; dazu kann man eigene ergänzen. */
export const TOOLS = ['Herd', 'Backofen', 'Pfanne', 'Topf', 'Mikrowelle', 'Pürierstab', 'Airfryer', 'Wok', 'Toaster'];
/** Was eine normale Küche hat, solange man nichts anderes einträgt. */
export const DEFAULT_TOOLS = ['Herd', 'Backofen', 'Pfanne', 'Topf'];

/** Ob ohne diese Küchenhelfer gebacken oder überbacken werden kann. */
export const canBake = (tools?: string[]) => !tools || tools.some((x) => /ofen|airfryer|heißluft|heissluft/i.test(x));

/** Welche Zeichnung zu einem Gericht passt. */
export type DishKind =
  | 'pfanne' | 'nudeln' | 'schale' | 'topf' | 'fladen' | 'salat' | 'brot' | 'ofen'
  | 'pfannkuchen' | 'suppe' | 'curry' | 'fruehstueck' | 'fisch' | 'haehnchen' | 'wrap' | 'dip' | 'kartoffel' | 'pizza' | 'puffer' | 'omelett';
export const DISH_KINDS: DishKind[] = [
  'pfanne', 'nudeln', 'schale', 'topf', 'fladen', 'salat', 'brot', 'ofen',
  'pfannkuchen', 'suppe', 'curry', 'fruehstueck', 'fisch', 'haehnchen', 'wrap', 'dip', 'kartoffel', 'pizza', 'puffer', 'omelett',
];

// Verwandte Zeichnungen, falls zwei Rezepte dieselbe bekämen. Nur was wirklich zum Gericht passt.
const DISH_ALT: Partial<Record<DishKind, DishKind[]>> = {
  nudeln: ['schale', 'topf', 'pfanne'],
  pfanne: ['schale', 'topf', 'kartoffel'],
  schale: ['pfanne', 'topf', 'curry'],
  topf: ['suppe', 'curry', 'schale'],
  suppe: ['topf', 'schale'],
  curry: ['schale', 'topf', 'suppe'],
  salat: ['schale', 'wrap'],
  ofen: ['kartoffel', 'pfanne'],
  kartoffel: ['pfanne', 'ofen'],
  brot: ['fladen'],
  fladen: ['wrap', 'brot', 'pizza'],
  wrap: ['fladen', 'brot'],
  haehnchen: ['pfanne', 'schale'],
  fisch: ['pfanne', 'schale'],
  fruehstueck: ['schale', 'pfannkuchen'],
  pfannkuchen: ['fruehstueck', 'pfanne'],
  dip: ['brot', 'salat'],
  pizza: ['fladen', 'ofen'],
  puffer: ['pfanne', 'kartoffel'],
  omelett: ['pfanne', 'fruehstueck'],
};

/**
 * Sorgt dafür, dass im Ergebnis-Raster möglichst keine Zeichnung doppelt vorkommt.
 * Gibt es keine verwandte mehr, bleibt die passende Zeichnung lieber zweimal stehen, als dass ein Salat über dem Bratreis hängt.
 */
export function distinctDishes<T extends { dish: DishKind }>(list: T[]): T[] {
  const used = new Set<DishKind>();
  return list.map((r) => {
    let d = r.dish;
    if (used.has(d)) d = (DISH_ALT[d] ?? []).find((a) => !used.has(a)) ?? d;
    used.add(d);
    return d === r.dish ? r : { ...r, dish: d };
  });
}

// Reihenfolge zählt: Das erste passende Wort gewinnt.
const DISH_WORDS: [DishKind, RegExp][] = [
  ['puffer', /puffer|rösti|reibekuchen|latke|fritter|bratling|frikadellchen aus gemüse|pakora|bhaji/],
  ['omelett', /omelett|omelette|frittata|tortilla de|eierstich|rührei/],
  ['fruehstueck', /porridge|müsli|haferbrei|overnight|granola|joghurt-bowl|frühstück/],
  ['pfannkuchen', /pfannkuchen|pancake|crêpe|crepe|eierkuchen|kaiserschmarrn|waffel|plinse/],
  ['pizza', /pizza|flammkuchen|focaccia/],
  ['dip', /tzatziki|hummus|dip|aufstrich|guacamole|raita|baba/],
  ['fisch', /lachs|fisch|thunfisch|forelle|garnele|shrimp|kabeljau|sardine/],
  ['haehnchen', /hähnchen|huhn|hühnchen|chicken|pute|schnitzel|frikadelle|bulette|steak/],
  ['wrap', /wrap|burrito|dürüm|rolle|roll\b|frühlingsrolle/],
  ['salat', /salat|tabouleh/],
  ['nudeln', /nudel|pasta|spaghetti|penne|fusilli|ramen|udon|lasagne|gnocchi|makkaroni|spätzle|tagliatelle|linguine|bolognese|carbonara|rigatoni|farfalle/],
  ['curry', /curry|\bdah?l\b|korma|masala|tikka/],
  ['suppe', /suppe|brühe|minestrone|ramen-suppe|pho/],
  ['fladen', /quesadilla|tortilla|fladen|taco/],
  ['kartoffel', /kartoffel|pommes|bratkartoffel|stampf|püree|gnocchi/],
  ['brot', /brot|bruschetta|toast|sandwich|stulle|crostini/],
  ['ofen', /ofen|auflauf|gratin|überbacken|gebacken|blech|quiche|tarte|zwiebelkuchen|gefüllte|hackbraten/],
  ['topf', /eintopf|chili|stew|gulasch|ragout|risotto|topf/],
  ['schale', /reis|bowl|schale|bibimbap|congee|couscous|bulgur|quinoa/],
  ['pfanne', /pfanne|frittata|shakshuka|rührei|spiegelei|gebraten|omelett|hash|röst/],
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
  /** Von diesen muss mindestens eine (oder `min`) als Rest da sein, sonst ergibt das Gericht keinen Sinn */
  anyOf?: string[];
  min?: number;
  /** Optionale Zutaten, die das Gericht besser machen */
  optional: string[];
  /** Basics, die das Rezept braucht */
  basics: string[];
  steps: string[];
  /** geht nur mit Backofen (oder Airfryer) */
  oven?: boolean;
}

// Schritte nennen Faustmengen pro Person und sagen „falls da“ bei allem, was nicht Pflicht ist.
const DB: LocalRecipe[] = [
  {
    name: 'Gebratener Eierreis', cuisine: 'asiatisch', time: 15,
    required: ['reis', 'ei', 'sojasauce'], optional: ['frühlingszwiebel', 'erbsen', 'karotte', 'paprika'], basics: ['Öl'],
    steps: [
      'Reis vom Vortag bereitlegen. Frischen Reis vorher etwa 12 Minuten gar kochen und ausdampfen lassen (pro Person etwa 75 g).',
      'Gemüse, falls da, klein schneiden und in Öl scharf anbraten.',
      'Reis dazugeben und 3 Minuten kräftig braten, bis er durch und durch heiß ist. An den Rand schieben, Eier in die Lücke schlagen und stocken lassen.',
      'Alles mischen und mit Sojasauce abschmecken.',
    ],
  },
  {
    name: 'Nudeln in Erdnusssauce', cuisine: 'asiatisch', time: 15,
    required: ['nudeln', 'erdnussbutter', 'sojasauce'], optional: ['karotte', 'gurke', 'frühlingszwiebel', 'chili', 'limette'], basics: ['Zucker'],
    steps: [
      'Nudeln nach Packungsangabe kochen (etwa 100 g pro Person), eine Tasse Nudelwasser aufheben.',
      'Pro Person je 1 EL Erdnussbutter und Sojasauce mit einer Prise Zucker und etwas Nudelwasser glatt rühren.',
      'Mit den Nudeln mischen. Rohes Gemüse in feinen Streifen passt gut dazu, falls da.',
    ],
  },
  {
    name: 'Gemüsepfanne mit Reis', cuisine: 'asiatisch', time: 25,
    required: ['reis'], anyOf: ['brokkoli', 'karotte', 'paprika', 'zucchini', 'pilze', 'erbsen', 'pak choi', 'lauch', 'spinat', 'blumenkohl', 'mais'],
    optional: ['sojasauce', 'ingwer', 'knoblauch', 'zwiebel'], basics: ['Öl', 'Salz'],
    steps: [
      'Reis nach Packungsangabe kochen (pro Person etwa 75 g).',
      'Gemüse in Streifen schneiden und in Öl 5 Minuten scharf anbraten.',
      'Mit Salz abschmecken, dazu Sojasauce, Ingwer oder Knoblauch, falls da. Zum Reis servieren.',
    ],
  },
  {
    name: 'Nudeln aglio e olio', cuisine: 'italienisch', time: 15,
    required: ['nudeln', 'knoblauch'], optional: ['chili', 'petersilie', 'parmesan', 'zitrone'], basics: ['Öl', 'Salz'],
    steps: [
      'Nudeln in Salzwasser bissfest kochen (etwa 100 g pro Person), eine Tasse Kochwasser aufheben.',
      'Knoblauch in Scheiben in reichlich Öl bei kleiner Hitze langsam goldgelb werden lassen. Chili dazu, wer mag.',
      'Nudeln mit einem Schluck Kochwasser in die Pfanne geben und schwenken, bis es sämig wird.',
    ],
  },
  {
    name: 'Frittata mit Resten', cuisine: 'italienisch', time: 20,
    required: ['ei'], optional: ['zucchini', 'kartoffel', 'paprika', 'käse', 'feta', 'parmesan', 'zwiebel', 'spinat', 'schinken', 'tomate', 'pilze', 'lauch', 'brokkoli'],
    basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Gemüse oder andere Reste, falls da, klein schneiden und in einer Pfanne in Öl anbraten.',
      'Pro Person 1 bis 2 Eier mit Salz und Pfeffer verquirlen, gern mit etwas Käse oder Feta, und darübergießen.',
      'Bei kleiner Hitze zugedeckt etwa 8 Minuten stocken lassen.',
    ],
  },
  {
    name: 'Tomaten-Risotto', cuisine: 'italienisch', time: 35,
    required: ['reis', 'tomate'], optional: ['zwiebel', 'parmesan', 'butter', 'knoblauch'], basics: ['Öl', 'Salz'],
    steps: [
      'Zwiebel, falls da, fein würfeln und in Öl anschwitzen. Reis (pro Person etwa 80 g) kurz mitrösten.',
      'Gehackte Tomaten zugeben. Den Reis unter Rühren etwa 20 Minuten garen und dabei nach und nach heißes Wasser oder Brühe angießen, bis er weich und cremig ist.',
      'Salzen und zum Schluss Butter oder Käse unterrühren, falls da.',
    ],
  },
  {
    name: 'Bruschetta', cuisine: 'italienisch', time: 10,
    required: ['brot', 'tomate'], optional: ['knoblauch', 'basilikum', 'zwiebel'], basics: ['Öl', 'Salz'],
    steps: [
      'Brot rösten und, wer mag, mit einer Knoblauchzehe einreiben.',
      'Tomaten würfeln und mit Öl und Salz mischen, dazu Kräuter, falls da.',
      'Auf das Brot geben und gleich essen.',
    ],
  },
  {
    name: 'Ofen-Feta mit Gemüse', cuisine: 'mediterran', time: 25, oven: true,
    required: ['feta'], anyOf: ['tomate', 'paprika', 'zwiebel', 'oliven', 'zucchini', 'aubergine', 'pilze'], optional: [], basics: ['Öl', 'Pfeffer'],
    steps: [
      'Ofen auf 200 °C vorheizen. Feta in eine Form legen, Gemüse in Stücken drumherum verteilen.',
      'Mit Öl und Pfeffer würzen, dazu Oregano oder Thymian, falls da.',
      'Etwa 20 Minuten backen, bis der Feta weich ist. Dazu passt Brot.',
    ],
  },
  {
    name: 'Kichererbsen-Pfanne', cuisine: 'mediterran', time: 20,
    required: ['kichererbsen'], anyOf: ['spinat', 'tomate', 'zwiebel', 'knoblauch', 'paprika', 'zucchini', 'joghurt'], optional: [], basics: ['Öl', 'Salz'],
    steps: [
      'Kichererbsen aus Dose oder Glas abgießen und abspülen. Zwiebel und Knoblauch, falls da, in Öl anbraten.',
      'Kichererbsen dazugeben und etwa 8 Minuten knusprig braten. Salzen, dazu Paprikapulver oder Kreuzkümmel, wer hat.',
      'Spinat oder Tomaten unterheben und kurz zusammenfallen lassen. Ein Klecks Joghurt passt gut dazu.',
    ],
  },
  {
    name: 'Quesadillas', cuisine: 'mexikanisch', time: 15,
    required: ['tortilla', 'käse'], optional: ['bohnen', 'mais', 'paprika', 'zwiebel', 'hähnchen'], basics: [],
    steps: [
      'Eine Tortilla-Hälfte mit Käse und Resten belegen: Bohnen, Mais, Paprika oder bereits gegartes Hähnchen, was da ist.',
      'Zuklappen und in der trockenen Pfanne von jeder Seite etwa 2 Minuten knusprig braten, bis der Käse schmilzt.',
      'In Stücke schneiden.',
    ],
  },
  {
    name: 'Bohnen-Chili', cuisine: 'mexikanisch', time: 30,
    required: ['bohnen', 'tomate'], optional: ['zwiebel', 'mais', 'paprika', 'chili', 'reis'], basics: ['Öl', 'Salz'],
    steps: [
      'Zwiebel und Paprika, falls da, würfeln und in Öl anbraten. Chili oder Paprikapulver dazu, wer mag.',
      'Bohnen aus der Dose abgießen und abspülen, mit den Tomaten zugeben und 20 Minuten köcheln. Getrocknete Bohnen müssen vorher eingeweicht und ganz weich gekocht sein.',
      'Salzen und mit Reis oder Brot servieren, falls da.',
    ],
  },
  {
    name: 'Linsen-Dal', cuisine: 'indisch', time: 30,
    required: ['linsen', 'curry'], optional: ['zwiebel', 'knoblauch', 'ingwer', 'tomate', 'kokosmilch'], basics: ['Öl', 'Salz'],
    steps: [
      'Zwiebel, Knoblauch und Ingwer, falls da, fein hacken und in Öl anbraten. Curry kurz mitrösten.',
      'Linsen (pro Person etwa 70 g) mit der dreifachen Menge Wasser zugeben. Rote Linsen etwa 20 Minuten köcheln, bis sie zerfallen. Braune oder grüne Linsen brauchen ungefähr doppelt so lange.',
      'Mit Tomate oder Kokosmilch verfeinern, falls da, und salzen.',
    ],
  },
  {
    name: 'Kartoffel-Curry', cuisine: 'indisch', time: 30,
    required: ['kartoffel', 'curry'], optional: ['zwiebel', 'kokosmilch', 'erbsen', 'tomate', 'spinat'], basics: ['Öl', 'Salz'],
    steps: [
      'Kartoffeln (pro Person etwa 250 g) würfeln und in Öl anbraten, Zwiebel dazu, falls da.',
      'Curry kurz mitrösten, dann mit Kokosmilch oder Wasser ablöschen, bis alles knapp bedeckt ist.',
      'Etwa 15 Minuten köcheln, bis die Kartoffeln weich sind. Salzen.',
    ],
  },
  {
    name: 'Bratkartoffeln mit Spiegelei', cuisine: 'deutsch', time: 25,
    required: ['kartoffel', 'ei'], optional: ['zwiebel', 'speck', 'gurke'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Kartoffeln (gern gekocht vom Vortag) in Scheiben schneiden.',
      'In Öl bei mittlerer Hitze etwa 15 Minuten knusprig braten, dabei nur ab und zu wenden. Zwiebel oder Speck dazu, falls da.',
      'Spiegeleier daneben braten, salzen und pfeffern.',
    ],
  },
  {
    name: 'Bauernfrühstück', cuisine: 'deutsch', time: 20,
    required: ['kartoffel', 'ei'], optional: ['zwiebel', 'speck', 'schinken', 'paprika', 'schnittlauch', 'gurke'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Kartoffeln (am besten gekocht vom Vortag) in Scheiben schneiden, pro Person etwa 200 g. Rohe Kartoffeln vorher 10 Minuten in Salzwasser vorkochen.',
      'In Öl 8 Minuten goldbraun braten. Zwiebel und Speck, falls da, in Würfeln die letzten 3 Minuten mitbraten.',
      'Pro Person 2 Eier verquirlen, salzen, pfeffern, darübergießen und bei kleiner Hitze 3 Minuten stocken lassen.',
      'Mit Gurke oder Schnittlauch servieren, falls da.',
    ],
  },
  {
    name: 'Rührei mit Speck und Zwiebeln', cuisine: 'deutsch', time: 10,
    required: ['ei'], optional: ['speck', 'schinken', 'zwiebel', 'frühlingszwiebel', 'tomate', 'käse', 'pilze', 'brot', 'schnittlauch'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Speck oder Schinken und Zwiebel, falls da, klein schneiden und in wenig Öl 3 Minuten anbraten.',
      'Pro Person 2 bis 3 Eier verquirlen, salzen, pfeffern und dazugeben.',
      'Bei kleiner Hitze langsam rühren, bis die Eier gerade gestockt sind (2 bis 3 Minuten). Mit Brot servieren, falls da.',
    ],
  },
  {
    name: 'Herzhafte Pfannkuchen', cuisine: 'deutsch', time: 20,
    required: ['ei', 'milch'], optional: ['käse', 'schinken', 'spinat', 'pilze'], basics: ['Mehl', 'Salz', 'Öl'],
    steps: [
      'Pro Person 1 Ei, 60 g Mehl und 125 ml Milch mit einer Prise Salz glatt rühren.',
      'Wenig Öl in der Pfanne erhitzen und den Teig dünn ausbacken, von jeder Seite etwa 2 Minuten.',
      'Mit Käse, Schinken oder Gemüseresten füllen, was da ist, und einrollen.',
    ],
  },
  {
    name: 'Käsenudeln mit Röstzwiebeln', cuisine: 'deutsch', time: 20,
    required: ['nudeln', 'käse'], optional: ['zwiebel', 'butter', 'milch'], basics: ['Salz', 'Öl'],
    steps: [
      'Nudeln in Salzwasser kochen (etwa 100 g pro Person).',
      'Zwiebeln, falls da, in Butter oder Öl bei mittlerer Hitze etwa 10 Minuten braun braten.',
      'Nudeln abgießen und zurück in den Topf geben. Käse und einen Schluck Milch oder Nudelwasser unterrühren, bis der Käse schmilzt. Zwiebeln darüber.',
    ],
  },
  {
    name: 'Shakshuka', cuisine: 'orientalisch', time: 25,
    required: ['ei', 'tomate'], optional: ['paprika', 'zwiebel', 'knoblauch', 'kreuzkümmel', 'feta'], basics: ['Öl', 'Salz'],
    steps: [
      'Zwiebel und Paprika, falls da, in Öl weich braten. Knoblauch und Kreuzkümmel dazu, wer hat.',
      'Tomaten zugeben, salzen und 10 Minuten einkochen.',
      'Mulden machen, Eier hineinschlagen und zugedeckt etwa 6 Minuten stocken lassen.',
    ],
  },
  {
    name: 'Couscous-Salat', cuisine: 'orientalisch', time: 15,
    required: ['couscous'], optional: ['gurke', 'tomate', 'paprika', 'zitrone', 'minze', 'feta', 'kichererbsen'], basics: ['Öl', 'Salz'],
    steps: [
      'Couscous (pro Person etwa 70 g) mit der gleichen Menge kochendem Salzwasser übergießen und zugedeckt 5 Minuten quellen lassen.',
      'Gemüse, falls da, klein würfeln.',
      'Couscous mit einer Gabel auflockern und alles mit Öl und Salz mischen, dazu Zitrone, wer hat.',
    ],
  },
  {
    name: 'Spaghetti al pomodoro', cuisine: 'italienisch', time: 20,
    required: ['nudeln', 'tomate'], optional: ['knoblauch', 'zwiebel', 'basilikum', 'parmesan', 'chili', 'oliven'], basics: ['Öl', 'Salz', 'Zucker'],
    steps: [
      'Nudeln in reichlich Salzwasser bissfest kochen (etwa 100 g pro Person).',
      'Zwiebel oder Knoblauch, falls da, fein hacken und in Öl glasig dünsten.',
      'Tomaten dazugeben, mit einer Prise Zucker und Salz 10 Minuten sämig einkochen.',
      'Nudeln mit einem Schluck Kochwasser in die Soße geben und schwenken. Mit Käse oder Basilikum servieren, falls da.',
    ],
  },
  {
    name: 'Carbonara auf die schnelle Art', cuisine: 'italienisch', time: 20,
    required: ['nudeln', 'ei'], optional: ['speck', 'schinken', 'parmesan', 'käse', 'knoblauch'], basics: ['Salz', 'Pfeffer'],
    steps: [
      'Nudeln in Salzwasser bissfest kochen (etwa 100 g pro Person), eine Tasse Kochwasser aufheben.',
      'Speck oder Schinken, falls da, in einer großen Pfanne knusprig braten. Pfanne vom Herd ziehen.',
      'Pro Person 1 Ei mit viel Pfeffer verquirlen, dazu geriebener Käse, falls da.',
      'Heiße Nudeln in die Pfanne geben, Eier und einen Schluck Kochwasser zügig unterrühren, bis eine cremige Soße entsteht. Nicht mehr erhitzen, sonst stockt das Ei.',
    ],
  },
  {
    name: 'Nudeln in Sahnesoße', cuisine: 'italienisch', time: 20,
    required: ['nudeln', 'sahne'], optional: ['schinken', 'speck', 'erbsen', 'pilze', 'zwiebel', 'knoblauch', 'parmesan', 'käse', 'spinat'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Nudeln in Salzwasser bissfest kochen (etwa 100 g pro Person).',
      'Zwiebel, Schinken oder Pilze, falls da, in Öl anbraten.',
      'Sahne angießen (pro Person etwa 75 ml) und 3 Minuten sanft einkochen. Salzen und pfeffern.',
      'Nudeln unterheben. Käse darüber, wer mag.',
    ],
  },
  {
    name: 'Schnelle Bolognese', cuisine: 'italienisch', time: 30,
    required: ['hackfleisch', 'nudeln'], optional: ['tomate', 'zwiebel', 'karotte', 'knoblauch', 'parmesan', 'paprika'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Nudeln in Salzwasser kochen (etwa 100 g pro Person).',
      'Hackfleisch in Öl krümelig und rundum braun anbraten. Zwiebel und klein gewürfelte Karotte dazu, falls da.',
      'Tomaten oder einen guten Schluck Wasser zugeben, salzen, pfeffern und 15 Minuten köcheln lassen.',
      'Mit den Nudeln mischen. Käse darüber, wer mag.',
    ],
  },
  {
    name: 'Hack-Reis-Pfanne', cuisine: 'orientalisch', time: 25,
    required: ['hackfleisch', 'reis'], optional: ['zwiebel', 'paprika', 'tomate', 'joghurt', 'petersilie', 'kreuzkümmel'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Reis nach Packungsangabe kochen (pro Person etwa 75 g) oder Reis vom Vortag bereitlegen.',
      'Hack in Öl kräftig anbraten, bis es krümelig und ganz durchgebraten ist. Zwiebel und Paprika dazu, falls da. Mit Salz und Pfeffer würzen, dazu Kreuzkümmel, wer hat.',
      'Reis unterheben und 3 Minuten mitbraten.',
      'Mit einem Klecks Joghurt servieren, falls da.',
    ],
  },
  {
    name: 'Bunte Reste-Reispfanne', cuisine: 'asiatisch', time: 15,
    required: ['reis'], anyOf: ['karotte', 'paprika', 'erbsen', 'mais', 'zwiebel', 'frühlingszwiebel', 'brokkoli', 'zucchini', 'pilze', 'hähnchen', 'ei', 'tofu'],
    optional: ['sojasauce'], basics: ['Öl', 'Salz'],
    steps: [
      '{vortag|Reis vom Vortag mit den Fingern auflockern.}{!vortag|Reis etwa 12 Minuten gar kochen und gut ausdampfen lassen (pro Person etwa 75 g).}',
      'Gemüse klein würfeln. {hähnchen|Hähnchen zuerst in Öl ganz durchbraten und herausnehmen. }{tofu|Tofu zuerst in Öl knusprig braten und herausnehmen. }Das Gemüse in einer großen Pfanne in Öl scharf anbraten.',
      'Reis dazugeben und 4 bis 5 Minuten mitbraten, bis er durch und durch heiß und leicht knusprig ist.',
      '{ei|Reis an den Rand schieben, die Eier in die Mitte schlagen, kurz stocken lassen und unterrühren.}',
      '{sojasauce|Mit Sojasauce abschmecken.}{!sojasauce|Mit Salz und Pfeffer abschmecken.}',
    ],
  },
  {
    name: 'Hähnchen-Gemüse-Pfanne', cuisine: 'asiatisch', time: 20,
    required: ['hähnchen'], optional: ['brokkoli', 'paprika', 'karotte', 'zucchini', 'zwiebel', 'ingwer', 'knoblauch', 'sojasauce', 'reis', 'nudeln'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Hähnchen in Streifen schneiden, salzen und in Öl etwa 6 Minuten goldbraun und ganz durch braten. Herausnehmen.',
      'Gemüse, falls da, in mundgerechte Stücke schneiden und in derselben Pfanne bissfest braten.',
      'Hähnchen zurück in die Pfanne geben und abschmecken, mit Ingwer, Knoblauch oder Sojasauce, falls da.',
      'Dazu passen Reis oder Nudeln.',
    ],
  },
  {
    name: 'Knusper-Tofu mit Gemüse', cuisine: 'asiatisch', time: 20,
    required: ['tofu'], optional: ['pak choi', 'brokkoli', 'paprika', 'sojasauce', 'ingwer', 'knoblauch', 'reis', 'sesam'], basics: ['Öl', 'Mehl', 'Salz'],
    steps: [
      'Tofu trocken tupfen, würfeln und in etwas Mehl wenden.',
      'In Öl rundum etwa 6 Minuten knusprig braten. Herausnehmen.',
      'Gemüse, falls da, kurz scharf anbraten. Ingwer und Knoblauch dazu, wer hat.',
      'Tofu wieder dazugeben. {sojasauce|Mit Sojasauce abschmecken.}{!sojasauce|Mit Salz abschmecken.} Dazu passt Reis.',
    ],
  },
  {
    name: 'Bunte Gemüsepfanne', cuisine: 'mediterran', time: 20,
    required: [], anyOf: ['zucchini', 'paprika', 'aubergine', 'pilze', 'brokkoli', 'tomate', 'spinat', 'karotte', 'lauch', 'blumenkohl', 'kohlrabi', 'mais', 'erbsen', 'fenchel'], min: 2,
    optional: ['zwiebel', 'knoblauch', 'feta', 'käse', 'ei', 'reis', 'nudeln', 'brot'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Gemüse in mundgerechte Stücke schneiden, das festeste zuerst.',
      'In Öl bei kräftiger Hitze etwa 8 Minuten braten, bis es Farbe hat und noch Biss. Zwiebel und Knoblauch dazu, falls da.',
      'Salzen und pfeffern. Feta oder Käse darüberbröseln, wer hat.',
      'Dazu passen Brot, Reis oder Nudeln.',
    ],
  },
  {
    name: 'Tzatziki mit Brot', cuisine: 'mediterran', time: 10,
    required: ['joghurt', 'gurke'], optional: ['knoblauch', 'brot', 'dill', 'minze', 'zitrone', 'oliven', 'tomate'], basics: ['Öl', 'Salz'],
    steps: [
      'Gurke grob reiben, salzen und gut ausdrücken.',
      'Mit Joghurt und einem Schuss Öl verrühren, dazu fein gehackter Knoblauch, falls da.',
      'Mit Salz abschmecken, dazu Zitrone oder Kräuter, wer hat.',
      'Dazu passt geröstetes Brot.',
    ],
  },
  {
    name: 'Käse-Schinken-Toast', cuisine: 'deutsch', time: 10,
    required: ['brot', 'käse'], optional: ['schinken', 'tomate', 'gurke', 'ei', 'senf'], basics: ['Pfeffer'],
    steps: [
      'Brot belegen: mit Schinken und Tomatenscheiben, falls da.',
      'Großzügig Käse darüber geben.',
      'In der Pfanne mit Deckel bei kleiner Hitze etwa 4 Minuten oder im Ofen bei 200 °C überbacken, bis der Käse schmilzt.',
      'Mit Pfeffer bestreuen und warm essen.',
    ],
  },
  {
    name: 'Gemüsesuppe aus Resten', cuisine: 'deutsch', time: 30,
    required: [], anyOf: ['karotte', 'kartoffel', 'lauch', 'sellerie', 'zucchini', 'erbsen', 'brokkoli', 'blumenkohl', 'kohlrabi'],
    optional: ['zwiebel', 'nudeln', 'würstchen'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Gemüse und Zwiebel, falls da, klein würfeln.',
      'In einem Topf in Öl kurz anschwitzen.',
      'Mit Wasser oder Brühe bedecken, salzen und etwa 20 Minuten weich köcheln.',
      'Wer mag, lässt zum Schluss ein paar Nudeln oder Würstchen mitziehen. Abschmecken.',
    ],
  },
  {
    name: 'Cremige Kürbissuppe', cuisine: 'deutsch', time: 30,
    required: ['kürbis'], optional: ['zwiebel', 'karotte', 'kartoffel', 'ingwer', 'kokosmilch', 'sahne', 'curry'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Kürbis würfeln (pro Person etwa 300 g), Zwiebel und Karotte dazu, falls da.',
      'In Öl anschwitzen, nach Lust Ingwer und Curry dazu.',
      'Mit Wasser knapp bedecken und 20 Minuten weich kochen.',
      'Fein pürieren oder mit dem Kartoffelstampfer zerdrücken. Mit Kokosmilch oder Sahne verfeinern, falls da, und abschmecken.',
    ],
  },
  {
    name: 'Süße Pfannkuchen', cuisine: 'deutsch', time: 20,
    required: ['ei', 'milch'], optional: ['apfel', 'banane', 'zimt', 'marmelade', 'beeren'], basics: ['Mehl', 'Zucker', 'Öl'],
    steps: [
      'Pro Person 1 Ei, 60 g Mehl und 125 ml Milch mit einem Löffel Zucker glatt rühren und kurz quellen lassen.',
      'Wenig Öl in der Pfanne erhitzen und den Teig dünn ausbacken, von jeder Seite etwa 2 Minuten.',
      'Apfel- oder Bananenscheiben gleich mit einbacken, falls da.',
      'Mit Zimtzucker oder Marmelade servieren, wer hat.',
    ],
  },
  {
    name: 'Apfel-Porridge', cuisine: 'deutsch', time: 10,
    required: ['haferflocken'], optional: ['apfel', 'banane', 'milch', 'zimt', 'nüsse', 'beeren', 'joghurt'], basics: ['Zucker', 'Salz'],
    steps: [
      'Pro Person 50 g Haferflocken mit 250 ml Milch oder Wasser und einer Prise Salz aufkochen.',
      'Unter Rühren 4 Minuten cremig köcheln.',
      'Apfel reiben und unterrühren, falls da. Mit etwas Zucker abschmecken, dazu Zimt, wer hat.',
      'Mit Nüssen oder Beeren toppen, falls da.',
    ],
  },
  {
    name: 'Zitronen-Lachs mit Gemüse', cuisine: 'mediterran', time: 20,
    required: ['lachs'], optional: ['zitrone', 'kartoffel', 'zucchini', 'brokkoli', 'spinat', 'dill', 'reis'], basics: ['Öl', 'Salz', 'Pfeffer'],
    steps: [
      'Lachs salzen und pfeffern.',
      'Gemüse, falls da, in Öl bissfest braten und beiseitestellen.',
      'Lachs auf der Hautseite 4 Minuten braten, wenden und 2 Minuten fertig garen.',
      'Mit Zitrone beträufeln, falls da, und mit dem Gemüse servieren.',
    ],
  },
  {
    name: 'Kokos-Curry mit Gemüse', cuisine: 'indisch', time: 25,
    required: ['kokosmilch', 'curry'], anyOf: ['kichererbsen', 'spinat', 'karotte', 'paprika', 'süßkartoffel', 'kartoffel', 'brokkoli', 'zucchini', 'blumenkohl', 'erbsen', 'tofu'],
    optional: ['zwiebel', 'tomate', 'reis'], basics: ['Öl', 'Salz'],
    steps: [
      'Zwiebel, falls da, und Gemüse würfeln und in Öl anbraten.',
      'Curry kurz mitrösten.',
      'Mit Kokosmilch ablöschen und 15 Minuten köcheln, bis alles weich ist.',
      'Salzen. Dazu passt Reis.',
    ],
  },
];

const ALIAS: Record<string, string> = {
  eier: 'ei', tomaten: 'tomate', dosentomaten: 'tomate', passata: 'tomate', tomatensauce: 'tomate', tomatensoße: 'tomate', tomatensosse: 'tomate',
  kartoffeln: 'kartoffel', zwiebeln: 'zwiebel', schalotte: 'zwiebel', schalotten: 'zwiebel',
  pasta: 'nudeln', nudel: 'nudeln', spaghetti: 'nudeln', spaghettini: 'nudeln', penne: 'nudeln', fusilli: 'nudeln', tagliatelle: 'nudeln',
  makkaroni: 'nudeln', maccheroni: 'nudeln', rigatoni: 'nudeln', farfalle: 'nudeln', linguine: 'nudeln', spätzle: 'nudeln', spirelli: 'nudeln',
  soja: 'sojasauce', sojasoße: 'sojasauce', sojasosse: 'sojasauce',
  karotten: 'karotte', möhre: 'karotte', möhren: 'karotte', tortillas: 'tortilla', wraps: 'tortilla', wrap: 'tortilla',
  toast: 'brot', brötchen: 'brot', baguette: 'brot', ciabatta: 'brot', semmel: 'brot', semmeln: 'brot',
  gouda: 'käse', mozzarella: 'käse', cheddar: 'käse', emmentaler: 'käse', schafskäse: 'feta', hirtenkäse: 'feta',
  kidneybohnen: 'bohnen', bohne: 'bohnen', champignons: 'pilze', champignon: 'pilze', pilz: 'pilze',
  zucchinis: 'zucchini', zuchini: 'zucchini', zuccini: 'zucchini', broccoli: 'brokkoli',
  paprikaschote: 'paprika', paprikaschoten: 'paprika', paprikas: 'paprika',
  linse: 'linsen', erbse: 'erbsen', kichererbse: 'kichererbsen', gurken: 'gurke', zitronen: 'zitrone', zitronensaft: 'zitrone',
  limetten: 'limette', knoblauchzehe: 'knoblauch', knoblauchzehen: 'knoblauch',
  hähnchenbrust: 'hähnchen', hähnchenbrustfilet: 'hähnchen', hähnchenfilet: 'hähnchen', hühnchen: 'hähnchen', hühnerbrust: 'hähnchen',
  hühnerbrustfilet: 'hähnchen', putenbrust: 'hähnchen', putenfilet: 'hähnchen',
  frühlingszwiebeln: 'frühlingszwiebel', lauchzwiebel: 'frühlingszwiebel', lauchzwiebeln: 'frühlingszwiebel',
  hack: 'hackfleisch', rinderhack: 'hackfleisch', gehacktes: 'hackfleisch', mett: 'hackfleisch',
  äpfel: 'apfel', bananen: 'banane', naturjoghurt: 'joghurt', joghurts: 'joghurt', haferflocke: 'haferflocken',
  lachsfilet: 'lachs', hokkaido: 'kürbis', butternut: 'kürbis',
  currypulver: 'curry', currypaste: 'curry', chiliflocken: 'chili', chilischote: 'chili',
  kuskus: 'couscous', 'cous cous': 'couscous', 'pak-choi': 'pak choi', pakchoi: 'pak choi',
  bockwurst: 'würstchen', wiener: 'würstchen', speckwürfel: 'speck', schlagsahne: 'sahne', kochsahne: 'sahne',
};

// Was trotz gleichem Wortteil NICHT als die Zutat zählt (geprüft am ganzen Eintrag).
const NOT_A: Record<string, RegExp> = {
  ei: /(^|[\s-])eis($|[\s-])/,
  milch: /kokosmilch|buttermilch|kondensmilch/,
  butter: /erdnussbutter|mandelbutter|kakaobutter/,
  reis: /milchreis/,
  erbsen: /kichererbse/,
  bohnen: /kaffeebohne|vanillebohne|grüne bohne|brechbohne|stangenbohne|buschbohne|prinzessbohne|sojabohne/,
  joghurt: /fruchtjoghurt|vanillejoghurt|erdbeerjoghurt|trinkjoghurt|joghurt-?drink/,
  gurke: /gewürzgurke|essiggurke|salzgurke|senfgurke|saure gurke/,
  brot: /knäckebrot/,
  käse: /frischkäse|hüttenkäse/,
  zwiebel: /frühlingszwiebel|lauchzwiebel|röstzwiebel/,
  mehl: /paniermehl|semmelmehl/,
  tortilla: /chips/,
  paprika: /paprika[\s-](edelsüß|rosenscharf|geräuchert|scharf|süß)/,
  sojasauce: /soja[\s-]?(joghurt|milch|drink|schnetzel|bohne|granulat|sahne|quark)/,
  tomate: /getrocknete tomate/,
  chili: /chili[\s-]?(sauce|soße|sosse)/,
  lachs: /räucherlachs|lachsschinken/,
};

const UNIT_PREFIX = /^(?:dosen?|packung(?:en)?|bund|scheiben?|handvoll|glas|gläser|becher|zehen?|tassen?|tüten?|beutel|stück|stk)\s+/;
const NUMBER_WORDS = /^(ein|eine|einen|einer|zwei|drei|vier|fünf|sechs|ein paar|paar|einige|halbe?|halber|halbes|etwas|rest|reste|bisschen|wenig|viel)\s+/;

/** "3 Eier", "Rest Feta", "200g Reis", "2 Dosen Kichererbsen", "eine Dose Mais" -> "ei", "feta", "reis", "kichererbsen", "mais" */
export function normalize(item: string): string {
  let w = tidyEntry(item).toLowerCase().replace(/[.!]+$/, '');
  // "Eier, 3 Stück" -> Mengen hinten abschneiden
  w = w.replace(/[,(]?\s*\d+([.,/]\d+)?\s*(stück|stk|g|gr|kg|ml|l)?\.?\)?$/, '').trim();
  // Menge + optionale Einheit vorne; Einheit nur als ganzes Wort
  w = w
    .replace(/^(?:\d*[½¼¾]|\d+(?:[.,/]\d+)?)\s*(?:x\s+)?(?:(?:g|gr|gramm|kg|kilo|ml|l|liter|stk|stück|dosen?|gläser|glas|packung(?:en)?|pck|bund|el|tl|becher|scheiben?|handvoll|päckchen|zehen?|tassen?|tüten?|beutel|kopf|köpfe)\.?(?=\s|$))?\s*/, '')
    .trim();
  for (let i = 0; i < 3; i++) w = w.replace(NUMBER_WORDS, '').trim();
  // „eine Dose Mais“, „Bund Petersilie“: die Einheit gehört nicht zur Zutat
  w = w.replace(UNIT_PREFIX, '').trim();
  // „Nudelreste“, „Brotreste“
  w = w.replace(/(?<=[a-zäöüß]{3})-?reste?$/, '');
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
    if (NOT_A[ingredient]?.test(n)) return false;
    return n.split(/[\s-]+/).some((w) =>
      variants(ALIAS[w] ?? w).some(
        (word) =>
          word === ingredient ||
          ((ingredient.length >= 4 || ingredient === 'öl') && word.length > ingredient.length && word.endsWith(ingredient)) ||
          (ingredient.length >= 4 && word === ingredient + 'n'),
      ),
    );
  });
}

export interface MatchOptions {
  cuisine: CuisineKey;
  maxMinutes: number; // 0 = egal
  /** Wie viele Personen mitessen */
  persons?: number;
  /** Grundausstattung, die immer da ist (z. B. Salz, Öl, Reis) */
  basics: string[];
  /** vorhandene Küchenhelfer; ohne Ofen fallen Ofengerichte weg */
  tools?: string[];
  limit?: number;
  /** Wunschgericht: sucht nach dem Namen, egal wie viel dafür fehlt */
  wish?: string;
  /** Reste (wie eingetragen), die bald weg müssen: Rezepte damit rücken nach vorn */
  soon?: string[];
  /** Namen aus dem Herz-Kochbuch */
  loved?: string[];
  disliked?: string[];
  /** Stunde 0–23: morgens rückt Frühstück nach vorn, abends nach hinten */
  hour?: number;
}

/**
 * Schritte mit Bedingungen: „{ei|Eier unterrühren.}“ steht nur da, wenn Eier im Körbchen sind,
 * „{!ei|…}“ nur, wenn keine da sind. So nennt ein Rezept nichts, was gar nicht da ist.
 */
export function fillSteps(steps: string[], has: (x: string) => boolean): string[] {
  return steps
    .map((st) => st.replace(/\{(!?)([^|{}]+)\|([^{}]*)\}/g, (_, not, what, text) => (has(what.trim()) !== !!not ? text : '')).replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean);
}

const WISH_STOP = new Set(['mit', 'und', 'aus', 'von', 'vom', 'ein', 'eine', 'einen', 'etwas', 'der', 'die', 'das', 'dem', 'den', 'auf', 'für', 'ohne', 'oder', 'bitte', 'gern', 'gerne', 'was', 'art']);

/** Wie gut ein Rezept zu einem Wunsch wie „Carbonara“ oder „Pasta“ passt: 2 = Name, 1 = Hauptzutat, 0 = gar nicht. */
function wishFit(r: LocalRecipe, wish: string): number {
  const words = wish.toLowerCase().split(/[^a-zäöüß]+/).filter((w) => w.length >= 3 && !WISH_STOP.has(w));
  if (!words.length) return 0;
  const name = r.name.toLowerCase();
  if (words.some((w) => name.includes(w) || (w.length >= 6 && name.includes(w.slice(0, -1))))) return 2;
  return words.some((w) => r.required.includes(normalize(w))) ? 1 : 0;
}

/**
 * Sucht passende Rezepte aus der eingebauten Sammlung. Höchstens eine Pflichtzutat darf fehlen.
 * Mit `wish` zählt nur der Name: dann darf beliebig viel fehlen, es steht ehrlich unter „fehlt“.
 */
export function matchLocal(pantry: string[], opts: MatchOptions): Suggestion[] {
  const strict = matchStrict(pantry, opts);
  // Passt kaum etwas in die Zeit, lieber ein etwas längeres Gericht zeigen, das die Reste wirklich verwertet
  const thin = !opts.wish?.trim() && !!opts.maxMinutes && pantry.length >= 2 && !strict.some((r) => !r.missing.length && r.used.length >= Math.min(2, pantry.length));
  if (!thin) return strict;
  const more = matchStrict(pantry, { ...opts, maxMinutes: opts.maxMinutes! + 15 }).filter((r) => r.timeMinutes > opts.maxMinutes! && r.used.length >= 2);
  return [...more.slice(0, 2), ...strict].slice(0, opts.limit ?? 6);
}

function matchStrict(pantry: string[], opts: MatchOptions): Suggestion[] {
  const wish = opts.wish?.trim() ?? '';
  const persons = opts.persons ?? 2;
  const inPantry = (x: string) => hasIngredient(pantry, x);
  const inBasics = (x: string) => hasIngredient(opts.basics, x);
  /** der Eintrag im Körbchen, der für eine Zutat steht */
  const entryFor = (x: string) => pantry.find((p) => hasIngredient([p], x));
  const soonSet = new Set((opts.soon ?? []).map(normalize));
  const lovedSet = new Set(opts.loved ?? []);
  const dislikedSet = new Set(opts.disliked ?? []);
  const meal = opts.hour == null ? null : opts.hour >= 5 && opts.hour < 11 ? 'morgen' : opts.hour >= 16 ? 'abend' : 'mittag';
  return DB.filter((r) => !dislikedSet.has(r.name))
    .filter((r) => !!wish || opts.cuisine === 'alle' || r.cuisine === opts.cuisine)
    .filter((r) => !!wish || !opts.maxMinutes || r.time <= opts.maxMinutes)
    .filter((r) => canBake(opts.tools) || !r.oven)
    .map((r) => {
      const group = r.anyOf ?? [];
      const all = [...new Set([...r.required, ...group, ...r.optional])];
      // jeder Rest zählt einmal, auch wenn er zu zwei Zutaten passt
      const usedEntries = [...new Set(all.map(entryFor).filter((e): e is string => !!e))];
      const groupHits = new Set(group.map(entryFor).filter(Boolean)).size;
      const groupOk = !group.length || groupHits >= (r.min ?? 1);
      const missing = r.required.filter((x) => !inPantry(x) && !inBasics(x));
      // Zutaten, die aus der Grundausstattung kommen
      const fromBasics = [
        ...all.filter((x) => !inPantry(x) && inBasics(x)).map(cap),
        ...r.basics.filter((b) => !inPantry(b.toLowerCase()) && inBasics(b.toLowerCase())),
      ];
      const missingBasics = r.basics.filter((b) => !inPantry(b.toLowerCase()) && !inBasics(b.toLowerCase()));
      const units = r.required.length + (group.length ? 1 : 0);
      const covered = r.required.length - missing.length + (group.length && groupOk ? 1 : 0);
      // Mengen: Reicht eine Hauptzutat kaum, rutscht das Rezept nach hinten;
      // ist von einer Hauptzutat reichlich da, rückt es nach vorn.
      let short: { entry: string; serves: number } | null = null;
      let plenty = 0;
      for (const x of r.required) {
        const entry = entryFor(x);
        if (!entry) continue;
        const serves = servesFor(x, splitAmount(entry));
        if (serves == null) continue;
        if (serves < persons * 0.75 && (!short || serves < short.serves)) short = { entry, serves };
        if (serves >= persons * 1.5) plenty++;
      }
      const amountScore = (short ? -0.6 * (1 - short.serves / persons) : 0) + plenty * 0.15;
      const fit = wish ? wishFit(r, wish) : 0;
      const soonHits = usedEntries.filter((e) => soonSet.has(normalize(e))).length;
      const kind = dishKind(r.name);
      const morning = kind === 'fruehstueck' || kind === 'pfannkuchen' || kind === 'omelett';
      const mealScore = meal === 'morgen' ? (morning ? 0.4 : 0) : meal === 'abend' && kind === 'fruehstueck' ? -0.4 : 0;
      const score = covered / units + usedEntries.length * 0.1 - missingBasics.length * 0.2 + amountScore + fit * 2 + soonHits * 0.6 + (lovedSet.has(r.name) ? 0.3 : 0) + mealScore;
      // in der Zutatenliste steht der Rest so, wie er eingetragen wurde („3 Eier“, „Cherrytomaten“)
      const usedText = usedEntries.map((e) => cap(splitAmount(e).n != null ? e.trim() : plainName(e.trim())));
      const needsOne = !groupOk && group.length ? [`${r.min && r.min > 1 ? 'mehr ' : ''}Gemüse`] : [];
      return { r, usedEntries, usedText, fromBasics, missing: [...missing, ...needsOne, ...missingBasics], score, short, fit, groupOk, soonHits };
    })
    .filter((x) =>
      wish
        ? x.fit > 0
        : // Mindestens eine Hauptzutat muss da sein und mindestens ein Rest muss verwendet werden
          x.groupOk &&
          x.missing.length <= 1 &&
          x.usedEntries.length > 0 &&
          (!x.r.required.length || x.r.required.some((q) => hasIngredient([...pantry, ...opts.basics], q))),
    )
    .sort((a, b) => b.score - a.score)
    // Wenn es genug gute Treffer gibt, keine schwachen zeigen, die nur einen Rest nutzen und trotzdem etwas brauchen
    .filter((x, _, all) => !!wish || all.filter((y) => !y.missing.length).length < 2 || !(x.missing.length && x.usedEntries.length <= 1))
    // beim Wunsch gehen Treffer im Namen vor; nur wenn es keine gibt, zählt die Hauptzutat
    .filter((x, _, all) => !wish || x.fit === 2 || !all.some((y) => y.fit === 2))
    .slice(0, opts.limit ?? (wish ? 3 : 6))
    .map(({ r, usedText, usedEntries, fromBasics, missing, short }) => ({
      name: r.name,
      cuisine: cuisineLabel(r.cuisine),
      timeMinutes: r.time,
      portions: opts.persons ? `für ${opts.persons} ${opts.persons === 1 ? 'Person' : 'Personen'}` : '1–2 Portionen',
      why: [
        !missing.length ? 'Alles Nötige ist da.' : missing.length === 1 ? `Fast alles da, nur ${cap(missing[0])} fehlt.` : `Dafür fehlt noch etwas: ${missing.map(cap).join(', ')}.`,
        short ? shortNote(short.entry, persons) : '',
        leftoverNote(pantry.filter((p) => !usedEntries.includes(p))),
      ].filter(Boolean).join(' '),
      used: usedText,
      missing: missing.map(cap),
      basics: fromBasics,
      steps: fillSteps(r.steps, (x) => (x === 'vortag' ? pantry.some((p) => /vortag|gekocht|reste?\b/i.test(p) && hasIngredient([p], 'reis')) : inPantry(x))),
      dish: dishKind(r.name),
      source: 'sammlung' as const,
    }));
}

/** Ehrlich sagen, welche Reste dieses Rezept nicht braucht. */
function leftoverNote(rest: string[]): string {
  const names = rest.map((x) => plainName(splitAmount(x).name) || x).slice(0, 3);
  if (!names.length) return '';
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
  return `${cap(list)} ${names.length === 1 ? 'wartet' : 'warten'} aufs nächste Mal.`;
}

const PERSON_WORD = ['', 'eine Person', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];

/** „2 Eier sind für vier etwas wenig, mit einer Beilage werdet ihr trotzdem satt.“ */
function shortNote(entry: string, persons: number): string {
  const n = splitAmount(entry).n ?? 1;
  const verb = n > 1 ? 'sind' : 'ist';
  return persons === 1
    ? `${cap(entry.trim())} ${verb} für dich allein etwas wenig, mit einer Beilage wirst du trotzdem satt.`
    : `${cap(entry.trim())} ${verb} für ${PERSON_WORD[persons] ?? persons} etwas wenig, mit einer Beilage werdet ihr trotzdem satt.`;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
