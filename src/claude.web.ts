import { CuisineKey, dishKind, DISH_KINDS, cuisineLabel, Suggestion } from './recipes';

const MODEL = 'claude-opus-5-5';

const SCHEMA = {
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

const SYSTEM = `Du bist ein kreativer Koch für Resteküche. Der Nutzer hat nur noch wenige, oft kleine Mengen an Vorräten.
Schlage realistische, alltagstaugliche Gerichte vor, die fast nur mit dem Vorhandenen auskommen.
Regeln:
- Nutze die angegebenen Mengen ernst und plane für die angegebene Personenzahl. Reichen die Reste dafür nicht, mach das Gericht mit Zutaten aus der Grundausstattung sättiger und sag das ehrlich in "why". "portions" nennt die Personenzahl.
- Pro Rezept höchstens 2 fehlende Zutaten, und nur solche, die man leicht weglassen oder ersetzen kann. Nenne in "missing" keine Zutat, die schon in "used" steht.
- Jede Zutat nur einmal nennen.
- "used" nennt die Vorräte des Nutzers, die das Rezept verwendet. "basics" nennt nur Zutaten aus der Grundausstattung.
- 4 bis 6 kurze, klare Schritte auf Deutsch.
- "why" ist ein kurzer Satz, warum das Gericht zu diesen Resten passt.
- "dish" beschreibt, wie das Gericht serviert wird: pfanne (Pfannengericht, Eier), nudeln, schale (Reis, Bowl), topf (Suppe, Eintopf, Curry), fladen (Wrap, Pfannkuchen, Tortilla), salat, brot (Brot, Toast), ofen (Auflauf, aus dem Ofen).`

export interface AiRequest {
  apiKey: string;
  pantry: string[];
  cuisine: CuisineKey;
  maxMinutes: number;
  persons: number;
  /** Grundausstattung, die immer da ist */
  basics: string[];
}

export class AiError extends Error {
  constructor(message: string, public readonly kind: 'auth' | 'rate' | 'network' | 'refusal' | 'other') {
    super(message);
  }
}

// Web-Version für das Artefakt: nutzt Claude über die Artefakt-Laufzeit statt eines API-Schlüssels.
export async function suggestWithClaude(req: AiRequest): Promise<Suggestion[]> {
  const claude = (globalThis as any).claude;
  const sample = claude?.use ? await claude.use('sample') : null;
  if (!sample) throw new AiError('KI ist hier nicht verfügbar.', 'network');
  const userText = [
    `Meine Vorräte: ${req.pantry.join('; ')}.`,
    req.basics.length ? `Grundausstattung (immer da): ${req.basics.join(', ')}, Wasser.` : 'Es gibt keine weiteren Grundzutaten außer Wasser.',
    `Küchenrichtung: ${req.cuisine === 'alle' ? 'beliebig' : cuisineLabel(req.cuisine)}.`,
    `Es essen ${req.persons} ${req.persons === 1 ? 'Person' : 'Personen'} mit.`,
    req.maxMinutes ? `Maximal ${req.maxMinutes} Minuten Zubereitungszeit.` : '',
    'Schlage 4 Gerichte vor.',
    'Antworte nur mit JSON nach diesem Schema: ' + JSON.stringify(SCHEMA),
  ].filter(Boolean).join('\n');
  try {
    const d = await sample.json([{ role: 'user', content: SYSTEM + '\n\n' + userText }], { modelTier: 'default' });
    if (!d || !Array.isArray(d.recipes)) throw new Error('shape');
    return d.recipes.map((r: any) => ({
      name: String(r.name ?? ''), cuisine: String(r.cuisine ?? ''), timeMinutes: Number(r.timeMinutes) || 0,
      portions: String(r.portions ?? ''), why: String(r.why ?? ''),
      used: (r.used ?? []).map(String), missing: (r.missing ?? []).map(String), basics: (r.basics ?? []).map(String),
      steps: (r.steps ?? []).map(String), dish: dishKind(String(r.name ?? ''), r.dish), source: 'ki' as const,
    }));
  } catch (e: any) {
    if (e?.code === 'not_granted') throw new AiError('KI wurde nicht erlaubt.', 'auth');
    if (e?.code === 'rate_limited') throw new AiError('Zu viele Anfragen, bitte kurz warten.', 'rate');
    throw new AiError('Die KI hat gerade nicht geantwortet.', 'other');
  }
}
