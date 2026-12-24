import { GreatVibes_400Regular } from '@expo-google-fonts/great-vibes';
import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_600SemiBold, Lora_700Bold } from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { Component, type ReactNode, useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  Animated,
  Alert,
  Easing,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaInsetsContext, SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CookMode } from './src/CookMode';
import { AlarmCard, TimerPill, type TimersApi, useTimers } from './src/Timers';
import { DishArt } from './src/DishArt';
import { CUTTING, CUTTING_RATIO } from './src/cuttingArt';
import { VickyScene, VICKY_RATIO } from './src/VickyScene';
import { Flourish, Vignette } from './src/Vignette';
import Svg, { Circle, Path } from 'react-native-svg';
import { PlateIllustration } from './src/Illustration';
import { EASE, FadeIn, Hov, HoverShift, ND, PopIn, reduceMotion, useHover, usePressScale } from './src/motion';
import { AiError, suggestWithClaude } from './src/claude';
import { BASICS, CUISINES, CuisineKey, DEFAULT_TOOLS, distinctDishes, matchLocal, normalize, Suggestion, TOOLS } from './src/recipes';
import { type BookEntry, clearState, loadApiKey, loadState, saveApiKey, saveState, type UsualItem } from './src/storage';
import { BookPage, BringButton, findEntry, Heart, HeartBurst, HeartButton, markCooked, Rating, rateDish, SecretBox, tastes, toggleFav } from './src/Book';
import { FridgeCamera } from './src/Camera';
import { amountLabel, convertAmount, guessUnit, joinAmount, plainName, splitAmount, startValue, stepAmount, UNITS } from './src/amounts';
import { BTN, C, F, HAIRLINE } from './src/theme';

// Fenster über der App: im Artefakt liegen sie über der ganzen Fläche, also Ränder von Kerbe und Leiste freihalten
const MODAL_EDGES = (Platform.OS === 'web' ? ['top', 'bottom'] : ['bottom']) as ('top' | 'bottom')[];

const TIMES = [
  { v: 20, l: 'Schnell', d: 'bis 20 Minuten' },
  { v: 40, l: 'Entspannt', d: 'bis 40 Minuten' },
  { v: 0, l: 'Ohne Eile', d: 'gern länger' },
];

const STEPS = ['Reste', 'Laune', 'Hunger'];
type Step = 0 | 1 | 2 | 3; // 3 = Ergebnisse

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    GreatVibes_400Regular,
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_600SemiBold,
    Lora_700Bold,
  });
  useEffect(() => {
    // Deutsch ansagen: für die Vorlesestimme und die Silbentrennung langer Rezeptnamen
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.lang = 'de';
  }, []);
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  }
  return (
    <SafeAreaProvider>
      <WebInsets>
        <Rescue>
          <Main />
        </Rescue>
      </WebInsets>
    </SafeAreaProvider>
  );
}

/**
 * Ränder für Kerbe/Dynamic Island und Home-Leiste im Artefakt.
 * Das Artefakt läuft in einem iframe; iOS meldet dort keine Safe-Area (env(...) ist 0). Als
 * installierte App liegt der iframe aber über dem ganzen Bildschirm, und oben die Uhrzeit, unten die
 * Home-Leiste verdecken Kopf und Fuß. Dann schätzen wir die Ränder nach der Bildschirmhöhe.
 */
function guessIosInsets() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return null;
  const nav = window.navigator;
  const ios = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && (nav.maxTouchPoints ?? 0) > 1);
  if (!ios) return null;
  const sh = Math.max(window.screen.height, window.screen.width);
  const portrait = window.innerHeight > window.innerWidth;
  // nur wenn die Seite (fast) den ganzen Bildschirm einnimmt
  if (Math.max(window.innerHeight, window.innerWidth) < sh - 4) return null;
  const notch = sh >= 812;
  if (!portrait) return { top: 0, bottom: notch ? 21 : 0, left: notch ? 47 : 0, right: notch ? 47 : 0 };
  return { top: sh >= 852 ? 59 : notch ? 47 : 20, bottom: notch ? 34 : 0, left: 0, right: 0 };
}

function WebInsets({ children }: { children: ReactNode }) {
  const measured = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web') return <>{children}</>;
  const g = guessIosInsets();
  const ins = g
    ? { top: Math.max(measured.top, g.top), bottom: Math.max(measured.bottom, g.bottom), left: Math.max(measured.left, g.left), right: Math.max(measured.right, g.right) }
    : measured;
  void width; void height; // bei Drehung neu schätzen
  return <SafeAreaInsetsContext.Provider value={ins}>{children}</SafeAreaInsetsContext.Provider>;
}

/** Notausgang: Geht beim Zeichnen etwas schief, bleibt kein leeres Fenster, sondern ein freundlicher Neustart. */
class Rescue extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
        <PlateIllustration />
        <Text style={s.emptyTitle}>Ups, da ist etwas angebrannt.</Text>
        <Text style={[s.empty, { maxWidth: 420 }]}>Das tut mir leid. Wir räumen kurz auf und fangen frisch an. Dein Vorratsschränkchen musst du danach vielleicht neu einräumen.</Text>
        <Pressable
          accessibilityRole="button"
          style={[BTN.box, { marginTop: 10 }]}
          onPress={async () => {
            await clearState();
            if (Platform.OS === 'web' && typeof location !== 'undefined') location.reload();
            else this.setState({ broken: false });
          }}
        >
          <View style={BTN.frame} pointerEvents="none" />
          <Text style={BTN.text}>Frisch anfangen</Text>
        </Pressable>
      </View>
    );
  }
}

// Ladebild: als Blob-Adresse statt als sehr langer Text im Seitenaufbau, damit das Antippen der Zeit nicht kurz hängt.
// Dieselben Bytes, also exakt dasselbe Bild; klappt das im Browser nicht, bleibt es beim bisherigen Weg.
let cuttingUri = CUTTING;
if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof atob === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
  setTimeout(() => {
    try {
      const [head, data] = CUTTING.split(',');
      const bin = atob(data);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: head.slice(5).split(';')[0] }));
      const probe = new window.Image();
      probe.onload = () => (cuttingUri = url);
      probe.onerror = () => URL.revokeObjectURL(url);
      probe.src = url;
    } catch {}
  }, 1200);
}

/** Breite Fenster (Mac) bekommen ein mehrspaltiges Layout, schmale (iPhone) bleiben einspaltig. */
const MAXW = 1160;
/** Wie stark der Inhalt in niedrigen Mac-Fenstern schrumpft (1 = volle Größe). */
function fitScale(width: number, height: number) {
  if (width < 860) return 1;
  return Math.max(0.55, Math.min(1, (height - 200) / 620));
}
function useLayout() {
  const { width, height } = useWindowDimensions();
  const wide = width >= 860;
  const pad = wide ? 48 : 22;
  const inner = Math.min(width, MAXW + pad * 2) - pad * 2;
  const hs = fitScale(width, height);
  return { width, height, wide, pad, inner, hs };
}
const CENTER = { width: '100%' as const, maxWidth: MAXW, alignSelf: 'center' as const };
/** Überschriften im Browser ausgewogen umbrechen (kein einzelnes Wort allein in der letzten Zeile). */
const BALANCE: any = Platform.OS === 'web' ? { textWrap: 'balance' } : null;
/** Lange deutsche Wörter in Rezeptnamen mit Trennstrich umbrechen statt mitten im Wort. */
const HYPHENS: any = Platform.OS === 'web' ? { hyphens: 'auto', WebkitHyphens: 'auto', hyphenateLimitChars: '11 4 4', WebkitHyphenateLimitBefore: 4, WebkitHyphenateLimitAfter: 4 } : null;
/** Für die Vorlesestimme da, fürs Auge nicht. */
const SR_ONLY: any = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 };

