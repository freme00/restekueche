import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { cloudLoad, cloudSave } from './cloud';
import { CUISINES, type CuisineKey, DISH_KINDS, normalize, type Suggestion } from './recipes';

// Alles bleibt lokal auf dem Gerät.
const STATE_KEY = 'restekueche.state.v1';
const API_KEY = 'restekueche.anthropicKey';

/** Ein Rest, der schon öfter im Körbchen lag (für die Schnellauswahl). */
export interface UsualItem {
  name: string;
  count: number;
  /** Zeitstempel der letzten Verwendung */
  last: number;
  /** zuletzt gewählte Einheit, z. B. „g“ */
  unit?: string;
}

export interface SavedTimer {
  id: number;
  step: number;
  end: number;
  total: number;
  label: string;
}

/** Ein Gericht in Vickys Herz-Kochbuch: gemerkt, gekocht, bewertet. */
export interface BookEntry {
  name: string;
  r: Suggestion;
  /** mit Herz gemerkt */
  fav: boolean;
  /** Zeitpunkte, an denen es gekocht wurde (neueste zuletzt) */
  cooked: number[];
  /** 1 = lieber nicht wieder, 2 = gut, 3 = Lieblingsessen */
  rating?: number;
  note?: string;
}

export interface SavedState {
  pantry: string[];
  cuisine: CuisineKey;
  maxMinutes: number;
  persons?: number;
  /** Grundausstattung; fehlt in alten Speicherständen */
  basics?: string[];
  /** vorhandene Küchenhelfer; fehlt in alten Speicherständen */
  tools?: string[];
  /** was typischerweise als Rest da ist, nach Zutat (normalisiert) */
  usual?: Record<string, UsualItem>;
  /** zuletzt offener Schritt und Vorschläge, damit Neuladen nichts verliert */
  step?: number;
  results?: unknown[];
  note?: string;
  /** gesuchtes Wunschgericht, zu dem die Vorschläge gehören */
  wish?: string;
  /** aufgeschlagenes Rezept (Index in results) und Seite im Kochmodus, damit Neuladen am Herd nichts verliert */
  open?: number | null;
  cookPage?: number | null;
  /** laufende Küchenwecker mit fester Endzeit */
  timers?: SavedTimer[];
  /** seit wann ein Rest im Körbchen liegt (nach Zutat, normalisiert) */
  since?: Record<string, number>;
  /** von Hand als „muss bald weg“ markierte Reste (normalisiert) */
  soon?: string[];
  /** Herz-Kochbuch */
  book?: BookEntry[];
  /** aus dem Herz-Kochbuch aufgeschlagenes Rezept */
  bookOpen?: string | null;
  /** so viele Reste wurden schon verkocht */
  rescued?: number;
  /** kleine Nachrichten aus dem Geheimfach, die beim Kochen auftauchen */
  secrets?: string[];
  /** wie viele davon schon gezeigt wurden */
  secretsShown?: number;
  /** alt: nur noch zum Übernehmen alter Speicherstände */
  basicsAvailable?: boolean;
}

const strings = (x: unknown, max = 60): string[] | undefined =>
  Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string' && !!y.trim()).map((y) => y.trim().slice(0, max)) : undefined;
const int = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : undefined);

/** Ein gespeichertes Rezept prüfen; Unbrauchbares wird zu null. */
function cleanRecipe(x: unknown): Suggestion | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  if (typeof o.name !== 'string' || !o.name.trim()) return null;
  const steps = strings(o.steps, 2000) ?? [];
  if (!steps.length) return null;
  return {
    name: String(o.name).slice(0, 120),
    cuisine: typeof o.cuisine === 'string' ? o.cuisine : '',
    timeMinutes: int(o.timeMinutes, 1, 600) ?? 30,
    portions: typeof o.portions === 'string' ? o.portions : '',
    why: typeof o.why === 'string' ? o.why : '',
    used: strings(o.used, 200) ?? [],
    missing: strings(o.missing, 200) ?? [],
    basics: strings(o.basics, 200) ?? [],
    steps,
    dish: (DISH_KINDS as string[]).includes(o.dish as string) ? (o.dish as Suggestion['dish']) : 'pfanne',
    source: o.source === 'ki' ? 'ki' : 'sammlung',
  };
}

/**
 * Prüft einen gespeicherten Stand, bevor die App ihn übernimmt. Was nicht passt, fällt weg,
 * damit ein beschädigter oder sehr alter Speicherstand die App nie am Starten hindert.
 */
