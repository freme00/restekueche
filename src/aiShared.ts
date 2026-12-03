import { type CuisineKey, cuisineLabel, dishKind, DISH_KINDS, normalize, type Suggestion } from './recipes.ts';

// Gemeinsamer Teil der KI-Anfrage für App (src/claude.ts) und Web-Artefakt (src/claude.web.ts):
// Schema, Anweisungen, Anfragetext und das Aufräumen der Antwort.

export const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['recipes'],
  properties: {
    recipes: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'cuisine', 'timeMinutes', 'portions', 'why', 'used', 'missing', 'basics', 'steps', 'dish'],
        properties: {
          name: { type: 'string' },
          cuisine: { type: 'string' },
          timeMinutes: { type: 'integer' },
          portions: { type: 'string' },
          why: { type: 'string' },
          used: { type: 'array', items: { type: 'string' } },
          missing: { type: 'array', items: { type: 'string' } },
          basics: { type: 'array', items: { type: 'string' } },
          steps: { type: 'array', items: { type: 'string' } },
          dish: { type: 'string', enum: DISH_KINDS },
        },
      },
    },
  },
};

export const SYSTEM = `Du bist eine herzliche, kreative Köchin für Resteküche. Die Nutzerin hat nur noch wenige, oft kleine Mengen an Vorräten.
Schlage realistische, alltagstaugliche Gerichte vor, die fast nur mit dem Vorhandenen auskommen.
Regeln:
- Die Hauptzutaten kommen aus den Vorräten. Erfinde keine weiteren Hauptzutaten; ergänze insbesondere kein Fleisch und keinen Fisch, die nicht in den Vorräten stehen.
- Plane für die angegebene Personenzahl und nimm die Mengen ernst. Steht vor einem Vorrat eine Menge (z. B. "200 g Feta", "3 Eier", "1 Dose Kichererbsen"), richte das Rezept danach: Wovon viel da ist, das wird die Hauptsache; wovon wenig da ist, das wird Beilage oder Würze. Verplane nie mehr, als da ist. Reicht es nicht, mach das Gericht mit Zutaten aus der Grundausstattung sättigender und sag das ehrlich in "why". Vorräte ohne Mengenangabe sind eher kleine Reste. "portions" nennt die Personenzahl, z. B. "für 2 Personen".
- In "used" steht bei jedem Vorrat die Menge, die das Rezept davon braucht, z. B. "150 g Feta" oder "2 Eier". In den Schritten stehen dieselben Mengen.
- Höchstens 2 fehlende Zutaten, und nur solche, die man leicht weglassen oder ersetzen kann (Kräuter, Gewürze, Beilagen). Nenne in "missing" keine Zutat, die schon in "used" steht. Jede Zutat nur einmal.
- "used" nennt die Vorräte der Nutzerin, die das Rezept verwendet (mit Menge). "basics" nennt nur Zutaten aus der Grundausstattung.
- "timeMinutes" ist die Gesamtzeit inklusive Schnippeln und darf das Zeitlimit nicht überschreiten.
- 4 bis 6 Schritte auf Deutsch im klassischen Kochbuch-Stil im Infinitiv, klar und warm, z. B. "Zwiebel fein würfeln und in 1 EL Öl glasig dünsten." Nenne in den Schritten ungefähre Mengen, Hitze und Garzeiten. Garzeiten immer in Minuten (z. B. "20 Minuten"), pro Schritt möglichst nur eine. Schreibe die Schritte ohne Nummer davor.
- Koche sicher: Geflügel und Hackfleisch immer ganz durchgaren, Reis vom Vortag gründlich erhitzen. Bohnen und Kichererbsen gelten als gegart aus Dose oder Glas; steht "getrocknet" dabei, plane Einweichen und langes Kochen ein oder lass sie weg.
- "why" ist ein kurzer, konkreter Satz wie in einem guten Kochbuch: warum das Gericht genau zu diesen Resten passt (z. B. "Der Feta wird in der Pfanne cremig und macht die halbe Zucchini zur Hauptsache."). Keine Ausrufezeichen, keine Floskeln wie lecker oder wunderbar.
- Passt zur gewünschten Küchenrichtung nichts Sinnvolles, halte dich lieber an die Reste und nenne trotzdem die Küche, die es geworden ist.
- Lieber weniger, aber gute Vorschläge (2 bis 4).
- "dish" wählt die passendste Zeichnung: pfanne (Pfannengericht, Eier), nudeln, schale (Reis, Bowl), topf (Eintopf, Chili, Risotto), suppe, curry (Curry, Dal), fladen (Quesadilla, Tortilla, Taco), wrap, pfannkuchen (auch süß), salat, brot (Brot, Toast), pizza (auch Flammkuchen), ofen (Auflauf), fisch, haehnchen (Geflügel und Fleisch), kartoffel, dip (Dips, Aufstriche), fruehstueck (Porridge, Müsli).`;