function Main() {
  const lay = useLayout();
  const { wide } = lay;
  const midWide = wide && lay.inner < 1000; // schmales Mac-Fenster
  // Startseite: Pfanne und kleine Köchin nebeneinander, gleiche Höhe
  const colW = wide ? Math.min(580, (lay.inner - 64) / 2) : lay.inner;
  const heroH = Math.round(Math.min(wide ? 200 * lay.hs : Math.min(180, Math.max(112, lay.height - 552)), colW / VICKY_RATIO));
  const shortPhone = !wide && lay.height < 740;
  // Köchin so groß, wie das Fenster in der Höhe Platz lässt (nichts wird abgeschnitten)
  const sceneW = Math.round(Math.max(200, Math.min(wide ? 600 : lay.inner, (lay.height - (lay.height < 700 ? 350 : 470)) * 1.78)));
  const [step, setStep] = useState<Step>(0);
  // Startseite breit: Köchin steht unten links auf der Fußlinie, so groß wie der Platz unter dem Text erlaubt
  const [viewH, setViewH] = useState(0);
  const [textH, setTextH] = useState(0);
  const colMinH = Math.max(0, viewH - 18);
  const heroWideH = Math.round(Math.max(110, Math.min(360, colW / VICKY_RATIO, colMinH - textH - 34)));
  const [pantry, setPantry] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [cuisine, setCuisine] = useState<CuisineKey>('alle');
  const [maxMinutes, setMaxMinutes] = useState(-1); // -1 = noch nichts gewählt
  const [persons, setPersons] = useState(2);
  const [basics, setBasics] = useState<string[]>(BASICS);
  const [tools, setTools] = useState<string[]>(DEFAULT_TOOLS);
  const [usual, setUsual] = useState<Record<string, UsualItem>>({});
  // seit wann ein Rest im Körbchen liegt, und was von Hand als „muss bald weg“ markiert ist
  const [since, setSince] = useState<Record<string, number>>({});
  const [soonKeys, setSoonKeys] = useState<string[]>([]);
  // Herz-Kochbuch, gerettete Reste und das Geheimfach
  const [cookbook, setCookbook] = useState<BookEntry[]>([]);
  const [bookOpen, setBookOpen] = useState<Suggestion | null>(null);
  const [bookVisible, setBookVisible] = useState(false);
  // am Handy: „Wer isst mit?“, Vorratsschränkchen und Küchenhelfer liegen auf einem Zettel, der von unten hereinkommt
  const [sheetOpen, setSheetOpen] = useState(false);
  const [rescued, setRescued] = useState(0);
  const [secrets, setSecrets] = useState<string[]>([]);
  const [secretsShown, setSecretsShown] = useState(0);
  const [secretOpen, setSecretOpen] = useState(false);
  const [finale, setFinale] = useState<{ n: number; secret: string }>({ n: 0, secret: '' });
  const [inputFocus, setInputFocus] = useState(false);
  const [editKey, setEditKey] = useState<string | null>(null); // Rest, dessen Menge gerade eingestellt wird
  const [open, setOpen] = useState<number | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Suggestion[] | null>(null);
  const [note, setNote] = useState('');
  const [wish, setWish] = useState(''); // gesuchtes Rezept, z. B. „Carbonara“
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // aufgeschlagenes Rezept im Kochmodus und die Küchenwecker: gehören der ganzen App und überstehen ein Neuladen
  const [cooking, setCooking] = useState(false);
  const [cookPage, setCookPage] = useState(0);
  const timersApi = useTimers(cooking);
  const compactHead = wide && lay.height < 700; // niedriges Mac-Fenster: Logo und Schritte in einer Zeile
  const nRes = results?.length ?? 0;
  // 4 Rezepte: 4 nebeneinander (sehr breit) oder 2×2, sonst bis zu 3 Spalten
  const cols = lay.inner < 500 ? 1 : lay.inner < 640 ? 2 : nRes === 4 ? (lay.inner >= 1100 ? 4 : 2) : nRes > 0 && nRes <= 2 ? 2 : 3;
  const tileGap = wide ? 32 : 14;
  // Zeichnung so hoch, dass auf dem Mac die erste Reihe samt „Rezept ansehen“ ins Fenster passt
  const artH = wide ? Math.max(lay.height < 640 ? 88 : 120, Math.min(300, lay.height - (compactHead ? 500 : lay.height < 780 ? 570 : 650))) : 999;
  const tileW = Math.min(cols === 2 && lay.inner >= 640 ? 300 : 400, Math.floor((lay.inner - tileGap * (cols - 1)) / cols));
  const contentH = useRef(0);
  const scrollY = useRef(0);
  const editorBox = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    (async () => {
      try {
        const [st, k] = await Promise.all([loadState(), loadApiKey()]);
        if (st) {
          setPantry(st.pantry);
          setCuisine(st.cuisine);
          setMaxMinutes(st.maxMinutes);
          if (st.persons) setPersons(st.persons);
          if (st.pantry.length && st.step) {
            const res = st.step === 3 && st.results?.length ? distinctDishes(st.results as Suggestion[]) : null;
            if (res) {
              setResults(res);
              seen.current = res.map((r) => r.name);
              setNote(st.note ?? '');
              setWish(st.wish ?? '');
              setQuery(st.wish ?? '');
              setStep(3);
              // war ein Rezept aufgeschlagen oder wurde gerade gekocht, geht es genau dort weiter
              if (st.open != null && res[st.open]) {
                setOpen(st.open);
                if (st.cookPage != null) {
                  setCookPage(st.cookPage);
                  setCooking(true);
                }
              }
            } else if (st.step < 3) setStep(st.step as Step);
          }
          setBasics(st.basics ?? (st.basicsAvailable === false ? [] : BASICS));
          if (st.tools) setTools(st.tools);
          // ältere Speicherstände: das aktuelle Körbchen als erste Erinnerung übernehmen
          setUsual(st.usual ?? Object.fromEntries(st.pantry.map((x) => [normalize(x), { name: plainName(splitAmount(x).name), count: 1, last: Date.now() }])));
          if (st.timers?.length) timersApi.restore(st.timers);
          setSince(st.since ?? {});
          setSoonKeys(st.soon ?? []);
          setCookbook(st.book ?? []);
          // „Reste gerettet“ kam später dazu: aus dem Kochbuch nachrechnen, wenn er dahinter zurückliegt
          const fromBook = (st.book ?? []).reduce((n, b) => n + b.cooked.length * (b.r?.used?.length ?? 0), 0);
          setRescued(Math.max(st.rescued ?? 0, fromBook));
          setSecrets(st.secrets ?? []);
          setSecretsShown(st.secretsShown ?? 0);
          // aus dem Kochbuch aufgeschlagenes Rezept: dort geht es weiter
          const bo = st.bookOpen ? st.book?.find((b) => b.name === st.bookOpen) : undefined;
          if (bo && st.open == null) {
            setBookOpen(bo.r);
            if (st.cookPage != null) {
              setCookPage(st.cookPage);
              setCooking(true);
            }
          }
        }
        setApiKey(k);
      } finally {
        setLoaded(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (loaded)
      saveState({
        pantry, cuisine, maxMinutes, basics, tools, persons, usual,
        step: busy ? 2 : step,
        results: results ?? undefined,
        note, wish,
        open: busy || bookOpen ? null : open,
        cookPage: cooking && !busy ? cookPage : null,
        timers: timersApi.timers,
        since, soon: soonKeys, book: cookbook, rescued, secrets, secretsShown,
        bookOpen: bookOpen?.name ?? null,
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, pantry, cuisine, maxMinutes, basics, tools, persons, usual, step, results, note, busy, wish, open, cooking, cookPage, timersApi.timers, since, soonKeys, cookbook, rescued, secrets, secretsShown, bookOpen]);

  // Alter der Reste mitführen: Neues bekommt „jetzt“, Herausgenommenes wird vergessen
  useEffect(() => {
    const keys = pantry.map(normalize);
    setSince((old) => {
      const n: Record<string, number> = {};
      for (const k of keys) n[k] = old[k] ?? Date.now();
      return n;
    });
    setSoonKeys((old) => (old.every((k) => keys.includes(k)) ? old : old.filter((k) => keys.includes(k))));
  }, [pantry]);
  /** Tage im Körbchen (ab 3 gilt ein Rest automatisch als „muss bald weg“) */
  const ageOf = (key: string) => (since[key] ? Math.floor((Date.now() - since[key]) / 86400000) : 0);
  const isSoon = (key: string) => soonKeys.includes(key) || ageOf(key) >= 3;
  const soonEntries = pantry.filter((x) => isSoon(normalize(x)));
  const toggleSoon = (key: string) => {
    const on = isSoon(key);
    if (on) {
      setSoonKeys((l) => l.filter((k) => k !== key));
      // ein alter Rest, den sie bewusst abwählt, zählt wieder als frisch
      if (ageOf(key) >= 3) setSince((m) => ({ ...m, [key]: Date.now() }));
    } else setSoonKeys((l) => [...l, key]);
  };

  // Seitenwechsel: vorwärts gleitet die neue Seite von rechts herein, zurück von links.
  const slide = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const mark = useRef(new Animated.Value(0)).current;
  const [stepsW, setStepsW] = useState(0);

  useEffect(() => {
    const to = Math.min(step, 2);
    if (reduceMotion()) mark.setValue(to);
    else
      Animated.spring(mark, {
        toValue: to,
        friction: 9,
        tension: 90,
        useNativeDriver: ND,
      }).start();
  }, [step, mark]);

  // Antippen einer Küche oder Zeit blättert nach einem Wimpernschlag weiter; tippt sie dazwischen etwas anderes, gilt das
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const soon = (f: () => void) => {
    if (navTimer.current) clearTimeout(navTimer.current);
    navTimer.current = setTimeout(() => {
      navTimer.current = null;
      f();
    }, reduceMotion() ? 0 : 220);
  };
  function go(next: Step) {
    if (navTimer.current) clearTimeout(navTimer.current);
    navTimer.current = null;
    setEditKey(null);
    if (next === step) return;
    const dir = next > step ? 1 : -1;
    setStep(next);
    setTimeout(() => scrollRef.current?.scrollTo({ y: 0, animated: false }), 0);
    if (reduceMotion()) return;
    slide.setValue(dir * 48);
    fade.setValue(0);
    Animated.parallel([
      Animated.timing(slide, {
        toValue: 0,
        duration: 320,
        easing: EASE,
        useNativeDriver: ND,
      }),
      Animated.timing(fade, {
        toValue: 1,
        duration: 260,
        easing: EASE,
        useNativeDriver: ND,
      }),
    ]).start();
  }

  const inputY = useRef(0);
  const rightY = useRef(0); // am iPhone liegt die Eingabe unter dem Titelbild: dessen Höhe zählt mit
  // Zurücklegen: merkt sich, was herausgenommen wurde und wo es lag. Alles, was danach dazukam, bleibt.
  const [undo, setUndo] = useState<{ entry: string; index: number }[]>([]);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const offerUndo = (gone: { entry: string; index: number }[], fresh = false) => {
    setUndo((u) => (fresh ? gone : [...u, ...gone]));
    if (undoTimer.current) clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo([]), 10000);
  };
  const putBack = () => {
    setPantry((list) => {
      const next = [...list];
      for (const g of [...undo].sort((x, y) => x.index - y.index)) {
        if (next.some((y) => normalize(y) === normalize(g.entry))) continue;
        next.splice(Math.min(g.index, next.length), 0, g.entry);
      }
      return next;
    });
    setUndo([]);
  };
  // was inzwischen wieder im Körbchen liegt, muss niemand mehr zurücklegen
  const back = undo.filter((g) => !pantry.some((y) => normalize(y) === normalize(g.entry)));
  const [hint, setHint] = useState(false);
  const [flash, setFlash] = useState<string[]>([]);
  const [ask, setAsk] = useState(false); // nur eine Zahl getippt: nachfragen, was gemeint ist
  const askTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function scrollToInput() {
    let y = Math.max(0, rightY.current + inputY.current + (wide ? -8 : 14));
    // am Handy: lieber gar nicht scrollen als Vickys Bild halb anzuschneiden
    const max = contentH.current - viewH;
    if (!wide && max < Math.min(y, heroH + 20)) y = 0;
    scrollRef.current?.scrollTo({ y, animated: !reduceMotion() });
  }
  /** Mengen-Regler ganz ins Bild holen (er liegt sonst gern hinter dem Fuß). */
  function showEditor() {
    setTimeout(() => {
      const bottom = rightY.current + inputY.current + editorBox.current;
      const y = bottom - viewH + 16;
      if (y > scrollY.current) scrollRef.current?.scrollTo({ y, animated: !reduceMotion() });
    }, 120);
  }

  function addItems(): string[] {
    // Komma trennt die Reste, aber nicht in „1,5 l Milch“
    const typed = input
      .split(/(?<!\d),|,(?!\d)|[;\n]/)
      .map((x) => x.trim().slice(0, 60))
      .filter(Boolean);
    setInput('');
    if (!typed.length) return pantry;
    // „3“ oder „200 g“ ohne Zutat: nachfragen statt ein namenloses Kärtchen anzulegen
    const parts = typed.filter((x) => normalize(x));
    if (askTimer.current) clearTimeout(askTimer.current);
    setAsk(parts.length < typed.length);
    if (parts.length < typed.length) askTimer.current = setTimeout(() => setAsk(false), 5000);
    if (!parts.length) return pantry;
    return addList(parts);
  }

  /** Reste ins Körbchen legen (getippt oder vom Kühlschrank-Foto). */
  function addList(parts: string[]): string[] {
    setHint(false);
    setTimeout(scrollToInput, 50);
    const next = [...pantry];
    const dups: string[] = [];
    const added: string[] = [];
    for (const x of parts) {
      const i = next.findIndex((y) => normalize(y) === normalize(x));
      // schon da: mit neuer Menge wird nur die Menge ersetzt
      if (i >= 0 && splitAmount(x).n != null && next[i] !== x) next[i] = x;
      else if (i >= 0) dups.push(splitAmount(next[i]).name);
      else {
        next.push(x);
        added.push(x);
      }
    }
    setPantry(next);
    remember(added);
    if (dups.length) {
      setFlash(dups);
      setTimeout(() => setFlash([]), 2400);
    }
    return next;
  }

  /** Merkt sich, was oft als Rest da ist, für die Schnellauswahl. */
  function remember(items: string[]) {
    if (!items.length) return;
    setUsual((u) => {
      const next = { ...u };
      for (const x of items) {
        const a = splitAmount(x);
        const key = normalize(x);
        if (!key) continue;
        const old = next[key];
        next[key] = { name: old?.name ?? plainName(a.name), count: (old?.count ?? 0) + 1, last: Date.now(), unit: a.n != null ? a.unit : old?.unit };
      }
      // nicht endlos sammeln: die 60 häufigsten und frischesten bleiben
      const all = Object.entries(next);
      if (all.length > 60) return Object.fromEntries(all.sort(([, x], [, y]) => y.count - x.count || y.last - x.last).slice(0, 60));
      return next;
    });
  }

  /** Antippen in der Schnellauswahl: in den Korb legen und gleich nach der Menge fragen. */
  function addUsual(key: string) {
    const u = usual[key];
    if (!u || pantry.some((y) => normalize(y) === key)) return;
    setHint(false);
    setPantry([...pantry, u.name]);
    remember([u.name]);
    setEditKey(key);
  }

  function setAmount(key: string, entry: string) {
    const nk = normalize(entry) || key;
    setPantry((list) => {
      const i = list.findIndex((y) => normalize(y) === key);
      if (i < 0) return list;
      // sollte der Rest durch die Menge einem anderen gleichen, bleibt nur dieser
      return list.map((y, j) => (j === i ? entry : y)).filter((y, j) => j === i || normalize(y) !== nk);
    });
    if (nk !== key) setEditKey(nk);
    const a = splitAmount(entry);
    if (a.n != null) setUsual((u) => (u[nk] ? { ...u, [nk]: { ...u[nk], unit: a.unit } } : u));
  }

  function clearAll() {
    const doClear = () => {
      offerUndo(pantry.map((entry, index) => ({ entry, index })), true);
      setPantry([]);
      setEditKey(null);
      setFlash([]);
      setResults(null);
    };
    if (Platform.OS === 'web') return doClear();
    Alert.alert('Körbchen leeren?', 'Alle eingetragenen Reste werden entfernt.', [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: doClear },
    ]);
  }

  const req = useRef(0);
  const lastQuery = useRef('');
  const queryKey = (minutes: number) => [pantry.join('|'), cuisine, minutes, persons, basics.join('|'), tools.join('|'), soonEntries.join('|')].join('#');
  const canGo = pantry.length > 0 || !!input.trim();

  /** was zuletzt vorgeschlagen wurde, damit „Andere Ideen“ wirklich andere bringt */
  const seen = useRef<string[]>([]);

  /**
   * Rezepte aus dem eingebauten Rezeptbuch; bei zu wenig Treffern auch etwas längere zeigen.
   * `skip` sind die schon gezeigten: Gibt es nichts Neues mehr, fängt das Buch von vorn an (`again`).
   */
  function fromBook(opts: { cuisine: CuisineKey; maxMinutes: number; basics: string[]; tools: string[]; persons: number; soon?: string[]; loved?: string[]; disliked?: string[]; hour?: number }, skip: string[]) {
    let pool = matchLocal(pantry, { ...opts, limit: 99 });
    if (pool.length < 2 && opts.maxMinutes) {
      const quick = pool;
      pool = [...quick, ...matchLocal(pantry, { ...opts, maxMinutes: 0, limit: 99 }).filter((r) => !quick.some((x) => x.name === r.name))];
    }
    const fresh = pool.filter((r) => !skip.includes(r.name));
    const again = skip.length > 0 && fresh.length === 0 && pool.length > 0;
    const list = (fresh.length ? fresh : pool).slice(0, 6);
    return { list, longer: !!opts.maxMinutes && list.some((r) => r.timeMinutes > opts.maxMinutes), again };
  }

  /** `more`: „Andere Ideen“ zu denselben Angaben, also bitte nicht noch einmal dieselben Gerichte. */
  async function findRecipes(minutes: number, wanted = '', more = false) {
    setMaxMinutes(minutes);
    go(3);
    setWish(wanted);
    if (!wanted) setQuery('');
    lastQuery.current = wanted ? '' : queryKey(minutes);
    const opts = { cuisine, maxMinutes: minutes, basics, tools, persons, soon: soonEntries, ...tastes(cookbook), hour: new Date().getHours() };
    const skip = more ? seen.current : [];
    setOpen(null);
    setCooking(false);
    const id = ++req.current;
    const show = (list: Suggestion[], text: string, again = false) => {
      const out = distinctDishes(list);
      seen.current = again || !more ? out.map((r) => r.name) : [...seen.current, ...out.map((r) => r.name)];
      setResults(out);
      setNote(text);
    };
    const book = (why: string) => {
      if (wanted) {
        // im Rezeptbuch nach dem Namen suchen, unabhängig von Küche und Zeit
        const hits = matchLocal(pantry, { ...opts, wish: wanted });
        return show(hits, hits.length ? 'Aus unserem Rezeptbuch.' : `Zu „${wanted}“ steht leider nichts in unserem Rezeptbuch.`);
      }
      const { list, longer, again } = fromBook(opts, skip);
      show(
        list,
        list.length ? [again ? 'Mehr fällt dem Rezeptbuch dazu nicht ein, darum noch einmal von vorn.' : why, longer ? 'Ein paar brauchen etwas länger als gewünscht.' : ''].filter(Boolean).join(' ') : '',
        again,
      );
    };
    if (!apiKey && Platform.OS !== 'web') return book('Aus unserem Rezeptbuch.');
    setBusy(true);
    setResults(null);
    setNote('');
    let slow: ReturnType<typeof setTimeout> | null = null;
    try {
      // hängt die Anfrage, nach 40 Sekunden aufs Rezeptbuch ausweichen
      const list = await Promise.race([
        suggestWithClaude({ apiKey, pantry, ...opts, soon: soonEntries.length ? soonEntries : undefined, wish: wanted || undefined, avoid: skip.length ? skip : undefined }),
        new Promise<never>((_, no) => (slow = setTimeout(() => no(new Error('slow')), 40000))),
      ]);
      if (id !== req.current) return;
      if (list.length) show(list.map((x) => ({ ...x, cuisine: x.cuisine ? x.cuisine.charAt(0).toUpperCase() + x.cuisine.slice(1) : x.cuisine })), '');
      else book('Der Ideen-Fee ist dazu nichts eingefallen, darum kommen die Ideen heute aus unserem Rezeptbuch.');
    } catch (e) {
      if (id !== req.current) return;
      book(
        e instanceof AiError && e.kind === 'auth' && Platform.OS !== 'web'
          ? 'Der Schlüssel passt leider nicht, deshalb Ideen aus unserem Rezeptbuch.'
          : e instanceof Error && e.message === 'slow'
            ? 'Die Ideen-Fee braucht heute zu lange, darum kommen die Ideen aus unserem Rezeptbuch.'
            : 'Die Ideen-Fee macht gerade Pause, darum kommen die Ideen heute aus unserem Rezeptbuch.',
      );
    } finally {
      if (slow) clearTimeout(slow);
      if (id === req.current) setBusy(false);
    }
  }

  /** Laufende Suche abbrechen (Zurück, Logo). */
  const cancelSearch = () => {
    if (!busy) return;
    req.current++;
    setBusy(false);
  };

  /** Aufgeklapptes (Vorratsschränkchen, Küchenhelfer) ins Bild holen. */
  const showEnd = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: !reduceMotion() }), 80);
  const lastOpen = useRef<string | null>(null);
  // Wecker, der als Nächstes klingelt: Antippen der kleinen Zeile führt zu seinem Schritt
  const nextTimer = timersApi.timers.filter((x) => timersApi.leftOf(x) > 0).sort((a, b) => a.end - b.end)[0];
  const timerAt = nextTimer?.recipe ? (results ?? []).findIndex((r) => r.name === nextTimer.recipe) : -1;

  const cuisineName = CUISINES.find((c) => c.key === cuisine)?.label ?? '';
  const timeName = TIMES.find((t) => t.v === maxMinutes)?.l ?? '';

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[s.headerWrap, { paddingHorizontal: lay.pad }]}>
          <View style={CENTER}>
          <View style={compactHead ? s.headRow : undefined}>
          <View style={[s.tocBar, compactHead && { borderBottomWidth: 0 }]}>
            <Pressable
              onPress={() => {
                cancelSearch();
                go(0);
              }}
              onLongPress={() => setSecretOpen(true)}
              delayLongPress={1200}
              hitSlop={8}
              style={s.tocBtn}
              accessibilityRole="button"
              accessibilityLabel="Vicky’s Resteküche, zum Anfang"
            >
              <View style={s.logo}>
                <Text style={s.logoScript}>Vicky’s</Text>
                <View style={s.logoRow}>
                  <View style={s.logoRule} />
                  <Text style={s.logoCaps}>RESTEKÜCHE</Text>
                  <View style={s.logoRule} />
                </View>
              </View>
            </Pressable>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
              <Hov onPress={() => setBookVisible(true)} style={[s.tocBtn, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} hoverStyle={{ opacity: 0.65 }} hitSlop={8} accessibilityRole="button" accessibilityLabel="Unser Kochbuch">
                <Heart size={17} on={cookbook.some((b) => b.fav)} />
                <Text style={[s.tocLabel, { color: C.red }]}>{lay.width < 360 ? 'Kochbuch' : 'Unser Kochbuch'}</Text>
              </Hov>

              {Platform.OS !== 'web' && (
                <Pressable onPress={() => setSettingsOpen(true)} style={[s.tocBtn, { alignItems: 'flex-end' }]} accessibilityLabel="Einstellungen" hitSlop={8}>
                  <Text style={s.tocLabel}>Einstellungen</Text>
                </Pressable>
              )}
            </View>
          </View>
          <View style={[s.steps, compactHead && { flex: 1, borderBottomWidth: 0 }]} onLayout={(e) => setStepsW(e.nativeEvent.layout.width)}>
            {STEPS.map((label, i) => {
              const reachable = i === 0 || pantry.length > 0 || !!input.trim();
              const active = step === i;
              return (
                <Hov
                  key={label}
                  style={s.stepBtn}
                  hoverStyle={{ opacity: 0.7 }}
                  disabled={busy}
                  onPress={() => {
                    if (reachable) {
                      if (input.trim() && !addItems().length) return;
                      return go(i as Step);
                    }
                    setHint(true);
                    go(0);
                    setTimeout(scrollToInput, 350);
                  }}
                  accessibilityState={{ selected: active, disabled: !reachable }}
                >
                  <View style={[s.stepInner, !reachable && { opacity: 0.55 }]}>
                    <Text style={[s.stepRoman, active && s.stepActive]}>{['I', 'II', 'III'][i]}</Text>
                    <Text style={[s.stepLabel, active && s.stepActive]}>{label}</Text>
                  </View>
                </Hov>
              );
            })}
            {stepsW > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  s.stepMark,
                  {
                    width: stepsW / 3,
                    transform: [
                      {
                        translateX: mark.interpolate({
                          inputRange: [0, 2],
                          outputRange: [0, (stepsW * 2) / 3],
                        }),
                      },
                    ],
                  },
                ]}
              />
            )}
          </View>
          </View>
          </View>
        </View>

        <ScrollView ref={scrollRef} onLayout={(e) => setViewH(e.nativeEvent.layout.height)} onContentSizeChange={(_, h) => (contentH.current = h)} onScroll={(e) => (scrollY.current = e.nativeEvent.contentOffset.y)} scrollEventThrottle={32} contentContainerStyle={[s.page, { paddingHorizontal: lay.pad }, !wide && { paddingBottom: 12 }, wide && (step === 1 || step === 2) && { justifyContent: 'center', paddingBottom: 48 }, wide && step === 0 && { paddingBottom: 0 }]} keyboardShouldPersistTaps="handled">
          <Animated.View style={[CENTER, { opacity: fade, transform: [{ translateX: slide }] }]}>
            {step === 0 && (
              <View style={wide ? s.cols : undefined}>
                <View style={wide ? [s.colLeft, { minHeight: colMinH, justifyContent: 'space-between' }] : undefined}>
                {!wide && (
                  <View style={s.heroArt}>
                    <HomeHero h={heroH} />
                  </View>
                )}
                <View onLayout={(e) => setTextH(e.nativeEvent.layout.height)}>
                  <Text style={[s.h1, !wide && { marginTop: 14 }, shortPhone && { fontSize: 54, lineHeight: 52 }, wide && s.h1Wide, wide && !midWide && lay.hs >= 1 && { fontSize: Math.min(132, Math.max(104, Math.round(lay.height * 0.125))), lineHeight: Math.round(Math.min(132, Math.max(104, Math.round(lay.height * 0.125))) * 0.92) }, midWide && { fontSize: 78, lineHeight: 74 }, wide && lay.hs < 1 && { fontSize: Math.round((midWide ? 78 : 96) * Math.max(0.6, lay.hs)), lineHeight: Math.round((midWide ? 74 : 86) * Math.max(0.6, lay.hs)) }]} accessibilityRole="header" accessibilityLabel="Was isst noch da?">
                    {'WAS ISST\nNOCH DA?'}
                  </Text>
                </View>
                {wide && (
                  <View style={[s.heroArt, { alignItems: 'flex-start', marginHorizontal: 0, marginLeft: -6, marginTop: 24 }]}>
                    <HomeHero h={heroWideH} />
                  </View>
                )}
                </View>
                <View style={wide ? [s.colRight, { paddingTop: 0, paddingBottom: 32 }] : undefined} onLayout={(e) => (rightY.current = e.nativeEvent.layout.y)}>

                <View onLayout={(e) => (inputY.current = e.nativeEvent.layout.y)}>
                {!wide ? <View style={{ height: shortPhone ? 18 : 26 }} /> : <Section title="Die letzten Schätze" left={wide} first={wide} />}
                <View style={s.addRow}>
                  <TextInput
                    style={[s.input, { flex: 1, minWidth: 0, width: 10 }, inputFocus && s.inputFocus]}
                    value={input}
                    onChangeText={setInput}
                    onSubmitEditing={addItems}
                    onFocus={() => {
                      setInputFocus(true);
                      setTimeout(scrollToInput, 250);
                    }}
                    onBlur={() => setInputFocus(false)}
                    placeholder="z. B. 2 Eier, Reis, Feta"
                    accessibilityLabel="Rest eintragen"
                    placeholderTextColor={C.mut}
                    returnKeyType="done"
                    submitBehavior="submit"
                    blurOnSubmit={false}
                  />
                  <FridgeCamera pantry={pantry} onAdd={(items) => addList(items)} />
                  <Hov style={s.addBtn} onPress={addItems} accessibilityLabel="Hinzufügen" hoverStyle={{ opacity: 0.82 }}>
                    <Text style={s.addBtnText}>+</Text>
                  </Hov>
                </View>
                <View style={[s.chips, wide && { justifyContent: 'flex-start' }]}>
                  {pantry.length === 0 && <Text style={[s.empty, wide && { textAlign: 'left' }, hint && { color: C.red }]}>{hint ? 'Ohne Reste keine Resteküche. Trag erst einen ein.' : 'Dein Körbchen ist noch leer.'}</Text>}
                  {pantry.map((x, i) => {
                    const key = normalize(x);
                    const a = splitAmount(x);
                    const on = editKey === key;
                    return (
                      <PopIn key={key} style={{ maxWidth: '100%' }}>
                        <View style={[s.chip, flash.includes(x) && s.chipFlash, on && s.chipEditing]}>
                          <Hov
                            style={s.chipBody}
                            onPress={() => setEditKey(on ? null : key)}
                            accessibilityLabel={`${a.name}${a.n != null ? `, ${amountLabel(a)}` : ''}${isSoon(key) ? ', muss bald weg' : ''}. Menge ändern oder als „muss bald weg“ markieren`}
                            accessibilityState={{ expanded: on }}
                            hoverStyle={{ opacity: 0.75 }}
                          >
                            {isSoon(key) && <SoonMark />}
                            <Text style={[s.chipText, flash.includes(x) && { color: C.paper }]} numberOfLines={1}>{a.name}</Text>
                            <View style={[s.qty, a.n == null && s.qtyEmpty]}>
                              <Text style={[s.qtyText, a.n == null && s.qtyTextEmpty]}>{a.n != null ? amountLabel(a) : 'Menge?'}</Text>
                            </View>
                          </Hov>
                          <Hov
                            style={s.chipXBtn}
                            onPress={() => {
                              offerUndo([{ entry: x, index: i }]);
                              if (on) setEditKey(null);
                              setPantry(pantry.filter((_, j) => j !== i));
                            }}
                            accessibilityLabel={`${a.name} entfernen`}
                            hoverStyle={{ backgroundColor: C.shadow }}
                          >
                            <Text style={s.chipX}>×</Text>
                          </Hov>
                        </View>
                      </PopIn>
                    );
                  })}
                </View>
                {(() => {
                  const entry = editKey ? pantry.find((y) => normalize(y) === editKey) : undefined;
                  return entry ? (
                    <View onLayout={(e) => { editorBox.current = e.nativeEvent.layout.y + e.nativeEvent.layout.height; showEditor(); }}>
                    <AmountEditor key={editKey!} entry={entry} lastUnit={usual[editKey!]?.unit} onChange={(e) => setAmount(editKey!, e)} onDone={() => setEditKey(null)} wide={wide} soon={isSoon(editKey!)} age={ageOf(editKey!)} onSoon={() => toggleSoon(editKey!)} />
                    </View>
                  ) : null;
                })()}
                {pantry.length > 0 && !editKey && !soonEntries.length && (
                  <Text style={[s.empty, { marginTop: 8, fontSize: 13 }, wide && { textAlign: 'left' }]}>Tipp einen Rest an: Menge oder „muss bald weg“.</Text>
                )}
                <UsualChips usual={usual} pantry={pantry} onAdd={addUsual} onForget={(k) => setUsual((u) => { const n = { ...u }; delete n[k]; return n; })} wide={wide} max={wide ? 12 : 6} />
                <View accessibilityLiveRegion="polite">
                  {flash.length > 0 && <Text style={[s.empty, s.say, wide && { textAlign: 'left' }]}>Schon im Körbchen: {flash.join(', ')}.</Text>}
                  {ask && <Text style={[s.empty, s.say, wide && { textAlign: 'left' }]}>Was denn genau? Schreib die Zutat dazu, z. B. 3 Eier.</Text>}
                </View>
                {back.length > 0 && (
                  <Hov onPress={putBack} style={[s.linkBtn, { alignSelf: wide ? 'flex-start' : 'center' }, wide && { marginLeft: -6 }]} hoverStyle={{ opacity: 0.6 }}>
                    <Text style={s.link}>
                      {back.length === 1 ? `${splitAmount(back[0].entry).name} zurücklegen` : pantry.length === 0 ? 'Rückgängig' : `${back.length} Reste zurücklegen`}
                    </Text>
                  </Hov>
                )}
                {pantry.length > 0 && (
                  <Hov onPress={clearAll} style={[s.linkBtn, { alignSelf: wide ? 'flex-start' : 'center' }, wide && { marginLeft: -6 }]} hitSlop={8} hoverStyle={{ opacity: 0.6 }}>
                    <Text style={wide ? s.link : s.toolsLink}>Körbchen leeren</Text>
                  </Hov>
                )}
                </View>
                {wide ? (
                <View style={[s.persons, lay.hs < 0.8 && { marginTop: 10 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.basicsTitle}>WER ISST MIT?</Text>
                      <Text style={s.basicsList}>{persons === 1 ? 'Nur für mich.' : `Für uns ${['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'][persons]}.`}</Text>
                    </View>
                    <Hov hoverStyle={s.roundHover}
                      style={[s.stepper, persons <= 1 && { opacity: 0.35 }]}
                      disabled={persons <= 1}
                      onPress={() => setPersons((n) => Math.max(1, n - 1))}
                      accessibilityLabel="Eine Person weniger"
                      hitSlop={6}
                    >
                      <Text style={s.stepperText}>−</Text>
                    </Hov>
                    <Text style={s.personsNo} accessibilityLabel={`${persons} Personen`}>
                      {persons}
                    </Text>
                    <Hov hoverStyle={s.roundHover}
                      style={[s.stepper, persons >= 8 && { opacity: 0.35 }]}
                      disabled={persons >= 8}
                      onPress={() => setPersons((n) => Math.min(8, n + 1))}
                      accessibilityLabel="Eine Person mehr"
                      hitSlop={6}
                    >
                      <Text style={s.stepperText}>+</Text>
                    </Hov>
                  </View>
                ) : null}
                {wide ? (
                  <>
                    <Basics items={basics} onChange={setBasics} onOpen={showEnd} tight={lay.hs < 0.8} />
                    <Tools items={tools} onChange={setTools} onOpen={showEnd} />
                  </>
                ) : null}
                </View>
              </View>
            )}

            {step === 1 && (
              <>
                <Section first title="Wonach ist dir heute?" big />
                <View style={[s.list, wide && s.listWide]}>
                  {CUISINES.map((c) => (
                    <Row
                      key={c.key}
                      onPress={() => {
                        setCuisine(c.key);
                        soon(() => go(2));
                      }}
                      arrow={cuisine === c.key ? '●' : '→'}
                      title={c.label}
                      icon={c.key}
                      active={cuisine === c.key}
                      w={wide ? '48%' : undefined}
                    />
                  ))}
                </View>
              </>
            )}

            {step === 2 && (
              <>
                <Section first title="Wie eilig hat’s der Hunger?" big />
                <Text style={s.note}>
                  {`${pantry.length} ${pantry.length === 1 ? 'Zutat' : 'Zutaten'} · ${cuisineName}`}
                </Text>
                <View style={[s.list, wide && s.listWide, wide && { borderTopWidth: 0 }]}>
                  {TIMES.map((t) => (
                    <Row
                      key={t.l}
                      onPress={() => {
                        if (busy) return;
                        setMaxMinutes(t.v);
                        // gleiche Wahl wie eben: die alten Vorschläge zeigen statt neu zu fragen
                        if (results?.length && lastQuery.current === queryKey(t.v)) return soon(() => go(3));
                        soon(() => findRecipes(t.v));
                      }}
                      arrow="→"
                      title={t.l}
                      sub={t.d}
                      icon={`zeit${t.v}` as 'zeit20'}
                      active={maxMinutes === t.v}
                      w={wide ? '31.5%' : undefined}
                      card={wide}
                    />
                  ))}
                </View>
                {wide && (
                  <View style={s.basketNote}>
                    <Heart size={16} on />
                    <Text style={s.basketNoteText}>
                      Im Körbchen: {pantry.map((x) => (isSoon(normalize(x)) ? `${x} (muss bald weg)` : x)).join(', ')}
                    </Text>
                  </View>
                )}
              </>
            )}

            {step === 3 && (
              <>
                {!(lay.height < (busy ? 700 : 780) && wide) && !(busy && lay.height < 700) && !shortPhone && <Section first title="Heute gibt’s …" big />}
                <View style={s.metaBar}>
                  <Text style={s.metaCell}>
                    {persons} {persons === 1 ? 'Person' : 'Personen'}
                  </Text>
                  <View style={s.tocDivider} />
                  <Text style={s.metaCell}>{cuisineName}</Text>
                  <View style={s.tocDivider} />
                  <Text style={s.metaCell}>{timeName}</Text>
                </View>
                {busy && (
                  <View style={{ alignItems: 'center', marginTop: lay.height < 700 ? 14 : 28, gap: 12 }}>
                    <Image source={{ uri: cuttingUri }} style={{ width: sceneW, height: Math.round(sceneW / CUTTING_RATIO) }} resizeMode="contain" accessibilityLabel="Zeichnung: Vicky schneidet am Tresen eine Möhre in Scheiben" />
                    <LoadingLine items={[...soonEntries, ...pantry.filter((x) => !soonEntries.includes(x))]} />
                  </View>
                )}
                {!busy && (
                  <View style={[s.searchRow, wide && { maxWidth: 560, alignSelf: 'center', width: '100%' }]}>
                    <TextInput
                      style={[s.input, s.searchInput, { flex: 1 }]}
                      value={query}
                      onChangeText={setQuery}
                      onSubmitEditing={() => query.trim() && findRecipes(maxMinutes < 0 ? 0 : maxMinutes, query.trim())}
                      placeholder={lay.width < 500 ? 'Wunschgericht? z. B. Carbonara' : 'Ein bestimmtes Gericht im Sinn? z. B. Carbonara'}
                      placeholderTextColor={C.mut}
                      returnKeyType="search"
                      submitBehavior="submit"
                    blurOnSubmit={false}
                      accessibilityLabel="Nach einem Rezept suchen"
                    />
                    <Hov
                      style={[s.addBtn, !query.trim() && s.addBtnOff]}
                      disabled={!query.trim()}
                      onPress={() => findRecipes(maxMinutes < 0 ? 0 : maxMinutes, query.trim())}
                      accessibilityLabel="Rezept suchen"
                      hoverStyle={{ opacity: 0.82 }}
                    >
                      <Svg width={20} height={20} viewBox="0 0 20 20">
                        <Circle cx="8.5" cy="8.5" r="5.5" stroke={query.trim() ? C.paper : C.ink} strokeWidth={2} fill="none" />
                        <Path d="M12.6 12.6 L17 17" stroke={query.trim() ? C.paper : C.ink} strokeWidth={2.2} strokeLinecap="round" />
                      </Svg>
                    </Hov>
                  </View>
                )}
                {!busy && !!wish && (
                  <View style={[s.wishRow]}>
                    <Text style={s.wishText}>Gesucht: „{wish}“</Text>
                    <Hov onPress={() => { setQuery(''); findRecipes(maxMinutes < 0 ? 0 : maxMinutes); }} hitSlop={8} hoverStyle={{ opacity: 0.6 }}>
                      <Text style={s.link}>Wieder Ideen aus meinen Resten</Text>
                    </Hov>
                  </View>
                )}
                {!busy && !!note && <Text style={[s.note, { marginTop: 12 }]}>{note}</Text>}
                {!busy && results?.length === 0 && (
                  <View style={{ alignItems: 'center', marginTop: 16, gap: 10 }}>
                    <PlateIllustration />
                    <Text style={s.emptyTitle}>Hier fällt uns gerade nichts ein.</Text>
                    <Text style={s.empty}>{wish ? 'Such nach einem anderen Gericht oder schau, was deine Reste hergeben.' : 'Probier eine andere Küche oder ergänz noch ein, zwei Zutaten.'}</Text>
                    {!wish && (
                      <Hov onPress={() => go(1)} style={[s.linkBtn, { alignSelf: 'center' }]} hoverStyle={{ opacity: 0.6 }}>
                        <Text style={s.link}>Andere Küche wählen</Text>
                      </Hov>
                    )}
                  </View>
                )}
                {!busy && !!results?.length && (
                  <>
                    <View style={[s.grid, { columnGap: tileGap, rowGap: wide ? 36 : cols === 1 ? 0 : 22 }]}>
                      {results.map((r, i) => (
                        <FadeIn key={r.name + i} delay={i * 110} dy={22}>
                          <DishTile
                            r={r}
                            n={i + 1}
                            w={cols === 2 && nRes % 2 === 1 && i === nRes - 1 && !wide ? tileW * 2 + tileGap : tileW}
                            artH={Math.min(artH, Math.round(tileW * 0.75))}
                            row={cols === 1}
                            wanted={cuisine === 'alle' || wish ? '' : cuisineName}
                            limit={wish ? 0 : maxMinutes}
                            onPress={() => {
                              // anderes Rezept als zuletzt: der Kochmodus beginnt wieder vorn
                              if (lastOpen.current !== r.name) setCookPage(0);
                              lastOpen.current = r.name;
                              setBookOpen(null);
                              setOpen(i);
                            }}
                          />
                        </FadeIn>
                      ))}
                    </View>
                  </>
                )}
              </>
            )}
          </Animated.View>
        </ScrollView>

        {open == null && !!nextTimer && (
          <View style={s.pillRow}>
            <TimerPill
              t={timersApi}
              onPress={
                timerAt >= 0
                  ? () => {
                      lastOpen.current = results![timerAt].name;
                      setCookPage(nextTimer.step);
                      setBookOpen(null);
                      setOpen(timerAt);
                      setCooking(true);
                    }
                  : undefined
              }
            />
          </View>
        )}
        <View style={[s.footer, { paddingHorizontal: lay.pad }]}>
          <View style={[CENTER, s.footerInner, { borderTopWidth: HAIRLINE, borderColor: C.line }, compactHead && { minHeight: 62, paddingTop: 4 }]}>
          {step > 0 ? (
            <Hov
              onPress={() => {
                cancelSearch();
                go((step === 3 ? 2 : step - 1) as Step);
              }}
              style={s.backBtn}
              hitSlop={8}
              hoverStyle={{ opacity: 0.6 }}
            >
              <Text style={s.link}>{busy ? 'Abbrechen' : 'Zurück'}</Text>
            </Hov>
          ) : step === 0 && !wide ? (
            <Hov onPress={() => setSheetOpen(true)} style={s.optBtn} hoverStyle={{ opacity: 0.65 }} hitSlop={8} accessibilityRole="button" accessibilityLabel="Optionen: Personen, Vorratsschränkchen und Küchenhelfer">
              <OptionsIcon size={20} />
              <Text style={s.link}>Optionen</Text>
            </Hov>
          ) : step === 0 && !canGo ? (
            <Text style={[s.footHint, { flexShrink: 1, textAlign: 'right', marginRight: 16, flex: 1 }]}>Leg erst einen Rest ins Körbchen</Text>
          ) : (
            <View />
          )}
          {step === 0 && (
            <Hov hoverStyle={canGo ? s.btnHover : { backgroundColor: C.blush }} pressStyle={canGo ? BTN.pressed : undefined}
              style={[s.nextBtn, !canGo && BTN.off]}
              onPress={() => {
                const next = input.trim() ? addItems() : pantry;
                if (next.length) return go(1);
                setHint(true);
                scrollToInput();
              }}
            >
              <View style={[BTN.frame, !canGo && { borderColor: 'transparent' }]} pointerEvents="none" />
              <Text style={[s.primaryText, !canGo && { color: C.red }]}>Weiter →</Text>
            </Hov>
          )}
          {(step === 1 || step === 2) && !busy && !!results?.length && lastQuery.current === queryKey(maxMinutes) && (
            <Hov style={BTN.ghost} onPress={() => go(3)} hoverStyle={{ backgroundColor: C.blush }} accessibilityRole="button">
              <Text style={BTN.ghostText}>Zu den Vorschlägen →</Text>
            </Hov>
          )}
          {step === 3 && !busy && (
            <Hov style={s.nextBtn} onPress={() => findRecipes(maxMinutes < 0 ? 0 : maxMinutes, '', true)} hoverStyle={s.btnHover} pressStyle={BTN.pressed}>
              <View style={BTN.frame} pointerEvents="none" />
              <Text style={s.primaryText}>Andere Ideen</Text>
            </Hov>
          )}
          </View>
        </View>
      </KeyboardAvoidingView>

      {open == null && <AlarmCard t={timersApi} />}
      {!wide && (
        <Sheet visible={sheetOpen} onClose={() => setSheetOpen(false)} persons={persons} setPersons={setPersons} basics={basics} setBasics={setBasics} tools={tools} setTools={setTools} />
      )}

      <RecipeDetail
        r={bookOpen ?? (open != null ? (results?.[open] ?? null) : null)}
        n={bookOpen ? Math.max(1, cookbook.findIndex((b) => b.name === bookOpen.name) + 1) : (open ?? 0) + 1}
        persons={persons}
        onClose={() => {
          setCooking(false);
          setOpen(null);
          setBookOpen(null);
        }}
        entry={(() => {
          const cur = bookOpen ?? (open != null ? results?.[open] : null);
          return cur ? findEntry(cookbook, cur.name) : undefined;
        })()}
        onFav={(r) => setCookbook((b) => toggleFav(b, r))}
        onRate={(r, n) => setCookbook((b) => rateDish(b, r, n))}
        onEnd={(r) => {
          // fertig gekocht: die Wecker dieses Rezepts haben ausgedient
          timersApi.timers.filter((x) => x.recipe === r.name).forEach((x) => timersApi.remove(x.id));
          // dasselbe Gericht am selben Tag noch einmal bis zum Ende geblättert: nicht doppelt zählen
          const today = new Date().toDateString();
          const again = !!findEntry(cookbook, r.name)?.cooked.some((t) => new Date(t).toDateString() === today);
          const n = again ? 0 : r.used.length;
          if (!again) {
            setCookbook((b) => markCooked(b, r));
            setRescued((x) => x + n);
          }
          // ab und zu wartet eine Nachricht aus dem Geheimfach
          const secret = secrets.length && Math.random() < 0.5 ? secrets[secretsShown % secrets.length] : '';
          if (secret) setSecretsShown((x) => x + 1);
          setFinale({ n, secret });
        }}
        finale={finale}
        rescued={rescued}
        t={timersApi}
        cooking={cooking}
        setCooking={setCooking}
        cookPage={cookPage}
        onPage={setCookPage}
      />

      <BookPage
        visible={bookVisible}
        book={cookbook}
        rescued={rescued}
        onClose={() => setBookVisible(false)}
        onChange={setCookbook}
        onOpen={(r) => {
          setBookVisible(false);
          if (lastOpen.current !== r.name) setCookPage(0);
          lastOpen.current = r.name;
          setCooking(false);
          setOpen(null);
          setBookOpen(r);
        }}
      />
      <SecretBox visible={secretOpen} secrets={secrets} onChange={setSecrets} onClose={() => setSecretOpen(false)} />

      <Settings
        visible={settingsOpen}
        apiKey={apiKey}
        onClose={() => setSettingsOpen(false)}
        onSave={async (k) => {
          await saveApiKey(k);
          setApiKey(k);
          setSettingsOpen(false);
        }}
      />
    </SafeAreaView>
  );
}