export function sanitizeState(raw: unknown): SavedState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  // jeder Rest nur einmal
  const seen = new Set<string>();
  const pantry = (strings(r.pantry) ?? []).filter((x) => {
    const k = normalize(x);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const results = Array.isArray(r.results) ? r.results.map(cleanRecipe).filter((x): x is Suggestion => !!x).slice(0, 6) : undefined;
  let usual: SavedState['usual'];
  if (r.usual && typeof r.usual === 'object' && !Array.isArray(r.usual)) {
    usual = {};
    for (const u of Object.values(r.usual as Record<string, any>)) {
      if (!u || typeof u.name !== 'string') continue;
      // Schlüssel neu bilden: so passen auch Einträge aus älteren Versionen wieder zur Zutaten-Erkennung
      const key = normalize(u.name);
      if (!key) continue;
      const old = usual[key];
      const count = (int(u.count, 1, 9999) ?? 1) + (old?.count ?? 0);
      const last = Math.max(typeof u.last === 'number' ? u.last : 0, old?.last ?? 0);
      usual[key] = { name: old?.name ?? u.name.slice(0, 60), count, last, unit: typeof u.unit === 'string' ? u.unit : old?.unit };
    }
  }
  const timers = Array.isArray(r.timers)
    ? r.timers
        .filter((t: any) => t && typeof t.end === 'number' && typeof t.total === 'number' && typeof t.label === 'string')
        .map((t: any, i: number) => ({ id: int(t.id, 1, 1e9) ?? i + 1, step: int(t.step, 0, 99) ?? 0, end: t.end as number, total: t.total as number, label: (t.label as string).slice(0, 40) }))
        .slice(0, 4)
    : undefined;
  const since: Record<string, number> = {};
  if (r.since && typeof r.since === 'object' && !Array.isArray(r.since))
    for (const [k, v] of Object.entries(r.since as Record<string, unknown>)) if (typeof v === 'number' && Number.isFinite(v) && seen.has(k)) since[k] = v;
  const book: BookEntry[] = [];
  if (Array.isArray(r.book))
    for (const b of r.book as any[]) {
      const rec = cleanRecipe(b?.r);
      if (!rec || book.some((x) => x.name === rec.name)) continue;
      book.push({
        name: rec.name,
        r: rec,
        fav: b.fav === true,
        cooked: Array.isArray(b.cooked) ? b.cooked.filter((t: unknown) => typeof t === 'number' && Number.isFinite(t)).slice(-50) : [],
        rating: int(b.rating, 1, 3),
        note: typeof b.note === 'string' ? b.note.slice(0, 300) : undefined,
      });
    }
  return {
    since,
    soon: (strings(r.soon) ?? []).filter((k) => seen.has(k)),
    book: book.slice(-120),
    bookOpen: typeof r.bookOpen === 'string' ? r.bookOpen : null,
    rescued: int(r.rescued, 0, 1e6) ?? 0,
    secrets: (strings(r.secrets, 300) ?? []).slice(0, 50),
    secretsShown: int(r.secretsShown, 0, 1e6) ?? 0,
    pantry,
    cuisine: CUISINES.some((c) => c.key === r.cuisine) ? (r.cuisine as CuisineKey) : 'alle',
    maxMinutes: [-1, 0, 20, 40].includes(r.maxMinutes as number) ? (r.maxMinutes as number) : -1,
    persons: int(r.persons, 1, 8),
    basics: strings(r.basics),
    tools: strings(r.tools),
    usual,
    step: int(r.step, 0, 3),
    results,
    note: typeof r.note === 'string' ? r.note : undefined,
    wish: typeof r.wish === 'string' ? r.wish.slice(0, 80) : undefined,
    open: int(r.open, 0, 5) ?? null,
    cookPage: int(r.cookPage, 0, 99) ?? null,
    timers,
    basicsAvailable: typeof r.basicsAvailable === 'boolean' ? r.basicsAvailable : undefined,
  };
}

export async function loadState(): Promise<SavedState | null> {
  let local: Record<string, unknown> | null = null;
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    local = raw ? JSON.parse(raw) : null;
  } catch {
    local = null;
  }
  // Im Artefakt zählt der neuere Stand: lokal oder aus der Wolke (z. B. nach einer neuen Version mit leerem Browser-Speicher)
  const cloud = await cloudLoad();
  const localAt = local && typeof local.savedAt === 'number' ? local.savedAt : 0;
  let pick = cloud && (!local || cloud.savedAt > localAt) ? cloud.state : local;
  // Stand von vor der Wolke (ohne Zeitstempel): der lokale Stand gilt, das Kochbuch wird mit der Wolke zusammengelegt,
  // damit nichts verloren geht, egal auf welchem Gerät die neue Version zuerst geöffnet wurde.
  if (local && !localAt && cloud) {
    const mine = Array.isArray(local.book) ? (local.book as { name?: unknown }[]) : [];
    const theirs = Array.isArray(cloud.state.book) ? (cloud.state.book as { name?: unknown }[]) : [];
    pick = { ...local, book: [...theirs.filter((b) => !mine.some((m) => m?.name === b?.name)), ...mine] };
  }
  try {
    return pick ? sanitizeState(pick) : null;
  } catch {
    return null;
  }
}

/** Löscht den gespeicherten Stand (Notausgang, falls die App damit nicht starten kann). */
export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STATE_KEY);
  } catch {
    // dann eben nicht
  }
}

export async function saveState(state: SavedState): Promise<void> {
  const savedAt = Date.now();
  cloudSave(savedAt, state as unknown as Record<string, unknown>);
  try {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify({ ...state, savedAt }));
  } catch {
    // Speichern ist Komfort; die App funktioniert auch ohne.
  }
}

// expo-secure-store gibt es im Web nicht; dort (nur zum Testen) localStorage.
const webStore = {
  get: () => globalThis.localStorage?.getItem(API_KEY) ?? '',
  set: (k: string) => (k ? globalThis.localStorage?.setItem(API_KEY, k) : globalThis.localStorage?.removeItem(API_KEY)),
};

export async function loadApiKey(): Promise<string> {
  try {
    if (Platform.OS === 'web') return webStore.get();
    return (await SecureStore.getItemAsync(API_KEY)) ?? '';
  } catch {
    return '';
  }
}

export async function saveApiKey(key: string): Promise<void> {
  if (Platform.OS === 'web') return void webStore.set(key);
  if (key) await SecureStore.setItemAsync(API_KEY, key);
  else await SecureStore.deleteItemAsync(API_KEY);
}
