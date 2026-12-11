import Anthropic from '@anthropic-ai/sdk';
import { AiError, type AiRequest, buildUserText, SCHEMA, SYSTEM, toSuggestions } from './aiShared';
import type { Suggestion } from './recipes';

export { AiError };
export type { AiRequest };

const MODEL = 'claude-opus-5-5';

export async function suggestWithClaude(req: AiRequest): Promise<Suggestion[]> {
  const client = new Anthropic({ apiKey: req.apiKey, dangerouslyAllowBrowser: true, maxRetries: 0, timeout: 60_000 });

  const userText = buildUserText(req);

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
    return toSuggestions(JSON.parse(text), req);
  } catch {
    throw new AiError('Die Antwort der KI war unvollständig.', 'other');
  }
}

/** In der iPhone-App (Expo) gibt es das Kühlschrank-Foto noch nicht; es läuft im Artefakt. */
export async function canSeePhotos(): Promise<boolean> {
  return false;
}
export async function readFridgePhoto(_photo: Blob): Promise<string[]> {
  throw new AiError('Fotos gehen nur in der Web-Version.', 'other');
}