export interface AiRequest {
  apiKey: string;
  pantry: string[];
  cuisine: CuisineKey;
  maxMinutes: number;
  persons: number;
  /** Grundausstattung, die immer da ist */
  basics: string[];
  /** vorhandene Küchenhelfer (optional) */
  tools?: string[];
  /** konkreter Rezeptwunsch, z. B. „Carbonara“ (optional) */
  wish?: string;
  /** Gerichte, die gerade schon vorgeschlagen wurden („Andere Ideen“) */
  avoid?: string[];
}

export class AiError extends Error {
  readonly kind: 'auth' | 'rate' | 'network' | 'refusal' | 'other';
  constructor(message: string, kind: 'auth' | 'rate' | 'network' | 'refusal' | 'other') {
    super(message);
    this.kind = kind;
  }
}

/** Der Text der Anfrage: Vorräte, Grundausstattung, Küchenhelfer, Wünsche. */
export function buildUserText(req: AiRequest): string {
  return [
    `Meine Vorräte: ${req.pantry.join('; ')}.`,
    req.basics.length ? `Grundausstattung (immer da): ${req.basics.join(', ')}, Wasser.` : 'Es gibt keine weiteren Grundzutaten außer Wasser.',
    req.tools?.length
      ? `Meine Küchenhelfer: ${req.tools.join(', ')} (Messer, Brett, Schüsseln und Löffel sind immer da). Schlage nur Gerichte vor, die man damit zubereiten kann, und nenne in den Schritten nur diese Geräte.`
      : req.tools
        ? 'Ich habe gerade weder Herd noch Ofen, nur Messer, Brett, Schüsseln und Löffel. Schlage nur kalte Küche vor.'
        : '',
    `Küchenrichtung: ${req.cuisine === 'alle' ? 'beliebig' : cuisineLabel(req.cuisine)}.`,
    `Es essen ${req.persons} ${req.persons === 1 ? 'Person' : 'Personen'} mit.`,
    req.maxMinutes ? `Zeitlimit: höchstens ${req.maxMinutes} Minuten insgesamt, inklusive Vorbereitung.` : '',
    req.wish
      ? `Ich habe Lust auf ein ganz bestimmtes Gericht: „${req.wish}“. Für diesen Wunsch gelten abweichend von den Regeln oben: Schlage 1 bis 3 Varianten genau dieses Gerichts vor, so gut es geht mit meinen Resten. Es dürfen bis zu 5 Zutaten fehlen, auch eine Hauptzutat; nenne sie ehrlich in "missing". Gibt es so ein Gericht nicht, nimm das ähnlichste und sag es in "why".`
      : 'Schlage 2 bis 4 Gerichte vor.',
    req.avoid?.length ? `Diese Gerichte hatte ich gerade schon, schlage andere vor: ${req.avoid.slice(0, 12).join('; ')}.` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

const text = (x: unknown): string =>
  typeof x === 'string' ? x.trim() : typeof x === 'number' ? String(x) : x && typeof x === 'object' && typeof (x as any).name === 'string' ? String((x as any).name).trim() : '';

/** Liste von Zutaten: nur Text, nichts Leeres, jede Zutat einmal, ohne das, was in `not` schon steht. */
function items(raw: unknown, not: string[] = []): string[] {
  const seen = new Set(not.map(normalize));
  const out: string[] = [];
  for (const x of Array.isArray(raw) ? raw : []) {
    const t = text(x);
    const key = normalize(t) || t.toLowerCase();
    if (!t || seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}

/**
 * Macht aus der rohen Antwort saubere Vorschläge. Die KI hält sich meist an die Regeln; was sie
 * doch einmal verfehlt (leere Schritte, doppelte Zutaten, 0 Minuten, zu viele Rezepte), wird hier geglättet.
 */
export function toSuggestions(raw: unknown, req: Pick<AiRequest, 'maxMinutes' | 'wish'>): Suggestion[] {
  const list = raw && typeof raw === 'object' && Array.isArray((raw as any).recipes) ? ((raw as any).recipes as any[]) : null;
  if (!list) throw new Error('shape');
  const out: Suggestion[] = [];
  for (const r of list) {
    if (!r || typeof r !== 'object') continue;
    const name = text(r.name);
    const steps = (Array.isArray(r.steps) ? r.steps : [])
      .map((s: unknown) => text(s).replace(/^(?:schritt\s*)?\d{1,2}[.):]\s+/i, ''))
      .filter(Boolean);
    if (!name || !steps.length) continue;
    const t = Math.round(Number(r.timeMinutes));
    const used = items(r.used);
    const missing = items(r.missing, used);
    out.push({
      name,
      cuisine: text(r.cuisine),
      timeMinutes: Number.isFinite(t) && t >= 1 ? Math.min(t, 600) : req.maxMinutes || 30,
      portions: text(r.portions),
      why: text(r.why),
      used,
      missing,
      basics: items(r.basics, [...used, ...missing]),
      steps,
      dish: dishKind(name, typeof r.dish === 'string' ? r.dish : undefined),
      source: 'ki',
    });
  }
  return out.slice(0, req.wish ? 3 : 6);
}