/** Titelbild der Startseite: die Köchin in einem Rundbogen, wie eine Vignette im Kochbuch. */
// Sprüche der Köchin mit Gewicht: nur fünf, ungefähr gleich oft;
// „Entscheid du…“ etwas seltener
const SAY_LIST: [string, number][] = [
  ['Bom dia', 5], ['Tudo bem?', 5], ['So…', 5], ['Mein Freund!', 5], ['Entscheid du…', 3],
];
const SAYINGS = SAY_LIST.map((x) => x[0]);
const SAY_WEIGHT = SAY_LIST.map((x) => x[1]);
/** Zufälliger Spruch, nie zweimal derselbe hintereinander. */
function pickSaying(prev: number | null) {
  const total = SAY_WEIGHT.reduce((a, w, i) => a + (i === prev ? 0 : w), 0);
  let r = Math.random() * total;
  for (let i = 0; i < SAYINGS.length; i++) {
    if (i === prev) continue;
    r -= SAY_WEIGHT[i];
    if (r < 0) return i;
  }
  return prev === 0 ? 1 : 0;
}

// Sprechblase als rote "Kartusche": volle Tomatenrot-Pille, rosa Versatz, geschwungener Zipfel unten links
function Bubble({ text, size }: { text: string; size: number }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const H = box ? box.h : 0;
  const W = box ? box.w : 0;
  const r = H / 2;
  const a = r, b = r + 12, tx = r - 7, ty = H + 10;
  const d = `M${r} 0 H${W - r} A${r} ${r} 0 0 1 ${W - r} ${H} H${b} C${b - 3} ${H + 5} ${tx + 5} ${ty - 1} ${tx} ${ty} C${a + 1} ${H + 5.5} ${a + 1} ${H + 2} ${a} ${H} A${r} ${r} 0 0 1 ${r} 0 Z`;
  return (
    <View accessibilityLiveRegion="polite" style={{ paddingBottom: 13 }}>
      {box && (
        <Svg width={W + 3} height={H + 13} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Path d={d} fill={C.pink} transform="translate(2.5 2.5)" />
          <Path d={d} fill={C.red} />
        </Svg>
      )}
      <View
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setBox({ w: Math.round(width), h: Math.round(height) }); }}
        style={{ paddingHorizontal: 13, paddingVertical: 5, minHeight: Math.round(1.05 * size + 10), justifyContent: 'center', opacity: box ? 1 : 0 }}
      >
        <Text style={[s.bubbleText, { fontSize: size, lineHeight: Math.round(size * 1.05) }]}>{text}</Text>
      </View>
    </View>
  );
}

