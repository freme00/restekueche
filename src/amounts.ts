// Mengenangaben für die Reste: „200 g Feta“, „3 Eier“, „½ Zucchini“.
// Im Körbchen bleibt jeder Rest ein einfacher Text, damit alte Speicherstände
// und die Rezeptsuche unverändert funktionieren. Diese Datei zerlegt den Text
// in Zahl, Einheit und Zutat und setzt ihn wieder zusammen.

export interface Amount {
  /** null = keine Menge angegeben */
  n: number | null;
  unit: string;
  name: string;
}

/** Einheiten zum Antippen. „Stück“ wird im Text weggelassen („3 Eier“). */
export const UNITS = ['Stück', 'g', 'ml', 'Dose', 'Packung', 'Bund', 'Scheiben', 'Handvoll'] as const;

const UNIT_RE: [RegExp, string, number][] = [
  [/^(?:kg|kilo)$/, 'g', 1000],
  [/^(?:g|gr|gramm)$/, 'g', 1],
  [/^(?:l|liter)$/, 'ml', 1000],
  [/^ml$/, 'ml', 1],
  [/^(?:stück|stk)$/, 'Stück', 1],
  [/^dosen?$/, 'Dose', 1],
  [/^(?:packung(?:en)?|pck|päckchen)$/, 'Packung', 1],
  [/^bund$/, 'Bund', 1],
  [/^scheiben?$/, 'Scheiben', 1],
  [/^handvoll$/, 'Handvoll', 1],
  [/^(?:glas|gläser)$/, 'Glas', 1],
  [/^becher$/, 'Becher', 1],
  [/^zehen?$/, 'Zehe', 1],
  [/^tassen?$/, 'Tasse', 1],
  [/^(?:tüten?|beutel)$/, 'Packung', 1],
  [/^(?:kopf|köpfe)$/, 'Stück', 1],
  [/^el$/, 'EL', 1],
  [/^tl$/, 'TL', 1],
];

const WORD_NUM: Record<string, number> = {
  ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, zwölf: 12,
  halb: 0.5, halbe: 0.5, halber: 0.5, halbes: 0.5, anderthalb: 1.5, eineinhalb: 1.5,
};

const FRAC: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };

function parseNumber(s: string): number | null {
  const m = s.match(/^(\d*)([½¼¾])$/);
  if (m) return (m[1] ? Number(m[1]) : 0) + FRAC[m[2]];
  if (/^\d+\/\d+$/.test(s)) {
    const [a, b] = s.split('/').map(Number);
    return b ? a / b : null;
  }
  const v = Number(s.replace(',', '.'));
  return Number.isFinite(v) && v > 0 ? v : null;
}

const NUM = String.raw`\d+(?:[.,]\d+)?`;
const UNIT_WORDS = 'kg|kilo|g|gr|gramm|l|liter|ml|stück|stk|dosen?|packung(?:en)?|pck|päckchen|bund|scheiben?|handvoll|glas|gläser|becher|el|tl|zehen?|tassen?|tüten?|beutel';
const TRAILING = new RegExp(String.raw`^(\D.*?)\s*[,(:]?\s*(${NUM})\s*(${UNIT_WORDS})?\.?\s*\)?$`, 'i');

/**
 * Bringt Eingaben in die übliche Form „Menge Einheit Zutat“:
 * „Eier (3)“ → „3 Eier“, „Feta 200g“ → „200 g Feta“, „ca. 200 g Reis“ → „200 g Reis“,
 * „2-3 Karotten“ → „3 Karotten“, „3x Eier“ → „3 Eier“.
 */
export function tidyEntry(item: string): string {
  let t = item.trim().replace(/\s+/g, ' ');
  t = t.replace(/^(?:ca\.?|circa|etwa|ungefähr|rund)\s+(?=\d|[½¼¾])/i, '');
  t = t.replace(new RegExp(String.raw`^${NUM}\s*(?:-|–|bis)\s*(${NUM})(?=\s|[a-zA-Z])`), '$1');
  t = t.replace(/^(\d+)\s*x\s+/i, '$1 ');
  const m = t.match(TRAILING);
  if (m) t = `${m[2]}${m[3] ? ' ' + m[3] : ''} ${m[1].replace(/[,(:]$/, '').trim()}`;
  return t;
}

/** Ungefähre Angaben ohne Zahl: „ein paar Tomaten“, „Rest Feta“, „etwas Sahne“. */
const VAGUE = /^(?:ein paar|paar|einige|etwas|ein bisschen|bisschen|ein wenig|wenig|viel|ein rest|reste?)\s+/i;

/** Zutat ohne ungefähre Vorsilbe, sobald eine echte Menge dazukommt: „ein paar Tomaten“ → „Tomaten“. */
export function plainName(name: string): string {
  return name.replace(VAGUE, '').trim() || name;
}

