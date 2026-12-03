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

const SYSTEM = `Du bist eine herzliche, kreative Köchin für Resteküche. Die Nutzerin hat nur noch wenige, oft kleine Mengen an Vorräten.
Schlage realistische, alltagstaugliche Gerichte vor, die fast nur mit dem Vorhandenen auskommen.
Regeln:
- Die Hauptzutaten kommen aus den Vorräten. Erfinde keine weiteren Hauptzutaten; ergänze insbesondere kein Fleisch und keinen Fisch, die nicht in den Vorräten stehen.
- Plane für die angegebene Personenzahl und nimm die Mengen ernst. Steht vor einem Vorrat eine Menge (z. B. "200 g Feta", "3 Eier", "1 Dose Kichererbsen"), richte das Rezept danach: Wovon viel da ist, das wird die Hauptsache; wovon wenig da ist, das wird Beilage oder Würze. Verplane nie mehr, als da ist. Reicht es nicht, mach das Gericht mit Zutaten aus der Grundausstattung sättigender und sag das ehrlich in "why". Vorräte ohne Mengenangabe sind eher kleine Reste. "portions" nennt die Personenzahl, z. B. "für 2 Personen".
- In "used" steht bei jedem Vorrat die Menge, die das Rezept davon braucht, z. B. "150 g Feta" oder "2 Eier". In den Schritten stehen dieselben Mengen.
- Höchstens 2 fehlende Zutaten, und nur solche, die man leicht weglassen oder ersetzen kann (Kräuter, Gewürze, Beilagen). Nenne in "missing" keine Zutat, die schon in "used" steht. Jede Zutat nur einmal.
- "used" nennt die Vorräte der Nutzerin, die das Rezept verwendet (mit Menge). "basics" nennt nur Zutaten aus der Grundausstattung.
- "timeMinutes" ist die Gesamtzeit inklusive Schnippeln und darf das Zeitlimit nicht überschreiten.
- 4 bis 6 Schritte auf Deutsch im klassischen Kochbuch-Stil im Infinitiv, klar und warm, z. B. "Zwiebel fein würfeln und in 1 EL Öl glasig dünsten." Nenne in den Schritten ungefähre Mengen, Hitze und Garzeiten.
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
    req.tools?.length
      ? `Meine Küchenhelfer: ${req.tools.join(', ')} (Messer, Brett, Schüsseln und Löffel sind immer da). Schlage nur Gerichte vor, die man damit zubereiten kann, und nenne in den Schritten nur diese Geräte.`
      : '',
    `Küchenrichtung: ${req.cuisine === 'alle' ? 'beliebig' : cuisineLabel(req.cuisine)}.`,
    `Es essen ${req.persons} ${req.persons === 1 ? 'Person' : 'Personen'} mit.`,
    req.maxMinutes ? `Zeitlimit: höchstens ${req.maxMinutes} Minuten insgesamt, inklusive Vorbereitung.` : '',
    req.wish
      ? `Ich habe Lust auf ein ganz bestimmtes Gericht: „${req.wish}“. Schlage 1 bis 3 Varianten genau dieses Gerichts vor, so gut es geht mit meinen Resten. Hier dürfen bis zu 5 Zutaten fehlen, nenne sie ehrlich in "missing". Gibt es so ein Gericht nicht, nimm das ähnlichste und sag es in "why".`
      : 'Schlage 2 bis 4 Gerichte vor.',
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
    return parsed.recipes
      .filter((r) => r.name?.trim() && r.steps?.length)
      .map((r) => ({ ...r, dish: dishKind(r.name, r.dish), source: 'ki' as const }));
  } catch {
    throw new AiError('Die Antwort der KI war unvollständig.', 'other');
  }
}
