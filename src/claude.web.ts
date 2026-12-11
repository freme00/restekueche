import { AiError, type AiRequest, buildUserText, PHOTO_PROMPT, SCHEMA, SYSTEM, toPhotoItems, toSuggestions } from './aiShared';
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

/** Kann diese Ansicht Fotos an Claude schicken? (null = noch unbekannt) */
export async function canSeePhotos(): Promise<boolean> {
  try {
    const claude = (globalThis as any).claude;
    const sample = claude?.use ? await claude.use('sample') : null;
    if (!sample) return false;
    const lim = sample.limits ? await sample.limits() : null;
    return !!lim?.images;
  } catch {
    return false;
  }
}

/** Kühlschrank-Foto: erkennt die Lebensmittel darauf. */
export async function readFridgePhoto(photo: Blob): Promise<string[]> {
  const claude = (globalThis as any).claude;
  const sample = claude?.use ? await claude.use('sample') : null;
  if (!sample) throw new AiError('KI ist hier nicht verfügbar.', 'network');
  try {
    const d = await sample.json([{ role: 'user', content: PHOTO_PROMPT }], { images: [photo], modelTier: 'default' });
    return toPhotoItems(d);
  } catch (e: any) {
    if (e?.code === 'not_granted') throw new AiError('KI wurde nicht erlaubt.', 'auth');
    if (e?.code === 'rate_limited') throw new AiError('Zu viele Anfragen, bitte kurz warten.', 'rate');
    throw new AiError('Das Foto konnte gerade nicht gelesen werden.', 'other');
  }
}