/** „200g Feta“ → { n: 200, unit: 'g', name: 'Feta' }; „Feta“ → { n: null, … } */
export function splitAmount(item: string): Amount {
  const t = tidyEntry(item);
  if (VAGUE.test(t)) return { n: null, unit: '', name: t };
  // Zahl (auch „1½“, „0,5“, „1/2“), direkt gefolgt von Einheit oder Leerzeichen
  let m = t.match(/^(\d*[½¼¾]|\d+(?:[.,]\d+)?|\d+\/\d+)\s*([a-zA-ZäöüÄÖÜß]+\.?)?\s+(.+)$/);
  let n: number | null = null;
  let unitWord = '';
  let rest = t;
  if (m) {
    n = parseNumber(m[1]);
    unitWord = (m[2] ?? '').replace(/\.$/, '');
    rest = m[3];
  } else if ((m = t.match(/^(\d+(?:[.,]\d+)?)\s*([a-zA-Z]+)\s+(.+)$/))) {
    n = parseNumber(m[1]);
    unitWord = m[2];
    rest = m[3];
  } else {
    const half = t.match(/^(?:eine?[nr]?\s+)(halbe[rsn]?)\s+(.+)$/i);
    const w = half ? [t, half[1], half[2]] : t.match(/^(\S+)\s+(.+)$/);
    const v = w ? WORD_NUM[w[1].toLowerCase()] : undefined;
    // „Dose Mais“, „Bund Petersilie“: eine Einheit ohne Zahl meint eine davon
    if (w && v == null && /^(?:dose|packung|bund|scheibe|handvoll|glas|becher|zehe|tasse|tüte|beutel)$/i.test(w[1])) {
      n = 1;
      unitWord = w[1];
      rest = w[2];
    } else if (w && v != null) {
      n = v;
      rest = w[2];
      // „eine Dose Mais“
      const u = rest.match(/^(\S+)\s+(.+)$/);
      if (u && UNIT_RE.some(([re]) => re.test(u[1].toLowerCase()))) {
        unitWord = u[1];
        rest = u[2];
      }
    }
  }
  if (n == null) return { n: null, unit: '', name: t };
  if (unitWord) {
    const hit = UNIT_RE.find(([re]) => re.test(unitWord.toLowerCase()));
    if (hit) return { n: round(n * hit[2]), unit: hit[1], name: rest };
    // unbekanntes Wort gehört zur Zutat („2 große Zwiebeln“)
    return { n, unit: 'Stück', name: `${unitWord} ${rest}` };
  }
  // „200 Feta“ meint Gramm, „3 Eier“ Stück
  const guess = guessUnit(rest);
  return { n, unit: n >= 20 && (guess === 'g' || guess === 'ml') ? guess : 'Stück', name: rest };
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}

/** Zahl hübsch: 0.5 → „½“, 1.5 → „1½“, 2 → „2“ */
export function formatNumber(n: number): string {
  const whole = Math.floor(n);
  const frac = round(n - whole);
  const f = frac === 0.5 ? '½' : frac === 0.25 ? '¼' : frac === 0.75 ? '¾' : '';
  if (f) return (whole || '') + f;
  return String(round(n)).replace('.', ',');
}

/** Was im Pillchen am Kärtchen steht, z. B. „200 g“, „3 Stück“, „1 Dose“ */
export function amountLabel(a: Pick<Amount, 'n' | 'unit'>): string {
  if (a.n == null) return '';
  const num = formatNumber(a.n);
  if (a.unit === 'g' && a.n >= 1000) return `${formatNumber(a.n / 1000)} kg`;
  if (a.unit === 'ml' && a.n >= 1000) return `${formatNumber(a.n / 1000)} l`;
  return `${num} ${unitWord(a.unit, a.n)}`;
}

function unitWord(unit: string, n: number): string {
  const many = n > 1;
  if (unit === 'Dose') return many ? 'Dosen' : 'Dose';
  if (unit === 'Packung') return many ? 'Packungen' : 'Packung';
  if (unit === 'Scheiben') return n === 1 ? 'Scheibe' : 'Scheiben';
  if (unit === 'Glas') return many ? 'Gläser' : 'Glas';
  if (unit === 'Zehe') return many ? 'Zehen' : 'Zehe';
  if (unit === 'Tasse') return many ? 'Tassen' : 'Tasse';
  return unit;
}

/** Setzt den Text fürs Körbchen zusammen: „3 Eier“, „200 g Feta“, „1 Dose Kichererbsen“ */
export function joinAmount(a: Amount): string {
  if (a.n == null) return a.name;
  // Ziffern statt ½ im Text, damit ihn auch ältere Programmteile lesen können
  const num = String(round(a.n)).replace('.', ',');
  if (a.unit === 'Stück') return `${num} ${a.name}`;
  return `${num} ${unitWord(a.unit, a.n)} ${a.name}`;
}

