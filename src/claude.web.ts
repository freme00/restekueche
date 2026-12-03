import { AiError, type AiRequest, buildUserText, SCHEMA, SYSTEM, toSuggestions } from './aiShared';
import type { Suggestion } from './recipes';

export { AiError };
export type { AiRequest };

// Web-Version für das Artefakt: nutzt Claude über die Artefakt-Laufzeit statt eines API-Schlüssels.
export async function suggestWithClaude(req: AiRequest): Promise<Suggestion[]> {
  const claude = (globalThis as any).claude;
  const sample = claude?.use ? await claude.use('sample') : null;
  if (!sample) throw new AiError('KI ist hier nicht verfügbar.', 'network');
  const userText = buildUserText(req) + '\nAntworte nur mit JSON nach diesem Schema: ' + JSON.stringify(SCHEMA);
  try {
    const d = await sample.json([{ role: 'user', content: SYSTEM + '\n\n' + userText }], { modelTier: 'default' });
    return toSuggestions(d, req);
  } catch (e: any) {
    if (e?.code === 'not_granted') throw new AiError('KI wurde nicht erlaubt.', 'auth');
    if (e?.code === 'rate_limited') throw new AiError('Zu viele Anfragen, bitte kurz warten.', 'rate');
    throw new AiError('Die KI hat gerade nicht geantwortet.', 'other');
  }
}
