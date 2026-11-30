import Anthropic from '@anthropic-ai/sdk';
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

export async function suggestWithClaude(req: AiRequest): Promise<Suggestion[]> {
  const client = new Anthropic({ apiKey: req.apiKey, dangerouslyAllowBrowser: true, maxRetries: 0, timeout: 60_000 });

  const userText = [
    `Meine Vorräte: ${req.pantry.join('; ')}.`,
    req.basics.length ? `Grundausstattung (immer da): ${req.basics.join(', ')}, Wasser.` : 'Es gibt keine weiteren Grundzutaten außer Wasser.',
    `Küchenrichtung: ${req.cuisine === 'alle' ? 'beliebig' : cuisineLabel(req.cuisine)}.`,
    `Es essen ${req.persons} ${req.persons === 1 ? 'Person' : 'Personen'} mit.`,
    req.maxMinutes ? `Maximal ${req.maxMinutes} Minuten Zubereitungszeit.` : '',
    'Schlage 4 Gerichte vor.',
  ]
    .filter(Boolean)
    .join('\n');

  let response: Anthropic.Message;
  try {
    response = await client.messages.create({
      model: MODEL,
      max_tokens: 16000,
      system: SYSTEM,
      output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: userText }],
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new AiError('Der API-Schlüssel ist ungültig.', 'auth');
    if (e instanceof Anthropic.RateLimitError) throw new AiError('Zu viele Anfragen, bitte kurz warten.', 'rate');
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new AiError('Die KI hat zu lange gebraucht.', 'network');
    if (e instanceof Anthropic.APIConnectionError) throw new AiError('Keine Verbindung zur KI.', 'network');
    if (e instanceof Anthropic.APIError && (e.status ?? 0) >= 500) throw new AiError('Die KI ist gerade überlastet.', 'other');
    if (e instanceof Anthropic.APIError) throw new AiError(`KI-Fehler (${e.status ?? '?'}).`, 'other');
    throw new AiError('Unbekannter Fehler bei der KI.', 'other');
  }

  if (response.stop_reason === 'refusal') throw new AiError('Die KI hat die Anfrage abgelehnt.', 'refusal');

  if (response.stop_reason === 'max_tokens') throw new AiError('Die Antwort der KI war zu lang.', 'other');

  const text = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text;
  if (!text) throw new AiError('Die KI hat keine Rezepte geliefert.', 'other');

  try {
    const parsed = JSON.parse(text) as { recipes: Omit<Suggestion, 'source'>[] };
    return parsed.recipes.map((r) => ({ ...r, dish: dishKind(r.name, r.dish), source: 'ki' as const }));
  } catch {
    throw new AiError('Die Antwort der KI war unvollständig.', 'other');
  }
}
