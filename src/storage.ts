import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { CuisineKey } from './recipes';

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
  /** alt: nur noch zum Übernehmen alter Speicherstände */
  basicsAvailable?: boolean;
}

export async function loadState(): Promise<SavedState | null> {
  try {
    const raw = await AsyncStorage.getItem(STATE_KEY);
    return raw ? (JSON.parse(raw) as SavedState) : null;
  } catch {
    return null;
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
