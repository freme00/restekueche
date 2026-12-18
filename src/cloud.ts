import { Platform } from 'react-native';

/**
 * Speicher in der Wolke für die Artefakt-Version (Web).
 *
 * Im Artefakt ist der Browser-Speicher (localStorage) nicht verlässlich: nach einer neuen Version
 * oder in der installierten App kann er leer sein, und dann war z. B. das Herz-Kochbuch weg.
 * Darum liegt der Stand zusätzlich in der Artefakt-Datenbank, im privaten Bereich der Person
 * (data/users/<id>/…), den nur sie selbst lesen kann. Ohne Datenbank (iPhone-App, offline,
 * nicht angemeldet) bleibt einfach alles lokal wie bisher.
 *
 * Zwei Dokumente, weil eines höchstens 256 KiB groß sein darf: das Kochbuch für sich, der Rest extra.
 */

type Doc = { get(): Promise<{ exists: boolean; data(): Record<string, unknown> | undefined }>; set(d: Record<string, unknown>): Promise<void> };

let refs: Promise<{ state: Doc; book: Doc } | null> | null = null;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p, new Promise<null>((res) => setTimeout(() => res(null), ms))]);
}

function getRefs() {
  if (Platform.OS !== 'web') return Promise.resolve(null);
  if (!refs)
    refs = (async () => {
      try {
        const claude = (globalThis as any).claude;
        if (!claude?.use) return null;
        const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
        const id = db && user ? await user.id() : null;
        if (!id) return null;
        const col = db.collection('data/users/' + id);
        return { state: col.doc('restekueche'), book: col.doc('kochbuch') };
      } catch {
        return null;
      }
    })();
  return refs;
}

/** Erst schreiben, wenn der Wolken-Stand einmal gelesen wurde, damit ein leerer Speicher ihn nie überschreibt. */
let readDone = false;

export interface CloudSnapshot {
  savedAt: number;
  state: Record<string, unknown>;
}

/** Liest den Stand aus der Wolke. null = keine Wolke oder (noch) nichts drin. */
export async function cloudLoad(): Promise<CloudSnapshot | null> {
  const deadline = Date.now() + 7000;
  const r = await withTimeout(getRefs(), 7000);
  if (!r) return null;
  try {
    const got = await withTimeout(Promise.all([r.state.get(), r.book.get()]), Math.max(500, deadline - Date.now()));
    if (!got) return null; // zu langsam: diesmal nicht hochladen, sonst ginge der Wolken-Stand verloren
    readDone = true;
    const [st, bk] = got;
    if (!st.exists) return null;
    const d = st.data() ?? {};
    const state = typeof d.json === 'string' ? JSON.parse(d.json) : null;
    if (!state || typeof state !== 'object') return null;
    if (bk.exists) {
      const b = bk.data() ?? {};
      if (typeof b.json === 'string') state.book = JSON.parse(b.json);
    }
    return { savedAt: typeof d.savedAt === 'number' ? d.savedAt : 0, state };
  } catch {
    return null;
  }
}

let last = { state: '', book: '' };
let pending: { savedAt: number; state: string; book: string } | null = null;
let running = false;
let timer: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  if (running || !pending) return;
  const r = await getRefs();
  if (!r || !readDone) return;
  running = true;
  const job = pending;
  pending = null;
  try {
    // Kochbuch zuerst: so ist ein neuer Stand nie „neuer“ als das Buch, das dazugehört
    if (job.book !== last.book) {
      await r.book.set({ json: job.book, savedAt: job.savedAt });
      last.book = job.book;
    }
    if (job.state !== last.state) {
      await r.state.set({ json: job.state, savedAt: job.savedAt });
      last.state = job.state;
    }
  } catch {
    // z. B. nur Leserecht oder kurz offline: lokal ist es ja trotzdem gespeichert
  } finally {
    running = false;
    if (pending) flush();
  }
}

/** Merkt sich den Stand für die Wolke; geschrieben wird gebündelt nach einer kurzen Pause. */
export function cloudSave(savedAt: number, state: Record<string, unknown>) {
  if (Platform.OS !== 'web') return;
  const { book, ...rest } = state;
  pending = { savedAt, state: JSON.stringify(rest), book: JSON.stringify(book ?? []) };
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    flush();
  }, 1200);
}

/** Beim Verlassen der Seite nichts Wartendes liegen lassen. */
if (Platform.OS === 'web' && typeof globalThis.addEventListener === 'function')
  globalThis.addEventListener('pagehide', () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
      flush();
    }
  });