// Was man von einer Zutat üblicherweise zählt, wiegt oder abmisst.
const UNIT_GUESS: [RegExp, string][] = [
  // zuerst, was sonst an einem Teilwort hängen bliebe („Olivenöl“, „Kräuterbutter“, „Paprikapulver“)
  [/öl$|essig|sauce|soße|sosse/, 'ml'],
  [/pulver|flocken|mus$|gewürz|butter|käse|quark|schmand|trauben|grüne bohnen|kaffeebohnen/, 'g'],
  [/maiskolben|brötchen|semmel/, 'Stück'],
  [/kichererbse|bohne|mais|thunfisch|dosentomate|tomatenmark|passata|kokosmilch/, 'Dose'],
  [/milch|sahne|brühe|saft|(?:^|\s|rot|weiß)wein/, 'ml'],
  [/petersilie|schnittlauch|dill|koriander|basilikum|minze|frühlingszwiebel|radieschen/, 'Bund'],
  [/brot|toast|schinken|salami/, 'Scheiben'],
  [/spinat|rucola|salat|nüsse|beeren|kräuter|oliven/, 'Handvoll'],
  [/^(?:ei|eier)$|tomate|zwiebel|paprika|zucchini|karotte|möhre|kartoffel|apfel|äpfel|banane|zitrone|limette|gurke|aubergine|avocado|tortilla|wrap|knoblauch|lauch|brokkoli|blumenkohl|kürbis|süßkartoffel|würstchen|birne|pfirsich|mango|chili|ingwer/, 'Stück'],
];

export function guessUnit(name: string): string {
  const n = name.toLowerCase();
  return UNIT_GUESS.find(([re]) => re.test(n))?.[1] ?? 'g';
}

// Schritte für − und +; dazwischen springt der Wert auf die nächste Stufe.
const LADDER: Record<string, number[]> = {
  g: [25, 50, 75, 100, 125, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000, 3000],
  ml: [50, 100, 150, 200, 250, 300, 400, 500, 750, 1000, 1500, 2000],
  Stück: [0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20],
  Scheiben: [1, 2, 3, 4, 5, 6, 8, 10, 12],
};
const DEFAULT_LADDER = [0.5, 1, 2, 3, 4, 5, 6, 8, 10];

const START: Record<string, number> = { g: 200, ml: 200, Stück: 2, Scheiben: 2 };

export function startValue(unit: string): number {
  return START[unit] ?? 1;
}

/** Eine Stufe größer (dir = 1) oder kleiner (dir = -1). Unter der kleinsten Stufe bleibt es dort. */
export function stepAmount(n: number | null, unit: string, dir: 1 | -1): number {
  const ladder = LADDER[unit] ?? DEFAULT_LADDER;
  if (n == null) return startValue(unit);
  if (dir > 0) return ladder.find((x) => x > n + 1e-9) ?? n + ladder[ladder.length - 1] - ladder[ladder.length - 2];
  const lower = [...ladder].reverse().find((x) => x < n - 1e-9);
  return lower ?? ladder[0];
}

/** Beim Wechsel der Einheit eine sinnvolle Zahl: bei g/ml ein runder Startwert, sonst die Zahl behalten. */
export function convertAmount(n: number | null, from: string, to: string): number {
  if (n == null || from === to) return n ?? startValue(to);
  if (to === 'g' || to === 'ml' || from === 'g' || from === 'ml') return startValue(to);
  return n;
}

// Ungefähr, wie viel eine Person von einer Hauptzutat braucht.
// Nur für die eingebaute Rezeptsammlung; die KI liest die Mengen selbst.
const PER_PERSON: Record<string, Partial<Record<string, number>>> = {
  ei: { Stück: 1 },
  reis: { g: 75, Packung: 0.5 },
  nudeln: { g: 110, Packung: 0.2 },
  kartoffel: { g: 250, Stück: 2.5 },
  hackfleisch: { g: 125, Packung: 0.3 },
  hähnchen: { g: 150, Stück: 1 },
  lachs: { g: 125, Stück: 1 },
  tofu: { g: 100, Packung: 0.5 },
  linsen: { g: 70 },
  couscous: { g: 70 },
  haferflocken: { g: 50 },
  käse: { g: 50, Scheiben: 2 },
  feta: { g: 75, Packung: 0.4 },
  milch: { ml: 150 },
  tortilla: { Stück: 2 },
  brot: { Scheiben: 2, g: 100 },
  kokosmilch: { Dose: 0.5, ml: 200 },
  bohnen: { Dose: 0.5, g: 120 },
  kichererbsen: { Dose: 0.5, g: 120 },
  tomate: { Stück: 2, Dose: 0.5, g: 200 },
  kürbis: { g: 300, Stück: 0.25 },
  karotte: { Stück: 2, g: 150 },
  joghurt: { g: 100, Becher: 0.5 },
};

/** Für wie viele Personen eine Menge ungefähr reicht; null = unbekannt. */
export function servesFor(key: string, a: Pick<Amount, 'n' | 'unit'>): number | null {
  if (a.n == null) return null;
  const per = PER_PERSON[key]?.[a.unit];
  return per ? a.n / per : null;
}