function HomeHero({ h }: { h: number }) {
  const [say, setSay] = useState<number | null>(null);
  const lastSay = useRef<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pop = useRef(new Animated.Value(0)).current; // Sprechblase: 0 weg, 1 da
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const talk = () => {
    const show = () => {
      const i = pickSaying(lastSay.current);
      lastSay.current = i;
      setSay(i);
      pop.setValue(0);
      Animated.spring(pop, { toValue: 1, friction: 6, tension: 90, useNativeDriver: ND }).start();
    };
    if (timer.current) clearTimeout(timer.current);
    // läuft schon ein Spruch, blendet er erst kurz aus
    if (say != null) Animated.timing(pop, { toValue: 0, duration: 140, easing: Easing.in(Easing.quad), useNativeDriver: ND }).start(show);
    else show();
    timer.current = setTimeout(() => {
      Animated.timing(pop, { toValue: 0, duration: 320, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start(({ finished }) => finished && setSay(null));
    }, 2600);
  };
  const w = Math.round(h * VICKY_RATIO); // Seitenverhältnis des Bilds
  const H = h;
  return (
    <HoverShift rotate={-1} scale={1.02}>
      <Pressable onPress={talk} style={{ width: w, height: H }} accessibilityRole="button" accessibilityLabel="Köchin, antippen für einen Spruch">
        <VickyScene width={w} talking={say != null} says={say != null ? SAYINGS[say] : undefined} />
        {say != null && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute', left: Math.round(w * 0.635), bottom: Math.round(H * 0.69), width: 240, alignItems: 'flex-start',
              opacity: pop.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
              transformOrigin: 'left bottom',
              transform: [{ translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }, { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }],
            }}
          >
            <Bubble text={SAYINGS[say]} size={Math.max(15, Math.round(h * 0.09))} />
          </Animated.View>
        )}
      </Pressable>
    </HoverShift>
  );
}

