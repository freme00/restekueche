import { servesFor, splitAmount } from './amounts.ts';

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
  | 'pfannkuchen' | 'suppe' | 'curry' | 'fruehstueck' | 'fisch' | 'haehnchen' | 'wrap' | 'dip' | 'kartoffel' | 'pizza';
export const DISH_KINDS: DishKind[] = [
  'pfanne', 'nudeln', 'schale', 'topf', 'fladen', 'salat', 'brot', 'ofen',
  'pfannkuchen', 'suppe', 'curry', 'fruehstueck', 'fisch', 'haehnchen', 'wrap', 'dip', 'kartoffel', 'pizza',
];

// Verwandte Zeichnungen, falls zwei Rezepte dieselbe bekämen
const DISH_ALT: Partial<Record<DishKind, DishKind[]>> = {
  nudeln: ['schale', 'pfanne', 'topf', 'ofen'],
  pfanne: ['schale', 'topf', 'ofen', 'pfannkuchen'],
  schale: ['curry', 'topf', 'salat', 'pfanne'],
  topf: ['suppe', 'curry', 'schale', 'pfanne'],
  suppe: ['topf', 'schale', 'curry'],
  curry: ['schale', 'topf', 'suppe'],
  salat: ['schale', 'dip', 'wrap'],
  ofen: ['kartoffel', 'pizza', 'pfanne'],
  kartoffel: ['pfanne', 'ofen', 'schale'],
  brot: ['dip', 'fladen', 'wrap'],
  fladen: ['wrap', 'brot', 'pizza'],
  wrap: ['fladen', 'brot', 'salat'],
  haehnchen: ['pfanne', 'ofen', 'curry'],
  fisch: ['pfanne', 'ofen', 'schale'],
  fruehstueck: ['pfannkuchen', 'brot', 'schale'],
  pfannkuchen: ['fruehstueck', 'pfanne'],
  dip: ['brot', 'salat'],
  pizza: ['fladen', 'ofen'],
};

/** Sorgt dafür, dass im Ergebnis-Raster keine Zeichnung doppelt vorkommt. */
export function distinctDishes<T extends { dish: DishKind }>(list: T[]): T[] {
  const used = new Set<DishKind>();
  return list.map((r) => {
    let d = r.dish;
    if (used.has(d)) d = (DISH_ALT[d] ?? []).find((a) => !used.has(a)) ?? DISH_KINDS.find((a) => !used.has(a)) ?? d;
    used.add(d);
    return d === r.dish ? r : { ...r, dish: d };
  });
}

