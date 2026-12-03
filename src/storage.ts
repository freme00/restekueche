import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { CUISINES, type CuisineKey, DISH_KINDS, normalize } from './recipes';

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
  /** alt: nur noch zum Übernehmen alter Speicherstände */
  basicsAvailable?: boolean;
}

const strings = (x: unknown, max = 60): string[] | undefined =>
  Array.isArray(x) ? x.filter((y): y is string => typeof y === 'string' && !!y.trim()).map((y) => y.trim().slice(0, max)) : undefined;
const int = (x: unknown, lo: number, hi: number): number | undefined => (typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : undefined);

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
  const results = Array.isArray(r.results)
    ? r.results
        .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object' && typeof (x as any).name === 'string' && !!(x as any).name.trim())
        .map((x) => ({
          name: String(x.name),
          cuisine: typeof x.cuisine === 'string' ? x.cuisine : '',
          timeMinutes: int(x.timeMinutes, 1, 600) ?? 30,
          portions: typeof x.portions === 'string' ? x.portions : '',
          why: typeof x.why === 'string' ? x.why : '',
          used: strings(x.used, 200) ?? [],
          missing: strings(x.missing, 200) ?? [],
          basics: strings(x.basics, 200) ?? [],
          steps: strings(x.steps, 2000) ?? [],
          dish: (DISH_KINDS as string[]).includes(x.dish as string) ? x.dish : 'pfanne',
          source: x.source === 'ki' ? 'ki' : 'sammlung',
        }))
        .filter((x) => x.steps.length > 0)
        .slice(0, 6)
    : undefined;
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
  return {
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
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : null;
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
  try {
    await AsyncStorage.setItem(STATE_KEY, JSON.stringify(state));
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