function Section({ n, title, big, first, left }: { n?: string; title: string; big?: boolean; first?: boolean; left?: boolean }) {
  const { width, height } = useWindowDimensions();
  const k = Math.max(0.72, fitScale(width, height));
  return (
    <View style={[s.sectionWrap, first && s.sectionFirst, k < 1 && { marginTop: first ? 14 * k : 30 * k, paddingTop: first ? 4 : 16 * k }, left && { alignItems: 'flex-start' }]}>
      {!!n && <Text style={[s.part, left && { textAlign: 'left' }]}>{n}</Text>}
      <Text
        accessibilityRole="header"
        aria-level={2}
        style={[s.section, BALANCE, left && { textAlign: 'left' }, big && s.sectionBig, big && width < 860 && { fontSize: 36, lineHeight: 38 }, k < 1 && { fontSize: Math.round((big ? 42 : 34) * k), lineHeight: Math.round((big ? 44 : 36) * k) }]}
      >
        {title.toUpperCase()}
      </Text>
      {big && (
        <View style={{ marginTop: 8 }}>
          <Flourish />
        </View>
      )}
    </View>
  );
}

/** Zeile im Inhaltsverzeichnis-Stil; mit Maus wird sie rot, rückt ein und der Pfeil wandert. */
function Row({ onPress, title, sub, arrow, active, icon, w, card }: { onPress: () => void; title: string; sub?: string; arrow: string; active?: boolean; icon?: Parameters<typeof Vignette>[0]['id']; w?: `${number}%`; card?: boolean }) {
  const hv = useHover();
  const [h, setH] = useState(false);
  const { width: winW, height: winH } = useWindowDimensions();
  const k = fitScale(winW, winH);
  if (card)
    return (
      <Hov
        onPress={onPress}
        onHoverIn={() => {
          setH(true);
          hv.onHoverIn();
        }}
        onHoverOut={() => {
          setH(false);
          hv.onHoverOut();
        }}
        style={[s.card, { width: w }, k < 1 && { paddingTop: 28 * k, paddingBottom: 24 * k }, active && { borderColor: C.red }]}
        hoverStyle={{ backgroundColor: C.blush }}
        accessibilityState={{ selected: !!active }}
      >
        <Animated.View
          style={{
            transform: [
              { translateY: hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, -6] }) },
              { rotate: hv.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-4deg'] }) },
              { scale: hv.v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
            ],
          }}
        >
          {!!icon && <Vignette id={icon} size={Math.round(200 * k)} />}
        </Animated.View>
        <Text style={[s.cardTitle, winW < 1100 && { fontSize: 30, lineHeight: 34 }, k < 0.8 && { marginTop: 6 }, (active || h) && { color: C.red }]} numberOfLines={1}>
          {title.toUpperCase()}
        </Text>
        {!!sub && <Text style={[s.listSub, { textAlign: 'center' }]}>{sub}</Text>}
        {k >= 0.8 && <Animated.Text style={[s.tileOpen, { marginTop: 14, transform: [{ translateX: hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) }] }]}>Auswählen →</Animated.Text>}
      </Hov>
    );
  const shift = (px: number) => ({ transform: [{ translateX: hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, px] }) }] });
  return (
    <Hov
      onPress={onPress}
      onHoverIn={() => {
        setH(true);
        hv.onHoverIn();
      }}
      onHoverOut={() => {
        setH(false);
        hv.onHoverOut();
      }}
      style={[s.listRow, w && { width: w, paddingHorizontal: 8, minHeight: Math.max(54, Math.round(84 * k)) }, !w && winH < 1000 && { minHeight: 54, paddingVertical: 4 }]}
      hoverStyle={{ backgroundColor: C.blush }}
      accessibilityState={{ selected: !!active }}
    >
      {!!icon && (
        <Animated.View
          style={{
            marginRight: 12,
            transform: [
              { rotate: hv.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-6deg'] }) },
              { scale: hv.v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) },
            ],
          }}
        >
          <Vignette id={icon} size={w ? Math.max(44, Math.round(72 * k)) : winH < 1000 ? 46 : 56} />
        </Animated.View>
      )}
      <Animated.View style={[{ flex: 1 }, shift(10)]}>
        <Text style={[s.listTitle, !w && winH < 1000 && { fontSize: 29, lineHeight: 33 }, winW < 360 && { fontSize: 26, lineHeight: 30 }, k < 0.85 && { fontSize: 28, lineHeight: 32 }, (active || h) && { color: C.red }]}>{title.toUpperCase()}</Text>
        {!!sub && <Text style={s.listSub}>{sub}</Text>}
      </Animated.View>
      <Animated.Text style={[s.listArrow, shift(-4)]}>{arrow}</Animated.Text>
    </Hov>
  );
}

const LOADING_LINES = [
  'Die Reste werden gerade überredet …',
  'Der Kochlöffel wird gesucht …',
  'Wir blättern im Rezeptbuch …',
  'Gleich riecht es hier gut …',
  'Noch kurz abschmecken …',
];

/** Wechselnder, freundlicher Satz während des Ladens. */
function LoadingLine({ items }: { items: string[] }) {
  const [i, setI] = useState(0);
  const a = items[0];
  const b = items[1];
  const lines = [
    a && b ? `Heute im Topf: ${a} und ${b} …` : a ? `Heute im Topf: ${a} …` : LOADING_LINES[0],
    ...LOADING_LINES,
    items.length > 2 ? `Auch mit dabei: ${items[items.length - 1]} …` : 'Noch eine Prise Liebe dazu …',
  ];
  useEffect(() => {
    const t = setInterval(() => setI((x) => x + 1), 2600);
    return () => clearInterval(t);
  }, []);
  return (
    <>
      <Text role="status" style={SR_ONLY}>
        Ich suche Rezepte für dich …
      </Text>
      <WaveLine key={i} text={lines[i % lines.length]} />
    </>
  );
}

/** Ladespruch, der Buchstabe für Buchstabe auftaucht und dann sanft wie eine Welle wogt. */
function WaveLine({ text }: { text: string }) {
  const enter = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const still = reduceMotion();
  useEffect(() => {
    if (still) return;
    Animated.timing(enter, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start();
    const loop = Animated.loop(Animated.timing(wave, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: ND }));
    loop.start();
    return () => loop.stop();
  }, [enter, wave, still]);
  if (still) return <Text style={s.loadingLine}>{text}</Text>;
  const chars = [...text];
  const n = chars.length;
  const steps = Array.from({ length: 13 }, (_, k) => k / 12);
  let idx = 0;
  return (
    <View style={s.waveWrap} aria-hidden>
      {text.split(' ').map((word, wi) => (
        <View key={wi} style={{ flexDirection: 'row' }}>
          {[...word].map((ch) => {
            const i = idx++;
            const phase = i * 0.055;
            const start = (i / n) * 0.65;
            const ty = wave.interpolate({ inputRange: steps, outputRange: steps.map((t) => -3.2 * Math.sin(2 * Math.PI * (t - phase))) });
            const rise = enter.interpolate({ inputRange: [start, start + 0.35], outputRange: [14, 0], extrapolate: 'clamp' });
            const op = enter.interpolate({ inputRange: [start, start + 0.3], outputRange: [0, 1], extrapolate: 'clamp' });
            return (
              <Animated.Text key={i} style={[s.loadingLine, { paddingHorizontal: 0, opacity: op, transform: [{ translateY: Animated.add(ty, rise) }] }]}>
                {ch}
              </Animated.Text>
            );
          })}
          {(idx++, null)}
          <Text style={[s.loadingLine, { paddingHorizontal: 0 }]}> </Text>
        </View>
      ))}
    </View>
  );
}

/** Grundausstattung: was immer im Haus ist. Eingeklappt nur eine Zeile, aufgeklappt bearbeitbar. */
/**
 * Küchenhelfer: bewusst leiser als das Vorratsschränkchen, nur eine kleine kursive Zeile.
 * Aufgeklappt gibt es Kärtchen zum An- und Abwählen und ein kleines Feld für Eigenes.
 */