// Reihenfolge zählt: Das erste passende Wort gewinnt.
const DISH_WORDS: [DishKind, RegExp][] = [
  ['fruehstueck', /porridge|müsli|haferbrei|overnight|granola|joghurt-bowl|frühstück/],
  ['pfannkuchen', /pfannkuchen|pancake|crêpe|crepe|eierkuchen|kaiserschmarrn|waffel|plinse/],
  ['pizza', /pizza|flammkuchen|focaccia/],
  ['dip', /tzatziki|hummus|dip|aufstrich|guacamole|raita|baba/],
  ['fisch', /lachs|fisch|thunfisch|forelle|garnele|shrimp|kabeljau|sardine/],
  ['haehnchen', /hähnchen|huhn|hühnchen|chicken|pute|schnitzel|frikadelle|bulette|steak/],
  ['wrap', /wrap|burrito|dürüm|rolle|roll\b|frühlingsrolle/],
  ['salat', /salat|tabouleh|couscous/],
  ['nudeln', /nudel|pasta|spaghetti|penne|fusilli|ramen|udon|lasagne|gnocchi|makkaroni|spätzle|tagliatelle|linguine|bolognese/],
  ['curry', /curry|dal|korma|masala|tikka/],
  ['suppe', /suppe|brühe|minestrone|ramen-suppe|pho/],
  ['fladen', /quesadilla|tortilla|fladen|taco/],
  ['kartoffel', /kartoffel|rösti|pommes|bratkartoffel|stampf|püree|gnocchi/],
  ['brot', /brot|bruschetta|toast|sandwich|stulle|crostini/],
  ['ofen', /ofen|auflauf|gratin|überbacken|gebacken|blech|feta/],
  ['topf', /eintopf|chili|stew|gulasch|ragout|risotto|topf/],
  ['schale', /reis|bowl|schale|bibimbap|congee/],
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
  { name: 'Frittata mit Resten', cuisine: 'italienisch', time: 20, required: ['ei'], optional: ['zucchini', 'kartoffel', 'paprika', 'käse', 'feta', 'parmesan', 'zwiebel', 'spinat', 'schinken', 'tomate'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Gemüse klein schneiden und in einer Pfanne anbraten.', 'Eier mit Salz und Pfeffer verquirlen, gern mit etwas Käse oder Feta, falls da, und darübergießen.', 'Bei kleiner Hitze zugedeckt etwa 8 Minuten stocken lassen.'] },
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
  { name: 'Spaghetti al pomodoro', cuisine: 'italienisch', time: 20, required: ['nudeln', 'tomate'], optional: ['knoblauch', 'zwiebel', 'basilikum', 'parmesan', 'chili', 'oliven'], basics: ['Öl', 'Salz', 'Zucker'], steps: ['Nudeln in reichlich Salzwasser bissfest kochen.', 'Zwiebel oder Knoblauch fein hacken und in Öl glasig dünsten.', 'Tomaten dazugeben, mit einer Prise Zucker und Salz 10 Minuten sämig einkochen.', 'Nudeln mit einem Schluck Kochwasser in die Soße geben, schwenken und mit Käse oder Basilikum servieren.'] },
  { name: 'Schnelle Bolognese', cuisine: 'italienisch', time: 30, required: ['hackfleisch', 'nudeln'], optional: ['tomate', 'zwiebel', 'karotte', 'knoblauch', 'parmesan', 'paprika'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Nudeln kochen.', 'Hackfleisch in Öl krümelig braun anbraten, Zwiebel und klein gewürfelte Karotte dazu.', 'Tomaten oder etwas Wasser zugeben, salzen, pfeffern und 15 Minuten köcheln lassen.', 'Mit den Nudeln mischen und mit Käse servieren.'] },
  { name: 'Hack-Reis-Pfanne', cuisine: 'orientalisch', time: 25, required: ['hackfleisch', 'reis'], optional: ['zwiebel', 'paprika', 'tomate', 'joghurt', 'petersilie', 'kreuzkümmel'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Reis kochen oder Reis vom Vortag bereitlegen.', 'Hack mit Zwiebel und Paprika kräftig anbraten, mit Kreuzkümmel, Salz und Pfeffer würzen.', 'Reis unterheben und kurz mitbraten.', 'Mit einem Klecks Joghurt servieren.'] },
  { name: 'Bunte Reste-Reispfanne', cuisine: 'asiatisch', time: 15, required: ['reis'], optional: ['karotte', 'paprika', 'erbsen', 'mais', 'zwiebel', 'frühlingszwiebel', 'brokkoli', 'hähnchen', 'ei', 'sojasauce', 'tofu'], basics: ['Öl', 'Salz'], steps: ['Alles Gemüse klein würfeln.', 'In einer großen Pfanne in Öl scharf anbraten, Fleisch oder Tofu zuerst.', 'Reis dazugeben und 3–4 Minuten mitbraten, bis er leicht knusprig wird.', 'Mit Sojasauce oder Salz abschmecken.'] },
  { name: 'Hähnchen-Gemüse-Pfanne', cuisine: 'asiatisch', time: 20, required: ['hähnchen'], optional: ['brokkoli', 'paprika', 'karotte', 'zucchini', 'zwiebel', 'ingwer', 'knoblauch', 'sojasauce', 'reis', 'nudeln'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Hähnchen in Streifen schneiden, salzen und in Öl goldbraun braten. Herausnehmen.', 'Gemüse in mundgerechte Stücke schneiden und in derselben Pfanne bissfest braten.', 'Hähnchen zurück in die Pfanne geben, mit Ingwer, Knoblauch und Sojasauce würzen.', 'Mit Reis oder Nudeln servieren, falls da.'] },
  { name: 'Knusper-Tofu mit Gemüse', cuisine: 'asiatisch', time: 20, required: ['tofu'], optional: ['pak choi', 'brokkoli', 'paprika', 'sojasauce', 'ingwer', 'knoblauch', 'reis', 'sesam'], basics: ['Öl', 'Mehl', 'Salz'], steps: ['Tofu trocken tupfen, würfeln und in etwas Mehl wenden.', 'In Öl rundum knusprig braten. Herausnehmen.', 'Gemüse kurz scharf anbraten, Ingwer und Knoblauch dazu.', 'Tofu wieder dazugeben, mit Sojasauce ablöschen und mit Reis servieren.'] },
  { name: 'Tzatziki mit Brot', cuisine: 'mediterran', time: 10, required: ['joghurt', 'gurke'], optional: ['knoblauch', 'brot', 'dill', 'minze', 'zitrone', 'oliven', 'tomate'], basics: ['Öl', 'Salz'], steps: ['Gurke grob reiben, salzen und gut ausdrücken.', 'Mit Joghurt, fein gehacktem Knoblauch und einem Schuss Öl verrühren.', 'Mit Salz, Zitrone und Kräutern abschmecken.', 'Mit geröstetem Brot, Oliven und Tomaten servieren.'] },
  { name: 'Käse-Schinken-Toast', cuisine: 'deutsch', time: 10, required: ['brot', 'käse'], optional: ['schinken', 'tomate', 'gurke', 'ei', 'senf'], basics: ['Pfeffer'], steps: ['Brot mit Schinken und Tomatenscheiben belegen.', 'Großzügig Käse darüber geben.', 'In der Pfanne mit Deckel oder im Ofen bei 200 °C überbacken, bis der Käse schmilzt.', 'Mit Pfeffer bestreuen und warm essen.'] },
  { name: 'Gemüsesuppe aus Resten', cuisine: 'deutsch', time: 30, required: ['karotte'], optional: ['kartoffel', 'zwiebel', 'lauch', 'sellerie', 'zucchini', 'erbsen', 'nudeln', 'würstchen'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Zwiebel und Gemüse klein würfeln.', 'In einem Topf in Öl kurz anschwitzen.', 'Mit Wasser oder Brühe bedecken, salzen und etwa 20 Minuten weich köcheln.', 'Nach Lust ein paar Nudeln oder Würstchen mitziehen lassen und abschmecken.'] },
  { name: 'Cremige Kürbissuppe', cuisine: 'deutsch', time: 30, required: ['kürbis'], optional: ['zwiebel', 'karotte', 'kartoffel', 'ingwer', 'kokosmilch', 'sahne', 'curry'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Kürbis, Zwiebel und Karotte würfeln.', 'In Öl anschwitzen, nach Lust Ingwer und Curry dazu.', 'Mit Wasser bedecken und 20 Minuten weich kochen.', 'Fein pürieren, mit Kokosmilch oder Sahne verfeinern und abschmecken.'] },
  { name: 'Süße Pfannkuchen', cuisine: 'deutsch', time: 20, required: ['ei', 'milch'], optional: ['apfel', 'banane', 'zimt', 'marmelade', 'beeren'], basics: ['Mehl', 'Zucker', 'Öl'], steps: ['Mehl, Milch, Eier und einen Löffel Zucker glatt rühren, kurz quellen lassen.', 'Wenig Öl in der Pfanne erhitzen und den Teig dünn ausbacken.', 'Apfel- oder Bananenscheiben direkt mit einbacken, falls da.', 'Mit Zimtzucker oder Marmelade servieren.'] },
  { name: 'Apfel-Porridge', cuisine: 'deutsch', time: 10, required: ['haferflocken'], optional: ['apfel', 'banane', 'milch', 'zimt', 'nüsse', 'beeren', 'joghurt'], basics: ['Zucker', 'Salz'], steps: ['Haferflocken mit der doppelten Menge Milch oder Wasser und einer Prise Salz aufkochen.', 'Unter Rühren 3–4 Minuten cremig köcheln.', 'Apfel reiben und unterrühren, mit Zimt und etwas Zucker abschmecken.', 'Mit Nüssen oder Beeren toppen.'] },
  { name: 'Zitronen-Lachs mit Gemüse', cuisine: 'mediterran', time: 20, required: ['lachs'], optional: ['zitrone', 'kartoffel', 'zucchini', 'brokkoli', 'spinat', 'dill', 'reis'], basics: ['Öl', 'Salz', 'Pfeffer'], steps: ['Lachs salzen und pfeffern.', 'Gemüse in Öl bissfest braten.', 'Lachs auf der Hautseite 4 Minuten braten, wenden und 2 Minuten fertig garen.', 'Mit Zitrone beträufeln und mit dem Gemüse servieren.'] },
  { name: 'Kokos-Curry mit Gemüse', cuisine: 'indisch', time: 25, required: ['kokosmilch'], optional: ['kichererbsen', 'spinat', 'karotte', 'paprika', 'zwiebel', 'tomate', 'süßkartoffel', 'curry', 'reis', 'tofu'], basics: ['Öl', 'Salz'], steps: ['Zwiebel und Gemüse würfeln und in Öl anbraten.', 'Curry kurz mitrösten.', 'Mit Kokosmilch ablöschen und 15 Minuten köcheln, bis alles weich ist.', 'Salzen und mit Reis servieren.'] },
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
  hühnchen: 'hähnchen', frühlingszwiebeln: 'frühlingszwiebel', hack: 'hackfleisch', rinderhack: 'hackfleisch', gehacktes: 'hackfleisch', hackfleisch: 'hackfleisch', äpfel: 'apfel', bananen: 'banane', joghurt: 'joghurt', naturjoghurt: 'joghurt', joghurts: 'joghurt', haferflocke: 'haferflocken', lachsfilet: 'lachs', räucherlachs: 'lachs', hokkaido: 'kürbis', butternut: 'kürbis', karotte: 'karotte',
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
    .replace(/^(?:\d*[½¼¾]|\d+(?:[.,/]\d+)?)\s*(?:x\s+)?(?:(?:g|gr|kg|ml|l|liter|stk|stück|dosen?|gläser|glas|packung(?:en)?|pck|bund|el|tl|becher|scheiben?|handvoll|päckchen)\.?(?=\s|$))?\s*/, '')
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
  /** vorhandene Küchenhelfer; ohne Ofen fallen Ofengerichte weg */
  tools?: string[];
  limit?: number;
}

/** Sucht passende Rezepte aus der eingebauten Sammlung. Höchstens eine Pflichtzutat darf fehlen. */
export function matchLocal(pantry: string[], opts: MatchOptions): Suggestion[] {
  return DB.filter((r) => opts.cuisine === 'alle' || r.cuisine === opts.cuisine)
    .filter((r) => !opts.maxMinutes || r.time <= opts.maxMinutes)
    .filter((r) => canBake(opts.tools) || !['ofen', 'pizza'].includes(dishKind(r.name)))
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
      // Mengen: Reicht eine Hauptzutat kaum, rutscht das Rezept nach hinten;
      // ist von einer Hauptzutat reichlich da, rückt es nach vorn.
      const persons = opts.persons ?? 2;
      let short: { entry: string; serves: number } | null = null;
      let plenty = 0;
      for (const x of r.required) {
        const entry = pantry.find((p) => hasIngredient([p], x));
        if (!entry) continue;
        const serves = servesFor(x, splitAmount(entry));
        if (serves == null) continue;
        if (serves < persons * 0.75 && (!short || serves < short.serves)) short = { entry, serves };
        if (serves >= persons * 1.5) plenty++;
      }
      const amountScore = (short ? -0.6 * (1 - short.serves / persons) : 0) + plenty * 0.15;
      const score = covered / r.required.length + used.length * 0.1 - missingBasics.length * 0.2 + amountScore;
      // in der Zutatenliste die eingetragene Menge zeigen („3 Eier“ statt „Ei“)
      const usedText = used.map((x) => {
        const entry = pantry.find((p) => hasIngredient([p], x));
        return entry && splitAmount(entry).n != null ? cap(entry) : cap(x);
      });
      return { r, used, usedText, fromBasics, missing: [...missing, ...missingBasics], score, short, persons };
    })
    // Mindestens eine Pflichtzutat muss da sein und mindestens ein Rest muss verwendet werden
    .filter((x) => x.missing.length <= 1 && x.used.length > 0 && x.r.required.some((q) => hasIngredient([...pantry, ...opts.basics], q)))
    .sort((a, b) => b.score - a.score)
    // Wenn es genug gute Treffer gibt, keine schwachen zeigen, die nur einen Rest nutzen und trotzdem etwas brauchen
    .filter((x, _, all) => all.filter((y) => !y.missing.length).length < 2 || !(x.missing.length && x.used.length <= 1))
    .slice(0, opts.limit ?? 6)
    .map(({ r, usedText, fromBasics, missing, short, persons }) => ({
      name: r.name,
      cuisine: cuisineLabel(r.cuisine),
      timeMinutes: r.time,
      portions: opts.persons ? `für ${opts.persons} ${opts.persons === 1 ? 'Person' : 'Personen'}` : '1–2 Portionen',
      why: [
        missing.length ? `Fast alles da, nur ${cap(missing[0])} fehlt.` : 'Alles Nötige ist da.',
        short ? `${cap(short.entry)} ${persons === 1 ? 'ist allein etwas wenig' : `ist für ${PERSON_WORD[persons] ?? persons} etwas wenig`}, mit einer Beilage wird es trotzdem satt.` : '',
      ].filter(Boolean).join(' '),
      used: usedText,
      missing: missing.map(cap),
      basics: fromBasics,
      steps: r.steps,
      dish: dishKind(r.name),
      source: 'sammlung' as const,
    }));
}

const PERSON_WORD = ['', 'eine Person', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'];

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