function Tools({ items, onChange, onOpen, bare, big }: { items: string[]; onChange: (x: string[]) => void; onOpen?: () => void; bare?: boolean; big?: boolean }) {
  const [editing, setEditing] = useState(!!bare);
  const [text, setText] = useState('');
  const has = (x: string) => items.some((y) => y.toLowerCase() === x.toLowerCase());
  const toggle = (x: string) => onChange(has(x) ? items.filter((y) => y.toLowerCase() !== x.toLowerCase()) : [...items, x]);
  const own = items.filter((x) => !TOOLS.some((y) => y.toLowerCase() === x.toLowerCase()));
  function add() {
    const parts = text.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
    setText('');
    const next = [...items];
    for (const x of parts) if (!next.some((y) => y.toLowerCase() === x.toLowerCase())) next.push(x);
    onChange(next);
  }
  return (
    <View style={bare ? undefined : big ? [s.basics, { marginTop: 0 }] : s.tools}>
      {!bare && (
      <Pressable
        onPress={() => {
          if (editing && text.trim()) add();
          if (!editing) onOpen?.();
          setEditing((e) => !e);
        }}
        style={s.toolsHead} accessibilityRole="button" accessibilityState={{ expanded: editing }} hitSlop={6}>
        {big ? (
          <View style={{ flex: 1 }}>
            <Text style={s.basicsTitle}>MEINE KÜCHENHELFER</Text>
            {!editing && <Text style={s.basicsList} numberOfLines={2}>{items.length ? items.join(', ') : 'Nur Messer und Brett.'}</Text>}
          </View>
        ) : (
          <Text style={s.toolsLine} numberOfLines={editing ? undefined : 1}>
            <Text style={s.toolsLabel}>Meine Küchenhelfer: </Text>
            {items.length ? items.join(', ') : 'nur Messer und Brett'}
          </Text>
        )}
        <Text style={big ? s.link : s.toolsLink}>{editing ? 'fertig' : 'ändern'}</Text>
      </Pressable>
      )}
      {editing && (
        <>
          <View style={s.toolChips}>
            {[...TOOLS, ...own].map((x) => {
              const on = has(x);
              return (
                <Hov key={x} style={[s.toolChip, on && s.toolChipOn]} onPress={() => toggle(x)} hoverStyle={{ borderColor: C.red }}
                  accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={x}>
                  <Text style={[s.toolChipText, on && s.toolChipTextOn]}>{on ? '✓ ' : ''}{x}</Text>
                </Hov>
              );
            })}
          </View>
          <View style={s.toolsAdd}>
            <TextInput
              style={s.toolsInput}
              value={text}
              onChangeText={setText}
              onSubmitEditing={add}
              placeholder="Noch etwas? z. B. Waffeleisen"
              placeholderTextColor={C.mut}
              returnKeyType="done"
              submitBehavior="submit"
                    blurOnSubmit={false}
              accessibilityLabel="Küchenhelfer ergänzen"
            />
            {!!text.trim() && (
              <Pressable onPress={add} hitSlop={8} accessibilityLabel="Küchenhelfer hinzufügen">
                <Text style={s.toolsLink}>hinzufügen</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
    </View>
  );
}

/**
 * Menge zu einem Rest, kompakt in einer Zeile: − 200 g +. Die passende Einheit ist schon gewählt
 * (Eier in Stück, Hack in g, Milch in ml); nur wer sie ändern will, klappt die Einheiten auf.
 */
/** Kleine rote Sanduhr: dieser Rest muss bald weg. */
function SoonMark({ size = 14, color = C.red }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16" accessibilityElementsHidden importantForAccessibility="no">
      <Path d="M4 2 H12 M4 14 H12 M5 2 Q5 6 8 8 Q11 10 11 14 M11 2 Q11 6 8 8 Q5 10 5 14" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
      <Path d="M6.4 12.8 Q8 10.6 9.6 12.8 Z" fill={color} />
    </Svg>
  );
}

function AmountEditor({ entry, lastUnit, onChange, onDone, wide, soon, age, onSoon }: { entry: string; lastUnit?: string; onChange: (e: string) => void; onDone: () => void; wide: boolean; soon: boolean; age: number; onSoon: () => void }) {
  const a = splitAmount(entry);
  const unit = a.n != null ? a.unit : lastUnit ?? guessUnit(a.name);
  const [units, setUnits] = useState(false);
  // Ohne Menge geöffnet: ein üblicher Wert steht blass als Vorschlag da und gilt erst, wenn sie ihn antippt oder bestätigt.
  const [offer, setOffer] = useState(a.n == null);
  const shown = a.n != null ? a.n : offer ? startValue(unit) : null;
  const faded = a.n == null && shown != null;
  const set = (n: number | null, u = unit) => onChange(joinAmount({ n, unit: u, name: n == null ? plainName(a.name) || a.name : a.name }));
  const label = shown != null ? amountLabel({ n: shown, unit }) : 'ein Rest';
  const list: string[] = (UNITS as readonly string[]).includes(unit) ? [...UNITS] : [...UNITS, unit];
  return (
    <FadeIn dy={4} style={[s.amtBox, !wide && { alignSelf: 'center' }]}>
      <View style={s.amtRow}>
        <Hov hoverStyle={s.roundHover} style={s.amtStep} onPress={() => set(stepAmount(shown, unit, -1))} accessibilityLabel={`Weniger ${a.name}`}>
          <Text style={s.stepperText}>−</Text>
        </Hov>
        <Pressable onPress={() => setUnits((x) => !x)} style={s.amtValueBox} accessibilityRole="button" accessibilityLabel={`${a.name}: ${faded ? `Vorschlag ${label}` : label}. Einheit ändern`} accessibilityState={{ expanded: units }} accessibilityLiveRegion="polite">
          <Text style={[s.amtValue, faded && { opacity: 0.5 }]} numberOfLines={1}>
            {label}
          </Text>
          <Text style={s.amtCaret}>{units ? '▴' : '▾'}</Text>
        </Pressable>
        <Hov hoverStyle={s.roundHover} style={s.amtStep} onPress={() => set(stepAmount(shown, unit, 1))} accessibilityLabel={`Mehr ${a.name}`}>
          <Text style={s.stepperText}>+</Text>
        </Hov>
        <Hov
          onPress={() => {
            if (faded) set(shown);
            onDone();
          }}
          accessibilityLabel={faded ? `${label} übernehmen` : 'Menge fertig'}
          style={s.amtDone}
          hoverStyle={{ opacity: 0.6 }}
        >
          <Text style={s.toolsLink}>{faded ? 'passt' : 'fertig'}</Text>
        </Hov>
      </View>
      <Hov
        onPress={onSoon}
        style={s.soonRow}
        hoverStyle={{ backgroundColor: C.blush }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: soon }}
        accessibilityLabel={`${a.name} muss bald weg`}
      >
        <View style={[s.soonBox, soon && { backgroundColor: C.red, borderColor: C.red }]}>{soon && <Text style={s.soonTick}>✓</Text>}</View>
        <SoonMark />
        <Text style={[s.soonText, soon && { color: C.red }]}>Muss bald weg</Text>
        {age >= 1 && <Text style={s.soonAge}>{age === 1 ? 'seit gestern da' : `seit ${age} Tagen da`}</Text>}
      </Hov>
      {units && (
        <View style={[s.toolChips, { justifyContent: 'center', marginTop: 4, marginBottom: 4 }]}>
          {list.map((u) => {
            const on = a.n != null && u === unit;
            return (
              <Hov key={u} style={[s.toolChip, s.unitChip, on && s.unitChipOn]} hoverStyle={{ borderColor: C.red }}
                onPress={() => {
                  set(convertAmount(shown, unit, u), u);
                  setUnits(false);
                }}
                accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={u}>
                <Text style={[s.toolChipText, on && { color: C.paper }]}>{u}</Text>
              </Hov>
            );
          })}
          <Hov style={[s.toolChip, s.unitChip, shown == null && s.unitChipOn]} hoverStyle={{ borderColor: C.red }}
            onPress={() => {
              setOffer(false);
              if (a.n != null) set(null);
              setUnits(false);
              onDone();
            }}
            accessibilityRole="radio" accessibilityState={{ checked: shown == null }}>
            <Text style={[s.toolChipText, shown == null && { color: C.paper }]}>nur ein Rest</Text>
          </Hov>
        </View>
      )}
    </FadeIn>
  );
}

/**
 * Was schon öfter im Körbchen lag, zum schnellen Antippen (wie die Küchenhelfer).
 * „aufräumen“ zeigt ein × an jedem Kärtchen, damit man Einträge vergessen kann.
 */
function UsualChips({ usual, pantry, onAdd, onForget, wide, max = 12 }: { usual: Record<string, UsualItem>; pantry: string[]; onAdd: (key: string) => void; onForget: (key: string) => void; wide: boolean; max?: number }) {
  const [tidy, setTidy] = useState(false);
  const [more, setMore] = useState(false);
  const inBasket = new Set(pantry.map(normalize));
  const list = Object.entries(usual)
    .filter(([k]) => !inBasket.has(k))
    .sort(([, a], [, b]) => b.count - a.count || b.last - a.last)
    .slice(0, 12);
  if (!list.length) return null;
  const shown = more || tidy ? list : list.slice(0, max);
  return (
    <View style={[s.usual, !wide && { alignItems: 'center' }]}>
      <View style={s.toolsHead}>
        <Text style={[s.toolsLine, { flexGrow: 0, flexShrink: 1, flexBasis: 'auto' }]}>
          <Text style={s.toolsLabel}>{tidy ? 'Antippen zum Vergessen' : 'Oft im Körbchen'}</Text>
        </Text>
        <Hov onPress={() => setTidy((t) => !t)} style={s.amtDone} hoverStyle={{ opacity: 0.6 }}>
          <Text style={[s.toolsLink, { color: C.mut }]}>{tidy ? 'fertig' : 'aufräumen'}</Text>
        </Hov>
      </View>
      <View style={[s.toolChips, !wide && { justifyContent: 'center' }]}>
        {shown.map(([k, u]) => (
          <Hov key={k} style={[s.toolChip, tidy && { borderStyle: 'dashed' }]} hoverStyle={{ borderColor: C.red }}
            onPress={() => (tidy ? onForget(k) : onAdd(k))}
            accessibilityLabel={tidy ? `${u.name} vergessen` : `${u.name} ins Körbchen`}>
            <Text style={s.toolChipText}>
              <Text style={{ color: C.red }}>{tidy ? '× ' : '+ '}</Text>
              {u.name}
            </Text>
          </Hov>
        ))}
        {shown.length < list.length && (
          <Hov style={[s.toolChip, { borderStyle: 'dashed' }]} hoverStyle={{ borderColor: C.red }} onPress={() => setMore(true)} accessibilityLabel="Mehr anzeigen">
            <Text style={[s.toolChipText, { color: C.mut }]}>noch {list.length - shown.length} …</Text>
          </Hov>
        )}
      </View>
    </View>
  );
}

/** Optionen-Zeichen: drei Regler, fein gezeichnet wie der Rest der App. */
function OptionsIcon({ size = 17 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      {[5, 10, 15].map((y, i) => (
        <Path key={y} d={`M3 ${y} H17`} stroke={C.red} strokeWidth={1.4} strokeLinecap="round" />
      ))}
      {[[13, 5], [7, 10], [11, 15]].map(([x, y]) => (
        <Circle key={y} cx={x} cy={y} r={2.2} fill={C.bg} stroke={C.red} strokeWidth={1.4} />
      ))}
    </Svg>
  );
}

/** Der Zettel von unten: „Wer isst mit?“, Vorratsschränkchen und Küchenhelfer. */
function Sheet({ visible, onClose, persons, setPersons, basics, setBasics, tools, setTools }: {
  visible: boolean; onClose: () => void;
  persons: number; setPersons: (f: (n: number) => number) => void;
  basics: string[]; setBasics: (x: string[]) => void; tools: string[]; setTools: (x: string[]) => void;
}) {
  const v = useRef(new Animated.Value(0)).current;
  const [shown, setShown] = useState(visible);
  useEffect(() => {
    if (visible) setShown(true);
    Animated.timing(v, { toValue: visible ? 1 : 0, duration: reduceMotion() ? 0 : visible ? 280 : 200, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' }).start(({ finished }) => {
      if (finished && !visible) setShown(false);
    });
  }, [visible]);
  // nach unten wischen schließt den Zettel
  const drag = useRef(new Animated.Value(0)).current;
  const top = useRef(true);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, g) => top.current && g.dy > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.5,
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.8) {
          closeRef.current();
          setTimeout(() => drag.setValue(0), 260);
        } else Animated.spring(drag, { toValue: 0, useNativeDriver: Platform.OS !== 'web', bounciness: 4 }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }).start(),
    }),
  ).current;
  const word = ['', '', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht'][persons];
  // Web/iPhone: die Tastatur schiebt die Seite nicht, also rückt der Zettel selbst über die Tastatur
  const [kb, setKb] = useState({ lift: 0, max: 560 });
  useEffect(() => {
    if (Platform.OS !== 'web' || !shown || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const upd = () => {
      const lift = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
      setKb({ lift, max: Math.max(220, Math.min(560, vv.height - 60)) });
    };
    upd();
    vv.addEventListener('resize', upd);
    vv.addEventListener('scroll', upd);
    return () => {
      vv.removeEventListener('resize', upd);
      vv.removeEventListener('scroll', upd);
    };
  }, [shown]);
  return (
    <Modal visible={shown} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[s.sheetDim, { opacity: v }]}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Zettel schließen" />
      </Animated.View>
      <Animated.View {...pan.panHandlers} style={[s.sheet, kb.lift > 0 && { bottom: kb.lift }, { transform: [{ translateY: Animated.add(v.interpolate({ inputRange: [0, 1], outputRange: [600, 0] }), drag) }] }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <SafeAreaView edges={['bottom']}><ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: kb.max }} scrollEventThrottle={16} onScroll={(e) => (top.current = e.nativeEvent.contentOffset.y <= 0)} contentContainerStyle={{ paddingBottom: 30 }}>
            <Pressable onPress={onClose} style={{ alignItems: 'center', paddingVertical: 10 }} accessibilityLabel="Zettel schließen" hitSlop={8}>
              <View style={s.sheetGrip} />
            </Pressable>
            <Text style={s.sheetKicker}>FÜR HEUTE</Text>
            <Text style={s.sheetTitle}>Optionen</Text>
            <View style={[s.persons, { marginTop: 14 }]}>
              <View style={{ flex: 1 }}>
                <Text style={s.basicsTitle}>WER ISST MIT?</Text>
                <Text style={s.basicsList}>{persons === 1 ? 'Nur für mich.' : `Für uns ${word}.`}</Text>
              </View>
              <Hov hoverStyle={s.roundHover} style={[s.stepper, persons <= 1 && { opacity: 0.35 }]} disabled={persons <= 1} onPress={() => setPersons((n) => Math.max(1, n - 1))} accessibilityLabel="Eine Person weniger" hitSlop={6}>
                <Text style={s.stepperText}>−</Text>
              </Hov>
              <Text style={s.personsNo} accessibilityLabel={`${persons} Personen`}>{persons}</Text>
              <Hov hoverStyle={s.roundHover} style={[s.stepper, persons >= 8 && { opacity: 0.35 }]} disabled={persons >= 8} onPress={() => setPersons((n) => Math.min(8, n + 1))} accessibilityLabel="Eine Person mehr" hitSlop={6}>
                <Text style={s.stepperText}>+</Text>
              </Hov>
            </View>
            <Basics items={basics} onChange={setBasics} tight />
            <Tools items={tools} onChange={setTools} big />
            <Hov onPress={onClose} style={[BTN.ghost, { alignSelf: 'center', marginTop: 18 }]} hoverStyle={{ backgroundColor: C.blush }} accessibilityRole="button">
              <Text style={BTN.ghostText}>Fertig</Text>
            </Hov>
          </ScrollView></SafeAreaView>
        </KeyboardAvoidingView>
      </Animated.View>
    </Modal>
  );
}

function Basics({ items, onChange, onOpen, tight, bare }: { items: string[]; onChange: (x: string[]) => void; onOpen?: () => void; tight?: boolean; bare?: boolean }) {
  const [editing, setEditing] = useState(!!bare);
  const [text, setText] = useState('');
  function add() {
    const parts = text
      .split(/[,;\n]/)
      .map((x) => x.trim())
      .filter(Boolean);
    setText('');
    const next = [...items];
    for (const x of parts) if (!next.some((y) => y.toLowerCase() === x.toLowerCase())) next.push(x);
    onChange(next);
  }
  const isDefault = items.length === BASICS.length && items.every((x, i) => x === BASICS[i]);
  return (
    <View style={bare ? undefined : [s.basics, tight && { marginTop: 12 }]}>
      {!bare && (
      <Pressable
        onPress={() => {
          if (editing && text.trim()) add();
          if (!editing) onOpen?.();
          setEditing((e) => !e);
        }}
        style={s.basicsHead} accessibilityRole="button" accessibilityState={{ expanded: editing }}>
        <View style={{ flex: 1 }}>
          <Text style={s.basicsTitle}>MEIN VORRATSSCHRÄNKCHEN</Text>
          {!editing && (
            <Text style={s.basicsList} numberOfLines={2}>
              {items.length ? `Immer da: ${items.join(', ')}` : 'Was du immer da hast. Gerade nur Wasser.'}
            </Text>
          )}
        </View>
        <Text style={s.link}>{editing ? 'fertig' : 'ändern'}</Text>
      </Pressable>
      )}
      {editing && (
        <>
          <Text style={[s.note, { textAlign: 'left' }]}>Was du sowieso immer da hast, z. B. Nudeln, Reis oder Gewürze. Mit × nimmst du etwas wieder heraus.</Text>
          <View style={[s.chips, { justifyContent: 'flex-start' }]}>
            {items.map((x, i) => (
              <Hov key={x + i} style={s.chipLine} onPress={() => onChange(items.filter((_, j) => j !== i))} accessibilityLabel={`${x} entfernen`} hoverStyle={{ backgroundColor: C.pink, borderColor: C.pink }}>
                <Text style={s.chipText} numberOfLines={1}>
                  {x}
                </Text>
                <Text style={[s.chipX, { color: C.red }]}>×</Text>
              </Hov>
            ))}
          </View>
          <View style={[s.addRow, { marginTop: 10 }]}>
            <TextInput
              style={[s.input, { flex: 1 }]}
              value={text}
              onChangeText={setText}
              onSubmitEditing={add}
              placeholder="z. B. Nudeln, Reis, Paprikapulver"
              accessibilityLabel="Vorrat ergänzen"
              placeholderTextColor={C.mut}
              returnKeyType="done"
              submitBehavior="submit"
                    blurOnSubmit={false}
            />
            <Hov style={s.addBtn} onPress={add} accessibilityLabel="Ins Vorratsschränkchen legen" hoverStyle={{ opacity: 0.82 }}>
              <Text style={s.addBtnText}>+</Text>
            </Hov>
          </View>
          {!isDefault && (
            <Pressable onPress={() => onChange(BASICS)} style={s.linkBtn} hitSlop={8}>
              <Text style={[s.link, { color: C.mut }]}>Zurück zu Salz, Pfeffer & Co.</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

/** Ein Rezeptvorschlag als Zeichnung; Antippen öffnet die Zubereitung. */
function DishTile({ r, n, w: tileW, artH = 999, limit, wanted = '', onPress, row }: { r: Suggestion; n: number; w: number; artH?: number; limit: number; wanted?: string; onPress: () => void; row?: boolean }) {
  const detour = !!wanted && !!r.cuisine && r.cuisine.toLowerCase() !== wanted.toLowerCase();
  // am Handy: Zeichnung links, Text rechts, Rezepte untereinander
  const ah = row ? 84 : Math.min(Math.round(tileW * 0.75), artH);
  const L = row ? { textAlign: 'left' as const } : undefined;
  const over = limit > 0 && r.timeMinutes > limit;
  const press = usePressScale();
  const hv = useHover();
  const lift = hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  return (
    <Pressable
      style={{ flex: 1 }}
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      onHoverIn={hv.onHoverIn}
      onHoverOut={hv.onHoverOut}
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, Zubereitung öffnen`}
    >
      <Animated.View style={[s.tile, row && { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }, { width: tileW, flex: 1, transform: [{ scale: press.scale }, { translateY: lift }] }]}>
        <Animated.View
          style={{
            transform: [
              { rotate: hv.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-3deg'] }) },
              { scale: hv.v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] }) },
            ],
          }}
        >
          <DishArt kind={r.dish} width={Math.round(ah / 0.75)} height={ah} />
        </Animated.View>
        <View style={row ? { flex: 1, alignItems: 'flex-start' } : { alignItems: 'center', flex: 1, alignSelf: 'stretch' }}>
        <Text style={[s.part, L]}>Rezept {String(n).padStart(2, '0')}</Text>
        <Text style={[s.tileName, HYPHENS, L, row && { fontSize: 22, lineHeight: 24 }]} numberOfLines={row ? 2 : tileW >= 300 ? 2 : tileW >= 220 ? 3 : 4} ellipsizeMode="tail">
          {r.name.toUpperCase()}
        </Text>
        <Text style={[s.tileMeta, L]} numberOfLines={1}>
          <Text style={over ? { color: C.red } : undefined}>
            {r.timeMinutes} Minuten
          </Text>{' '}
          · {r.cuisine}
        </Text>
        {r.missing.length > 0 && (
          <Text style={[s.tileMeta, { fontFamily: F.italic }, L]} numberOfLines={1}>
            <Text style={{ color: C.red }}>fehlt:</Text> {r.missing.join(', ')}
          </Text>
        )}
        {detour && (
          <Text style={[s.tileMeta, { fontFamily: F.italic }, L]} numberOfLines={2}>
            Ein kleiner Abstecher, passt aber gut.
          </Text>
        )}
        {!row && <View style={{ flex: 1 }} />}
        {!row && <Animated.Text style={[s.tileOpen, { transform: [{ translateX: hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) }] }]}>Rezept ansehen →</Animated.Text>}
        </View>
        {row && <Text style={{ color: C.red, fontSize: 18 }}>→</Text>}
      </Animated.View>
    </Pressable>
  );
}

/** Aufgeschlagene Rezeptseite: wie eine Doppelseite im Kochbuch. */
function RecipeDetail({
  r: rIn,
  n: nIn,
  persons,
  onClose,
  t,
  cooking,
  setCooking,
  cookPage,
  onPage,
  entry,
  onFav,
  onRate,
  onEnd,
  finale,
  rescued,
}: {
  r: Suggestion | null;
  n: number;
  persons: number;
  onClose: () => void;
  t: TimersApi;
  cooking: boolean;
  setCooking: (on: boolean) => void;
  cookPage: number;
  onPage: (page: number) => void;
  entry?: BookEntry;
  onFav: (r: Suggestion) => void;
  onRate: (r: Suggestion, n: number) => void;
  onEnd: (r: Suggestion) => void;
  finale: { n: number; secret: string };
  rescued: number;
}) {
  // beim Schließen gleitet das zuletzt gezeigte Rezept hinaus statt einer leeren Fläche
  const last = useRef({ r: rIn, n: nIn });
  if (rIn) last.current = { r: rIn, n: nIn };
  const r = rIn ?? last.current.r;
  const n = rIn ? nIn : last.current.n;
  const lay = useLayout();
  const wide = lay.wide;
  // niedriges Mac-Fenster: „Jetzt kochen“ bleibt wie am iPhone unten stehen, die Zeichnung wird kleiner
  const short = wide && lay.height < 880;
  const bar = !wide || short;
  const artW = wide ? (lay.height < 700 ? 190 : short ? 240 : 300) : Math.min(lay.inner, lay.height < 700 ? 220 : lay.height < 800 ? 280 : 340);
  const no = String(n).padStart(2, '0');
  const cookRef = useRef(false);
  cookRef.current = cooking;
  // Steht der Kochmodus, verschwindet die Rezeptseite dahinter (auch für Tastatur und Vorlesestimme)
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!cooking) return setHidden(false);
    const x = setTimeout(() => setHidden(true), 400);
    return () => clearTimeout(x);
  }, [cooking]);
  const ingredients = r
    ? [
        ...r.used.map((x) => ({ x, tag: 'im Körbchen', tone: 'ink' as const })),
        ...r.missing.map((x) => ({ x, tag: 'fehlt', tone: 'red' as const })),
        ...r.basics.map((x) => ({ x, tag: 'im Vorrat', tone: 'mut' as const })),
      ]
    : [];
  // lange Wörter (z. B. „Gemüsepfanne“) bekommen eine kleinere Schrift, damit sie in die Spalte passen
  const longest = r ? Math.max(...r.name.split(/[\s-]+/).map((w) => w.length)) : 0;
  const titleSize = longest > (wide ? 18 : 15) ? 38 : longest > (wide ? 14 : 12) ? 44 : 54;
  const mine = !!r && t.timers.some((x) => x.recipe === r.name && t.leftOf(x) > 0);
  const anyTimer = t.timers.some((x) => t.leftOf(x) > 0);
  const cookLabel = !!r && cookPage > 0 && cookPage <= r.steps.length ? 'Weiterkochen →' : 'Jetzt kochen →';
  const startCooking = () => setCooking(true);
  return (
    <Modal visible={!!rIn} animationType={reduceMotion() ? 'none' : 'slide'} presentationStyle="pageSheet" onRequestClose={() => (cookRef.current ? setCooking(false) : onClose())}>
      {r && (
        <SafeAreaView edges={MODAL_EDGES} style={{ flex: 1, backgroundColor: C.bg }} accessibilityLabel={`Rezept: ${r.name}`}>
          <View style={[{ flex: 1 }, hidden && Platform.OS === 'web' && ({ visibility: 'hidden' } as any)]}>
          <ScrollView key={r.name + n} contentContainerStyle={[s.page, { paddingTop: 0, paddingBottom: bar ? 32 : 56, paddingHorizontal: lay.pad }]}>
            <View style={[CENTER, wide && s.dCols, short && { paddingTop: 28 }]}>
            <View style={wide ? [s.dLeft, short && ({ position: 'relative', top: 0 } as any)] : undefined}>
            {/* Kopf: rosa Fläche mit großer Nummer und Zeichnung */}
            <View style={[s.dHero, wide ? s.dHeroWide : { marginHorizontal: -lay.pad, paddingHorizontal: lay.pad }]}>
              <View style={s.dHeroBar}>
                <Text style={s.dBigNo}>{no}</Text>
                <Text style={[s.dKicker, { flex: 1 }]}>{'REZEPT\nNUMMER'}</Text>
                <HeartButton on={!!entry?.fav} onPress={() => onFav(r)} />
                {!wide && (
                  <Hov onPress={onClose} hitSlop={10} style={[s.dClose, { position: 'relative', top: 0, right: 0 }]} accessibilityLabel="Rezept schließen" hoverStyle={s.roundHover}>
                    <Text style={s.dCloseX}>×</Text>
                  </Hov>
                )}
              </View>
              <View style={{ alignItems: 'center' }}>
                <DishArt kind={r.dish} width={artW} height={Math.round(artW * 0.75)} />
              </View>
            </View>

            <FadeIn delay={0} dy={8}>
              <Text style={s.dCuisine}>{r.cuisine}</Text>
              <Text accessibilityRole="header" style={[s.dTitle, HYPHENS, titleSize < 54 && { fontSize: titleSize, lineHeight: titleSize - 2 }]}>
                {r.name.toUpperCase()}
              </Text>
            </FadeIn>

            <FadeIn delay={40} dy={8} style={s.dStats}>
              <Stat value={String(r.timeMinutes)} label="Minuten" />
              <View style={s.dStatLine} />
              <Stat value={String(persons)} label={persons === 1 ? 'Person' : 'Personen'} />
              <View style={s.dStatLine} />
              <Stat value={String(r.steps.length)} label="Schritte" />
            </FadeIn>

            <FadeIn delay={80} dy={8} style={{ alignItems: 'center', marginTop: bar ? 14 : 22 }}>
              {!bar && (
                <Hov onPress={startCooking} style={s.nextBtn} hoverStyle={s.btnHover} pressStyle={BTN.pressed}>
                  <View style={BTN.frame} pointerEvents="none" />
                  <Text style={s.primaryText}>{cookLabel}</Text>
                </Hov>
              )}
              <Text style={[s.note, { marginTop: bar ? 0 : 8 }]}>Jeder Schritt ganz groß, zum Mitlesen am Herd.</Text>
            </FadeIn>
            {!!r.why && (
              <FadeIn delay={120} dy={8} style={s.dQuote}>
                <Text style={s.dQuoteMark}>“</Text>
                <Text style={s.dQuoteText}>{r.why}</Text>
              </FadeIn>
            )}
            {!!entry?.note && (
              <FadeIn delay={140} dy={8} style={{ alignItems: 'center', marginTop: 12 }}>
                <Text style={s.dNote}>Deine Notiz: „{entry.note}“</Text>
              </FadeIn>
            )}
            <BringButton r={r} />
            </View>

            <View style={wide ? s.dRight : undefined}>
            <Section n="Kapitel I" title="Was du brauchst" first={wide} />
            <View style={s.dList}>
              {ingredients.map((it, i) => (
                <View key={it.x + i} style={s.dIngRow}>
                  <Text style={[s.dIngName, it.tone === 'red' && { color: C.red }, it.tone === 'mut' && { color: C.mut }]}>{it.x}</Text>
                  <View style={s.dLeader} />
                  <Text style={[s.dIngTag, it.tone === 'red' && { color: C.red }]}>{it.tag}</Text>
                </View>
              ))}
            </View>

            <Section n="Kapitel II" title="So geht’s" />
            {r.steps.map((st, i) => (
              <FadeIn key={i} delay={Math.min(150 + i * 90, 450)} style={[s.dStep, i === r.steps.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={s.dStepNo}>{i + 1}</Text>
                <Text style={s.dStepText}>{st}</Text>
              </FadeIn>
            ))}

            <View style={s.dEnd}>
              <PlateIllustration />
              <Text style={s.dEndText}>Guten Appetit!</Text>
              {!bar && (
                <Hov onPress={onClose} style={[BTN.ghost, { marginTop: 18 }]} hoverStyle={{ backgroundColor: C.blush }}>
                  <Text style={BTN.ghostText}>← Zurück zu den Rezepten</Text>
                </Hov>
              )}
            </View>
            </View>
            </View>
          </ScrollView>
          {!cooking && anyTimer && (
            <View style={s.pillRow}>
              <TimerPill
                t={t}
                onPress={
                  mine
                    ? () => {
                        const mineNext = t.timers.filter((x) => x.recipe === r.name && t.leftOf(x) > 0).sort((a, b) => a.end - b.end)[0];
                        if (mineNext) onPage(mineNext.step);
                        setCooking(true);
                      }
                    : undefined
                }
              />
            </View>
          )}
          {bar && (
            <View style={[s.footer, { paddingHorizontal: lay.pad }]}>
              <View style={[s.footerInner, CENTER, { borderTopWidth: HAIRLINE, borderColor: C.line }, short && { minHeight: 62, paddingTop: 4 }]}>
                <Hov onPress={onClose} style={s.linkBtn} accessibilityLabel="Zurück zu den Rezepten" hoverStyle={{ opacity: 0.6 }}>
                  <Text style={s.link}>← Rezepte</Text>
                </Hov>
                <Hov onPress={startCooking} style={s.nextBtn} hoverStyle={s.btnHover} pressStyle={BTN.pressed}>
                  <View style={BTN.frame} pointerEvents="none" />
                  <Text style={s.primaryText}>{cookLabel}</Text>
                </Hov>
              </View>
            </View>
          )}
          {wide && (
            <Hov onPress={onClose} hitSlop={10} style={[s.dClose, { top: short ? 12 : 20, right: Math.max(16, (lay.width - MAXW) / 2 - 64) }]} accessibilityLabel="Rezept schließen" hoverStyle={s.roundHover}>
              <Text style={s.dCloseX}>×</Text>
            </Hov>
          )}
          </View>
          {!cooking && <AlarmCard t={t} />}
          <CookMode
            r={cooking ? r : null}
            t={t}
            startPage={cookPage}
            onPage={onPage}
            onClose={() => setCooking(false)}
            onEnd={() => onEnd(r)}
            endArt={(fit, wideCm) => <Finale fit={fit} wide={wideCm} />}
            endExtra={(fit) => (
              <View style={{ alignItems: 'center', gap: Math.round(12 * fit), marginTop: Math.round(14 * fit) }}>
                <Rating value={entry?.rating} onChange={(v) => onRate(r, v)} size={Math.round(32 * Math.max(0.75, fit))} />
                <Hov onPress={() => onFav(r)} style={s.favRow} hoverStyle={{ opacity: 0.7 }} accessibilityRole="button" accessibilityState={{ selected: !!entry?.fav }}>
                  <Heart size={18} on={!!entry?.fav} />
                  <Text style={s.favText}>{entry?.fav ? 'Liegt in unserem Kochbuch' : 'Ins Kochbuch legen'}</Text>
                </Hov>
                {finale.n > 0 && (
                  <Text style={s.rescuedLine}>
                    {finale.n === 1 ? 'Ein Rest' : `${finale.n} Reste`} gerettet · insgesamt schon {rescued}
                  </Text>
                )}
                {!!finale.secret && (
                  <PopIn style={s.secretNote}>
                    <Text style={s.secretKicker}>Psst, eine Nachricht für dich</Text>
                    <Text style={s.secretText}>„{finale.secret}“</Text>
                  </PopIn>
                )}
              </View>
            )}
          />
        </SafeAreaView>
      )}
    </Modal>
  );
}

/** Schlussbild im Kochmodus: Vicky am Tresen, dazu steigen Herzchen auf. */
function Finale({ fit, wide }: { fit: number; wide: boolean }) {
  const w = Math.round((wide ? 340 : 250) * Math.max(0.5, fit));
  return (
    <View style={{ width: w, height: Math.round(w / VICKY_RATIO) }}>
      <VickyScene width={w} season={null} />
      <HeartBurst width={w} height={Math.round((w / VICKY_RATIO) * 1.2)} />
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={s.dStat}>
      <Text style={s.dStatValue}>{value}</Text>
      <Text style={s.dStatLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

function Settings(props: { visible: boolean; apiKey: string; onClose: () => void; onSave: (k: string) => Promise<void> }) {
  const [k, setK] = useState(props.apiKey);
  const [error, setError] = useState('');
  useEffect(() => {
    setK(props.apiKey);
    setError('');
  }, [props.apiKey, props.visible]);
  return (
    <Modal visible={props.visible} animationType={reduceMotion() ? 'none' : 'slide'} presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <View style={s.modal}>
        <Text style={[s.section, s.sectionBig]}>EINSTELLUNGEN</Text>
        <Text style={s.label}>Schlüssel für KI-Rezepte (freiwillig)</Text>
        <TextInput
          style={s.input}
          value={k}
          onChangeText={setK}
          placeholder="Schlüssel hier einfügen"
          placeholderTextColor={C.mut}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Text style={s.note}>
          Dein Schlüssel bleibt verschlüsselt auf diesem iPhone und geht nur direkt an Anthropic. Ohne Schlüssel kommen die Ideen aus unserem Rezeptbuch.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')} style={s.linkBtn} hitSlop={8}>
          <Text style={s.link}>Schlüssel bei Anthropic holen</Text>
        </Pressable>
        {!!error && <Text style={[s.note, { color: C.red }]}>{error}</Text>}
        <Pressable
          style={[s.primary, { marginTop: 24 }]}
          onPress={async () => {
            try {
              await props.onSave(k.trim());
            } catch {
              setError('Das hat leider nicht geklappt. Magst du es noch einmal versuchen?');
            }
          }}
        >
          <View style={BTN.frame} pointerEvents="none" />
          <Text style={s.primaryText}>Speichern</Text>
        </Pressable>
        <Pressable style={[s.linkBtn, { alignSelf: 'center', marginTop: 16 }]} onPress={props.onClose} hitSlop={8}>
          <Text style={s.link}>Abbrechen</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  page: {
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 32,
    backgroundColor: C.bg,
    flexGrow: 1,
  },
  headerWrap: { paddingHorizontal: 22, paddingTop: 6, backgroundColor: C.bg },
  steps: {
    flexDirection: 'row',
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
  },
  stepBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 44,
  },
  stepInner: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    paddingTop: 10,
    paddingBottom: 8,
  },
  stepRoman: { fontFamily: F.display, fontSize: 20, color: C.mut },
  stepLabel: { fontFamily: F.body, fontSize: 14, color: C.ink },
  stepMark: {
    position: 'absolute',
    left: 0,
    bottom: -1,
    height: 2,
    backgroundColor: C.red,
  },
  stepActive: { color: C.red },
  list: { marginTop: 8, borderTopWidth: HAIRLINE, borderColor: C.line },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 10,
  },
  listTitle: {
    fontFamily: F.display,
    fontSize: 32,
    lineHeight: 36,
    color: C.ink,
    paddingTop: 4,
  },
  listSub: { fontFamily: F.italic, fontSize: 14, color: C.mut },
  listArrow: {
    fontFamily: F.body,
    fontSize: 20,
    color: C.red,
    paddingLeft: 12,
  },
  card: { alignItems: 'center', paddingHorizontal: 18, paddingTop: 28, paddingBottom: 24, marginTop: 10, borderWidth: HAIRLINE, borderColor: C.line, borderRadius: 4, gap: 4 },
  cardTitle: { fontFamily: F.display, fontSize: 38, lineHeight: 42, color: C.ink, marginTop: 14, paddingTop: 4, alignSelf: 'stretch', textAlign: 'center' },
  footerInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 10, minHeight: 72 },
  cols: { flexDirection: 'row', alignItems: 'flex-start', gap: 64, marginTop: 12 },
  colLeft: { flex: 1, maxWidth: 580 },
  colRight: { flex: 1, paddingTop: 18 },
  h1Wide: { fontSize: 104, lineHeight: 96 },
  listWide: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: 18 },
  footer: {
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingBottom: 10,
    backgroundColor: C.bg,
  },
  backBtn: { minHeight: 44, justifyContent: 'center' },
  nextBtn: BTN.box,
  modal: { flex: 1, padding: 22, paddingTop: 32, backgroundColor: C.bg },
  tocBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    minHeight: 52,
  },
  // Logo: Schreibschrift "Vicky’s" schwingt schräg über die gesperrten Versalien
  logo: { alignItems: 'center', paddingTop: 2, paddingBottom: 4 },
  logoScript: { fontFamily: F.script, fontSize: 56, lineHeight: 60, color: C.red, transform: [{ rotate: '-6deg' }], marginBottom: -14, marginLeft: -14, marginTop: 4, zIndex: 1 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logoRule: { width: 16, height: 1, backgroundColor: C.ink },
  logoCaps: { fontFamily: F.display, fontSize: 19, lineHeight: 22, letterSpacing: 5, color: C.ink, paddingTop: 2, marginRight: -5, zIndex: 2, textShadowColor: C.bg, textShadowRadius: 3, textShadowOffset: { width: 0, height: 0 } },
  tocLabel: { fontFamily: F.italic, fontSize: 14, color: C.mut },
  tocDivider: {
    width: HAIRLINE,
    alignSelf: 'stretch',
    backgroundColor: C.line,
    marginHorizontal: 12,
  },
  tocBtn: { minHeight: 44, justifyContent: 'center' },
  heroArt: { alignItems: 'center', marginTop: 18, marginHorizontal: -10 },
  h1: {
    fontFamily: F.display,
    fontSize: 64,
    lineHeight: 60,
    color: C.red,
    letterSpacing: -0.5,
    paddingTop: 6,
    flexShrink: 1,
  },
  bubbleText: { fontFamily: F.displayItalic, color: C.paper, textAlign: 'center', letterSpacing: 0.2 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  searchInput: { height: 46, fontSize: 17, borderBottomWidth: HAIRLINE },
  wishRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', columnGap: 14, rowGap: 4, marginTop: 10 },
  wishText: { fontFamily: F.italic, fontSize: 16, color: C.red },
  kicker: { fontFamily: F.displayItalic, fontSize: 26, lineHeight: 30, color: C.red, marginBottom: 2, paddingTop: 2 },
  footHint: { fontFamily: F.italic, fontSize: 15, color: C.mut },
  sectionFirst: { marginTop: 14, borderTopWidth: 0, paddingTop: 8 },
  sectionWrap: {
    marginTop: 30,
    marginBottom: 10,
    alignItems: 'center',
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingTop: 16,
  },
  part: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', color: C.mut, textAlign: 'center' },
  section: {
    fontFamily: F.display,
    fontSize: 34,
    lineHeight: 36,
    color: C.ink,
    textAlign: 'center',
    marginTop: 4,
    paddingTop: 4,
  },
  sectionBig: { fontSize: 42, lineHeight: 44, color: C.red },
  label: {
    fontFamily: F.semibold,
    fontSize: 15,
    color: C.ink,
    marginTop: 24,
    marginBottom: 10,
  },
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  input: {
    fontFamily: F.body,
    fontSize: 19,
    borderBottomWidth: 1.5,
    borderColor: C.ink,
    paddingHorizontal: 2,
    height: 56,
    color: C.ink,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null),
  },
  inputFocus: { borderColor: C.red, borderBottomWidth: 2 },
  basketNote: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 28, paddingHorizontal: 20 },
  basketNoteText: { fontFamily: F.italic, fontSize: 17, lineHeight: 24, color: C.ink, textAlign: 'center', flexShrink: 1 },
  soonRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 10, borderRadius: 999, alignSelf: 'center', flexWrap: 'wrap', justifyContent: 'center' },
  soonBox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  soonTick: { color: C.paper, fontSize: 12, lineHeight: 14, fontWeight: '700' },
  soonText: { fontFamily: F.body, fontSize: 14, color: C.ink },
  soonAge: { fontFamily: F.italic, fontSize: 13, color: C.mut },
  dNote: { fontFamily: F.italic, fontSize: 15, color: C.red, textAlign: 'center' },
  favRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 8 },
  favText: { fontFamily: F.italic, fontSize: 15, color: C.red, textDecorationLine: 'underline' },
  rescuedLine: { fontFamily: F.italic, fontSize: 14, color: C.mut, textAlign: 'center' },
  secretNote: { backgroundColor: C.paper, borderWidth: HAIRLINE, borderColor: C.pink, borderRadius: 3, paddingVertical: 10, paddingHorizontal: 16, maxWidth: 420, transform: [{ rotate: '-1.5deg' }], alignItems: 'center' },
  secretKicker: { fontFamily: F.semibold, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: C.red },
  secretText: { fontFamily: F.displayItalic, fontSize: 22, lineHeight: 26, color: C.ink, textAlign: 'center', marginTop: 4 },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: C.red,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  addBtnText: { color: C.paper, fontSize: 26, marginTop: -2 },
  addBtnOff: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.line, shadowOpacity: 0 },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    borderRadius: 999,
    paddingLeft: 14,
    paddingRight: 0,
    gap: 6,
    minHeight: 44,
    backgroundColor: C.pink,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipFlash: { backgroundColor: C.red },
  chipEditing: { borderColor: C.red },
  // Antippflächen so groß wie ein Finger: Name samt Menge und das × füllen die ganze Höhe des Kärtchens
  chipBody: { flexDirection: 'row', alignItems: 'center', gap: 7, flexShrink: 1, alignSelf: 'stretch', minHeight: 42 },
  chipXBtn: { width: 44, minHeight: 42, alignSelf: 'stretch', borderRadius: 999, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  say: { color: C.red, marginTop: 8 },
  amtDone: { minHeight: 44, minWidth: 44, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center' },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 40, borderBottomWidth: HAIRLINE, borderColor: C.line },
  pillRow: { alignItems: 'center', paddingTop: 6, paddingBottom: 2, backgroundColor: C.bg },
  qty: { borderRadius: 999, backgroundColor: C.paper, paddingHorizontal: 8, paddingVertical: 2 },
  qtyEmpty: { backgroundColor: 'transparent', borderWidth: HAIRLINE, borderColor: C.ink, borderStyle: 'dashed' },
  qtyText: { fontFamily: F.semibold, fontSize: 12, color: C.red },
  qtyTextEmpty: { fontFamily: F.italic, color: C.ink },
  amtBox: { marginTop: 8, borderWidth: HAIRLINE, borderColor: C.red, borderRadius: 24, paddingVertical: 4, paddingHorizontal: 6, backgroundColor: C.paper, maxWidth: 420 },
  amtRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  amtStep: { width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  amtValueBox: { minWidth: 104, minHeight: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 6 },
  amtValue: { fontFamily: F.display, fontSize: 26, lineHeight: 30, color: C.red, paddingTop: 3 },
  amtCaret: { fontSize: 11, color: C.red, opacity: 0.7 },
  unitChip: { minHeight: 40, minWidth: 44, paddingHorizontal: 10, alignItems: 'center' },
  unitChipOn: { backgroundColor: C.red, borderColor: C.red },
  usual: { marginTop: 14 },
  chipText: { fontFamily: F.body, fontSize: 15, color: C.ink, flexShrink: 1 },
  chipX: { fontSize: 18, color: C.ink },
  emptyTitle: { fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.red, textAlign: 'center', paddingTop: 4 },
  empty: {
    fontFamily: F.italic,
    color: C.mut,
    fontSize: 15,
    textAlign: 'center',
  },
  linkBtn: {
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: 6,
    justifyContent: 'center',
    marginTop: 8,
  },
  link: {
    fontFamily: F.semibold,
    color: C.red,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  basics: {
    marginTop: 26,
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 10,
  },
  optBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, paddingRight: 12 },
  sheetDim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(31,27,23,0.32)' },
  sheet: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: C.bg, borderTopLeftRadius: 22, borderTopRightRadius: 22, paddingHorizontal: 22, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 18, shadowOffset: { width: 0, height: -4 } },
  sheetGrip: { width: 40, height: 4, borderRadius: 9, backgroundColor: C.mut, opacity: 0.4 },
  sheetKicker: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, color: C.mut, textAlign: 'center' },
  sheetTitle: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: C.red, textAlign: 'center' },
  persons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 22,
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 10,
  },
  stepper: {
    width: 44,
    height: 44,
    borderRadius: 999,
    borderWidth: HAIRLINE,
    borderColor: C.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperText: {
    fontFamily: F.body,
    fontSize: 22,
    color: C.red,
    marginTop: -2,
  },
  personsNo: {
    fontFamily: F.display,
    fontSize: 40,
    lineHeight: 44,
    color: C.red,
    minWidth: 30,
    textAlign: 'center',
    paddingTop: 4,
  },
  tools: { marginTop: 2, paddingBottom: 4 },
  toolsHead: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  toolsLine: { flex: 1, fontFamily: F.italic, fontSize: 14, color: C.mut },
  toolsLabel: { fontFamily: F.italic, color: C.ink },
  toolsLink: { fontFamily: F.italic, fontSize: 14, color: C.red, textDecorationLine: 'underline' },
  toolChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  toolChip: { borderRadius: 999, borderWidth: HAIRLINE, borderColor: C.line, paddingVertical: 4, paddingHorizontal: 12, minHeight: 40, justifyContent: 'center' },
  toolChipOn: { backgroundColor: C.paper, borderColor: C.red },
  toolChipText: { fontFamily: F.body, fontSize: 13, color: C.mut },
  toolChipTextOn: { color: C.red },
  toolsAdd: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 6 },
  toolsInput: { flex: 1, fontFamily: F.italic, fontSize: 14, color: C.ink, borderBottomWidth: HAIRLINE, borderColor: C.line, height: 44, paddingHorizontal: 2, backgroundColor: 'transparent' },
  basicsHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  basicsTitle: {
    fontFamily: F.display,
    fontSize: 22,
    lineHeight: 24,
    color: C.ink,
    paddingTop: 2,
  },
  basicsList: {
    fontFamily: F.italic,
    fontSize: 14,
    color: C.mut,
    marginTop: 2,
  },
  chipLine: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    borderRadius: 999,
    borderWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 6,
    paddingLeft: 13,
    paddingRight: 10,
    gap: 6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 14,
  },
  roundHover: { backgroundColor: C.pink },
  btnHover: BTN.hover,
  tileOpen: { fontFamily: F.semibold, fontSize: 13, color: C.ink, marginTop: 8 },
  waveWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', paddingHorizontal: 12 },
  loadingLine: { fontFamily: F.display, fontSize: 26, lineHeight: 30, color: C.ink, textAlign: 'center', paddingHorizontal: 12 },
  tile: {
    alignItems: 'center',
    paddingBottom: 10,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
  },
  tileName: {
    fontFamily: F.display,
    fontSize: 24,
    lineHeight: 27,
    color: C.red,
    textAlign: 'center',
    marginTop: 2,
    paddingTop: 3,
  },
  tileMeta: {
    fontFamily: F.italic,
    fontSize: 13,
    color: C.mut,
    textAlign: 'center',
    marginTop: 4,
  },
  dHero: { backgroundColor: C.pink, marginHorizontal: -22, paddingHorizontal: 22, paddingBottom: 18, overflow: 'hidden' },
  dCols: { flexDirection: 'row', alignItems: 'flex-start', gap: 64, paddingTop: 72 },
  dLeft: { width: 400, ...(Platform.OS === 'web' ? ({ position: 'sticky', top: 24 } as any) : null) },
  dRight: { flex: 1, paddingTop: 4 },
  dHeroWide: { marginHorizontal: 0, borderRadius: 4, paddingHorizontal: 20 },
  dHeroBar: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 14 },
  dKicker: { fontFamily: F.semibold, fontSize: 11, lineHeight: 15, letterSpacing: 2.5, color: C.ink },
  dClose: { position: 'absolute', top: 12, right: 16, width: 44, height: 44, borderRadius: 999, backgroundColor: C.bg, borderWidth: 1, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  dCloseX: { fontSize: 26, color: C.red, marginTop: -3 },
  dBigNo: { fontFamily: F.display, fontSize: 64, lineHeight: 64, color: C.red, paddingTop: 6 },
  dCuisine: { fontFamily: F.italic, fontSize: 16, color: C.mut, textAlign: 'center', marginTop: 22 },
  dTitle: { fontFamily: F.display, fontSize: 54, lineHeight: 52, color: C.red, textAlign: 'center', marginTop: 4, paddingTop: 6, letterSpacing: -0.3 },
  dStats: { flexDirection: 'row', alignItems: 'stretch', marginTop: 20, borderTopWidth: HAIRLINE, borderBottomWidth: HAIRLINE, borderColor: C.line },
  dStat: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  dStatLine: { width: HAIRLINE, backgroundColor: C.line },
  dStatValue: { fontFamily: F.display, fontSize: 44, lineHeight: 46, color: C.ink, paddingTop: 4 },
  dStatLabel: { fontFamily: F.body, fontSize: 11, letterSpacing: 2, color: C.mut },
  dQuote: { marginTop: 18, paddingHorizontal: 12, alignItems: 'center' },
  dQuoteMark: { fontFamily: F.display, fontSize: 80, lineHeight: 64, color: C.red, height: 44 },
  dQuoteText: { fontFamily: F.italic, fontSize: 19, lineHeight: 28, color: C.ink, textAlign: 'center' },
  dList: { marginTop: 4 },
  dIngRow: { flexDirection: 'row', alignItems: 'flex-end', paddingVertical: 9, gap: 8 },
  dIngName: { fontFamily: F.body, fontSize: 17, color: C.ink, flexShrink: 1 },
  dLeader: { flex: 1, borderBottomWidth: 1.5, borderStyle: 'dotted', borderColor: C.mut, marginBottom: 6, minWidth: 16 },
  dIngTag: { fontFamily: F.italic, fontSize: 14, color: C.mut },
  dStep: { flexDirection: 'row', gap: 16, paddingVertical: 14, borderBottomWidth: HAIRLINE, borderColor: C.line },
  dStepNo: { fontFamily: F.display, fontSize: 52, lineHeight: 50, color: C.red, width: 34, textAlign: 'center', paddingTop: 4 },
  dStepText: { flex: 1, fontFamily: F.body, fontSize: 17, lineHeight: 26, color: C.ink, paddingTop: 4 },
  dEnd: { alignItems: 'center', marginTop: 34, gap: 6 },
  dEndText: { fontFamily: F.displayItalic, fontSize: 32, color: C.red },
  primary: {
    backgroundColor: C.red,
    borderRadius: 2,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },
  primaryText: BTN.text,
  note: {
    fontFamily: F.body,
    fontSize: 14,
    color: C.mut,
    marginVertical: 6,
    lineHeight: 20,
    textAlign: 'center',
  },
  metaBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderTopWidth: HAIRLINE,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    minHeight: 36,
    marginTop: 12,
  },
  metaCell: { fontFamily: F.body, fontSize: 13, color: C.ink, flexShrink: 1 },
});
