import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_600SemiBold, Lora_700Bold } from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  ActivityIndicator,
  Animated,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { DishArt } from './src/DishArt';
import { HeroIllustration, PlateIllustration } from './src/Illustration';
import { Bob, EASE, FadeIn, ND, PopIn, reduceMotion, usePressScale } from './src/motion';
import { AiError, suggestWithClaude } from './src/claude';
import { BASICS, CUISINES, CuisineKey, matchLocal, Suggestion } from './src/recipes';
import { loadApiKey, loadState, saveApiKey, saveState } from './src/storage';
import { C, F, HAIRLINE } from './src/theme';

const TIMES = [
  { v: 20, l: 'Blitzküche', d: 'in 20 Minuten auf dem Teller' },
  { v: 40, l: 'Feierabend', d: 'bis 40 Minuten, ganz entspannt' },
  { v: 0, l: 'Sonntagstopf', d: 'darf ruhig länger blubbern' },
];

const STEPS = ['Reste', 'Reise', 'Hunger'];
type Step = 0 | 1 | 2 | 3; // 3 = Ergebnisse

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_600SemiBold,
    Lora_700Bold,
  });
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: C.bg }} />;
  }
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [step, setStep] = useState<Step>(0);
  const [pantry, setPantry] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [cuisine, setCuisine] = useState<CuisineKey>('alle');
  const [maxMinutes, setMaxMinutes] = useState(0);
  const [persons, setPersons] = useState(2);
  const [basics, setBasics] = useState<string[]>(BASICS);
  const [open, setOpen] = useState<number | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Suggestion[] | null>(null);
  const [note, setNote] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    (async () => {
      const [st, k] = await Promise.all([loadState(), loadApiKey()]);
      if (st) {
        setPantry(st.pantry);
        setCuisine(st.cuisine);
        setMaxMinutes(st.maxMinutes);
        if (st.persons) setPersons(st.persons);
        setBasics(st.basics ?? (st.basicsAvailable === false ? [] : BASICS));
      }
      setApiKey(k);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) saveState({ pantry, cuisine, maxMinutes, basics, persons });
  }, [loaded, pantry, cuisine, maxMinutes, basics, persons]);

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

  function go(next: Step) {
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

  function addItems() {
    const parts = input
      .split(/[,;\n]/)
      .map((x) => x.trim())
      .filter(Boolean);
    setInput('');
    if (!parts.length) return;
    setPantry((p) => {
      const next = [...p];
      for (const x of parts) if (!next.some((y) => y.toLowerCase() === x.toLowerCase())) next.push(x);
      return next;
    });
  }

  function clearAll() {
    const doClear = () => {
      setPantry([]);
      setResults(null);
    };
    if (Platform.OS === 'web') return doClear();
    Alert.alert('Alle Vorräte entfernen?', undefined, [
      { text: 'Abbrechen', style: 'cancel' },
      { text: 'Entfernen', style: 'destructive', onPress: doClear },
    ]);
  }

  async function findRecipes(minutes: number) {
    setMaxMinutes(minutes);
    go(3);
    const opts = { cuisine, maxMinutes: minutes, basics, persons };
    setOpen(null);
    if (!apiKey && Platform.OS !== 'web') {
      setResults(matchLocal(pantry, opts));
      setNote('Aus der eingebauten Sammlung. Hinterlege in den Einstellungen einen API-Schlüssel für KI-Rezepte.');
      return;
    }
    setBusy(true);
    setResults(null);
    setNote('');
    try {
      setResults(await suggestWithClaude({ apiKey, pantry, ...opts }));
      setNote(`KI-Vorschläge für ${pantry.length} Zutaten.`);
    } catch (e) {
      const msg = e instanceof AiError ? e.message : 'Unbekannter Fehler.';
      setResults(matchLocal(pantry, opts));
      setNote(`${msg} Deshalb Vorschläge aus der eingebauten Sammlung.`);
    } finally {
      setBusy(false);
    }
  }

  const cuisineName = CUISINES.find((c) => c.key === cuisine)?.label ?? '';
  const timeName = TIMES.find((t) => t.v === maxMinutes)?.l ?? '';

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={s.headerWrap}>
          <View style={s.tocBar}>
            <Pressable onPress={() => go(0)} hitSlop={8} style={s.tocBtn} accessibilityLabel="Zum Anfang">
              <Text style={s.brand}>RESTEKÜCHE</Text>
            </Pressable>
            <Pressable onPress={() => setSettingsOpen(true)} style={[s.tocBtn, { alignItems: 'flex-end' }]} accessibilityLabel="Einstellungen" hitSlop={8}>
              <Text style={s.tocLabel}>Einstellungen</Text>
            </Pressable>
          </View>
          <View style={s.steps} onLayout={(e) => setStepsW(e.nativeEvent.layout.width)}>
            {STEPS.map((label, i) => {
              const reachable = i === 0 || pantry.length > 0;
              const active = step === i;
              return (
                <Pressable key={label} style={s.stepBtn} disabled={!reachable || busy} onPress={() => go(i as Step)} accessibilityState={{ selected: active }}>
                  <View style={[s.stepInner, !reachable && { opacity: 0.35 }]}>
                    <Text style={[s.stepRoman, active && s.stepActive]}>{['I', 'II', 'III'][i]}</Text>
                    <Text style={[s.stepLabel, active && s.stepActive]}>{label}</Text>
                  </View>
                </Pressable>
              );
            })}
            {stepsW > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  s.stepMark,
                  {
                    width: stepsW / 3 - 36,
                    transform: [
                      {
                        translateX: mark.interpolate({
                          inputRange: [0, 2],
                          outputRange: [18, (stepsW * 2) / 3 + 18],
                        }),
                      },
                    ],
                  },
                ]}
              />
            )}
          </View>
        </View>

        <ScrollView ref={scrollRef} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <Animated.View style={{ opacity: fade, transform: [{ translateX: slide }] }}>
            {step === 0 && (
              <>
                <View style={s.heroArt}>
                  <HeroIllustration width={340} height={140} />
                </View>
                <View style={s.hero}>
                  <Text style={s.h1}>{'WAS IST\nNOCH DA?'}</Text>
                  <Text style={s.tagline}>{'Rezepte für\ndie letzten\nReste'}</Text>
                </View>
                <Text style={s.lead}>Trag ein, was noch übrig ist, auch wenn es nach wenig aussieht. Daraus wird ein Essen.</Text>

                <View style={s.persons}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.basicsTitle}>WER ISST MIT?</Text>
                    <Text style={s.basicsList}>{persons === 1 ? 'Nur ich.' : `Wir sind zu ${persons}.`}</Text>
                  </View>
                  <Pressable
                    style={[s.stepper, persons <= 1 && { opacity: 0.35 }]}
                    disabled={persons <= 1}
                    onPress={() => setPersons((n) => Math.max(1, n - 1))}
                    accessibilityLabel="Eine Person weniger"
                    hitSlop={6}
                  >
                    <Text style={s.stepperText}>−</Text>
                  </Pressable>
                  <Text style={s.personsNo} accessibilityLabel={`${persons} Personen`}>
                    {persons}
                  </Text>
                  <Pressable
                    style={[s.stepper, persons >= 8 && { opacity: 0.35 }]}
                    disabled={persons >= 8}
                    onPress={() => setPersons((n) => Math.min(8, n + 1))}
                    accessibilityLabel="Eine Person mehr"
                    hitSlop={6}
                  >
                    <Text style={s.stepperText}>+</Text>
                  </Pressable>
                </View>

                <Section n="Erster Gang" title="Die Überlebenden" />
                <View style={s.addRow}>
                  <TextInput
                    style={[s.input, { flex: 1 }]}
                    value={input}
                    onChangeText={setInput}
                    onSubmitEditing={addItems}
                    placeholder="z. B. 2 Eier, halbe Zucchini, Reis"
                    placeholderTextColor={C.mut}
                    returnKeyType="done"
                    submitBehavior="submit"
                  />
                  <Pressable style={s.addBtn} onPress={addItems} accessibilityLabel="Hinzufügen">
                    <Text style={s.addBtnText}>+</Text>
                  </Pressable>
                </View>
                <View style={s.chips}>
                  {pantry.length === 0 && <Text style={s.empty}>Noch nichts eingetragen.</Text>}
                  {pantry.map((x, i) => (
                    <PopIn key={x} style={{ maxWidth: '100%' }}>
                      <Pressable style={s.chip} onPress={() => setPantry((p) => p.filter((_, j) => j !== i))} accessibilityLabel={`${x} entfernen`}>
                        <Text style={s.chipText} numberOfLines={1}>
                          {x}
                        </Text>
                        <Text style={s.chipX}>×</Text>
                      </Pressable>
                    </PopIn>
                  ))}
                </View>
                {pantry.length > 0 && (
                  <Pressable onPress={clearAll} style={[s.linkBtn, { alignSelf: 'center' }]} hitSlop={8}>
                    <Text style={s.link}>Alle entfernen</Text>
                  </Pressable>
                )}
                <Basics items={basics} onChange={setBasics} />
              </>
            )}

            {step === 1 && (
              <>
                <Section first n="Zweiter Gang" title="Wohin geht die Reise?" big />
                <Text style={s.note}>Such dir ein Ziel aus, die Reste kommen mit.</Text>
                <View style={s.list}>
                  {CUISINES.map((c) => (
                    <Pressable
                      key={c.key}
                      onPress={() => {
                        setCuisine(c.key);
                        go(2);
                      }}
                      style={s.listRow}
                    >
                      <Text style={[s.listTitle, cuisine === c.key && { color: C.red }]}>{c.label.toUpperCase()}</Text>
                      <Text style={s.listArrow}>{cuisine === c.key ? '●' : '→'}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {step === 2 && (
              <>
                <Section first n="Dritter Gang" title="Wie groß ist der Hunger?" big />
                <Text style={s.note}>
                  {pantry.length} Zutaten · {cuisineName}
                </Text>
                <View style={s.list}>
                  {TIMES.map((t) => (
                    <Pressable key={t.l} onPress={() => findRecipes(t.v)} style={s.listRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.listTitle, maxMinutes === t.v && { color: C.red }]}>{t.l.toUpperCase()}</Text>
                        <Text style={s.listSub}>{t.d}</Text>
                      </View>
                      <Text style={s.listArrow}>→</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {step === 3 && (
              <>
                <Section first n="Hauptgang" title="Heute gibt's …" big />
                <View style={s.metaBar}>
                  <Text style={s.metaCell}>
                    {persons} {persons === 1 ? 'Person' : 'Pers.'}
                  </Text>
                  <View style={s.tocDivider} />
                  <Text style={s.metaCell}>{cuisineName}</Text>
                  <View style={s.tocDivider} />
                  <Text style={s.metaCell}>{timeName}</Text>
                </View>
                {busy && (
                  <View style={{ alignItems: 'center', marginTop: 28, gap: 12 }}>
                    <Bob>
                      <PlateIllustration />
                    </Bob>
                    <ActivityIndicator color={C.red} />
                  </View>
                )}
                {!busy && !!note && <Text style={[s.note, { marginTop: 12 }]}>{note}</Text>}
                {!busy && results?.length === 0 && (
                  <View style={{ alignItems: 'center', marginTop: 16, gap: 10 }}>
                    <PlateIllustration />
                    <Text style={s.empty}>Mit diesen Zutaten passt nichts. Versuch eine andere Küche oder trag mehr ein.</Text>
                  </View>
                )}
                {!busy && !!results?.length && (
                  <>
                    <Text style={s.note}>Tipp auf ein Gericht, um die Zubereitung zu sehen.</Text>
                    <View style={s.grid}>
                      {results.map((r, i) => (
                        <FadeIn key={r.name + i} delay={i * 110} dy={22}>
                          <DishTile r={r} n={i + 1} onPress={() => setOpen(i)} />
                        </FadeIn>
                      ))}
                    </View>
                  </>
                )}
              </>
            )}
          </Animated.View>
        </ScrollView>

        <View style={s.footer}>
          {step > 0 ? (
            <Pressable onPress={() => go((step === 3 ? 2 : step - 1) as Step)} style={s.backBtn} hitSlop={8} disabled={busy}>
              <Text style={s.link}>Zurück</Text>
            </Pressable>
          ) : (
            <View />
          )}
          {step === 0 && (
            <Pressable style={[s.nextBtn, !pantry.length && { opacity: 0.4 }]} disabled={!pantry.length} onPress={() => go(1)}>
              <Text style={s.primaryText}>Weiter</Text>
            </Pressable>
          )}
          {step === 3 && !busy && (
            <Pressable style={s.nextBtn} onPress={() => go(0)}>
              <Text style={s.primaryText}>Neu starten</Text>
            </Pressable>
          )}
        </View>
      </KeyboardAvoidingView>

      <RecipeDetail r={open != null ? (results?.[open] ?? null) : null} n={(open ?? 0) + 1} persons={persons} onClose={() => setOpen(null)} />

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

function Section({ n, title, big, first }: { n: string; title: string; big?: boolean; first?: boolean }) {
  return (
    <View style={[s.sectionWrap, first && s.sectionFirst]}>
      <Text style={s.part}>{n}</Text>
      <Text style={[s.section, big && s.sectionBig]}>{title.toUpperCase()}</Text>
    </View>
  );
}

/** Grundausstattung: was immer im Haus ist. Eingeklappt nur eine Zeile, aufgeklappt bearbeitbar. */
function Basics({ items, onChange }: { items: string[]; onChange: (x: string[]) => void }) {
  const [editing, setEditing] = useState(false);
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
    <View style={s.basics}>
      <Pressable onPress={() => setEditing((e) => !e)} style={s.basicsHead} accessibilityRole="button" accessibilityState={{ expanded: editing }}>
        <View style={{ flex: 1 }}>
          <Text style={s.basicsTitle}>MEIN SCHATZKÄSTCHEN</Text>
          {!editing && (
            <Text style={s.basicsList} numberOfLines={2}>
              {items.length ? items.join(', ') : 'Nichts, nur Wasser'}
            </Text>
          )}
        </View>
        <Text style={s.link}>{editing ? 'Fertig' : 'Bearbeiten'}</Text>
      </Pressable>
      {editing && (
        <>
          <Text style={[s.note, { textAlign: 'left' }]}>Was du sowieso immer da hast, z. B. Nudeln, Reis oder Gewürze. Antippen entfernt.</Text>
          <View style={[s.chips, { justifyContent: 'flex-start' }]}>
            {items.map((x, i) => (
              <Pressable key={x + i} style={s.chipLine} onPress={() => onChange(items.filter((_, j) => j !== i))} accessibilityLabel={`${x} entfernen`}>
                <Text style={s.chipText} numberOfLines={1}>
                  {x}
                </Text>
                <Text style={s.chipX}>×</Text>
              </Pressable>
            ))}
          </View>
          <View style={[s.addRow, { marginTop: 10 }]}>
            <TextInput
              style={[s.input, { flex: 1 }]}
              value={text}
              onChangeText={setText}
              onSubmitEditing={add}
              placeholder="z. B. Nudeln, Reis, Paprikapulver"
              placeholderTextColor={C.mut}
              returnKeyType="done"
              submitBehavior="submit"
            />
            <Pressable style={s.addBtn} onPress={add} accessibilityLabel="Zur Grundausstattung hinzufügen">
              <Text style={s.addBtnText}>+</Text>
            </Pressable>
          </View>
          {!isDefault && (
            <Pressable onPress={() => onChange(BASICS)} style={s.linkBtn} hitSlop={8}>
              <Text style={[s.link, { color: C.mut }]}>Auf Standard zurücksetzen</Text>
            </Pressable>
          )}
        </>
      )}
    </View>
  );
}

/** Ein Rezeptvorschlag als Zeichnung; Antippen öffnet die Zubereitung. */
function DishTile({ r, n, onPress }: { r: Suggestion; n: number; onPress: () => void }) {
  const { width } = useWindowDimensions();
  const tileW = Math.floor((Math.min(width, 520) - 44 - 14) / 2);
  const press = usePressScale();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`${r.name}, Zubereitung öffnen`}
    >
      <Animated.View style={[s.tile, { width: tileW, transform: [{ scale: press.scale }] }]}>
        <DishArt kind={r.dish} width={tileW} height={Math.round(tileW * 0.75)} />
        <Text style={s.part}>Rezept {n}</Text>
        <Text style={s.tileName} numberOfLines={3}>
          {r.name.toUpperCase()}
        </Text>
        <Text style={s.tileMeta} numberOfLines={1}>
          {r.timeMinutes} Min · {r.cuisine}
        </Text>
        {r.missing.length > 0 && (
          <Text style={[s.tileMeta, { color: C.red }]} numberOfLines={1}>
            fehlt: {r.missing.join(', ')}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

/** Aufgeschlagene Rezeptseite: wie eine Doppelseite im Kochbuch. */
function RecipeDetail({ r, n, persons, onClose }: { r: Suggestion | null; n: number; persons: number; onClose: () => void }) {
  const { width } = useWindowDimensions();
  const artW = Math.min(Math.min(width, 520) - 44, 340);
  const no = String(n).padStart(2, '0');
  const ingredients = r
    ? [
        ...r.used.map((x) => ({ x, tag: 'da', tone: 'ink' as const })),
        ...r.missing.map((x) => ({ x, tag: 'fehlt', tone: 'red' as const })),
        ...r.basics.map((x) => ({ x, tag: 'Schatzkästchen', tone: 'mut' as const })),
      ]
    : [];
  return (
    <Modal visible={!!r} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {r && (
        <View style={{ flex: 1, backgroundColor: C.bg }}>
          <ScrollView contentContainerStyle={[s.page, { paddingTop: 0, paddingBottom: 56 }]}>
            {/* Kopf: rosa Fläche mit großer Nummer und Zeichnung */}
            <View style={s.dHero}>
              <View style={s.dHeroBar}>
                <Text style={s.dKicker}>REZEPT NR. {no}</Text>
                <Pressable onPress={onClose} hitSlop={10} style={s.dClose} accessibilityLabel="Rezept schließen">
                  <Text style={s.dCloseX}>×</Text>
                </Pressable>
              </View>
              <Text style={s.dBigNo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {no}
              </Text>
              <PopIn style={{ alignItems: 'center' }}>
                <DishArt kind={r.dish} width={artW} height={Math.round(artW * 0.75)} />
              </PopIn>
            </View>

            <FadeIn delay={120}>
              <Text style={s.dCuisine}>{r.cuisine}</Text>
              <Text style={s.dTitle}>{r.name.toUpperCase()}</Text>
            </FadeIn>

            <FadeIn delay={200} style={s.dStats}>
              <Stat value={String(r.timeMinutes)} label="Minuten" />
              <View style={s.dStatLine} />
              <Stat value={String(persons)} label={persons === 1 ? 'Person' : 'Personen'} />
              <View style={s.dStatLine} />
              <Stat value={String(r.steps.length)} label="Schritte" />
            </FadeIn>

            {!!r.why && (
              <FadeIn delay={280} style={s.dQuote}>
                <Text style={s.dQuoteMark}>“</Text>
                <Text style={s.dQuoteText}>{r.why}</Text>
              </FadeIn>
            )}

            <Section n="Kapitel I" title="Was du brauchst" />
            <View style={s.dList}>
              {ingredients.map((it, i) => (
                <View key={it.x + i} style={s.dIngRow}>
                  <Text style={[s.dIngName, it.tone === 'red' && { color: C.red }, it.tone === 'mut' && { color: C.mut }]}>{it.x}</Text>
                  <View style={s.dLeader} />
                  <Text style={[s.dIngTag, it.tone === 'red' && { color: C.red }]}>{it.tag}</Text>
                </View>
              ))}
            </View>

            <Section n="Kapitel II" title="So geht's" />
            {r.steps.map((st, i) => (
              <FadeIn key={i} delay={150 + i * 90} style={[s.dStep, i === r.steps.length - 1 && { borderBottomWidth: 0 }]}>
                <Text style={s.dStepNo}>{i + 1}</Text>
                <Text style={s.dStepText}>{st}</Text>
              </FadeIn>
            ))}

            <View style={s.dEnd}>
              <PlateIllustration />
              <Text style={s.dEndText}>Guten Appetit!</Text>
            </View>
          </ScrollView>
        </View>
      )}
    </Modal>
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
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <View style={s.modal}>
        <Text style={[s.section, s.sectionBig]}>EINSTELLUNGEN</Text>
        <Text style={s.label}>Anthropic API-Schlüssel</Text>
        <TextInput
          style={s.input}
          value={k}
          onChangeText={setK}
          placeholder="sk-ant-..."
          placeholderTextColor={C.mut}
          autoCapitalize="none"
          autoCorrect={false}
          secureTextEntry
        />
        <Text style={s.note}>
          Der Schlüssel wird nur verschlüsselt auf diesem iPhone gespeichert und direkt an Anthropic geschickt. Ohne Schlüssel nutzt die App die eingebaute
          Rezeptsammlung.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')} style={s.linkBtn} hitSlop={8}>
          <Text style={s.link}>Schlüssel erstellen</Text>
        </Pressable>
        {!!error && <Text style={[s.note, { color: C.red }]}>{error}</Text>}
        <Pressable
          style={[s.primary, { marginTop: 24 }]}
          onPress={async () => {
            try {
              await props.onSave(k.trim());
            } catch {
              setError('Der Schlüssel konnte nicht gespeichert werden. Bitte versuch es noch einmal.');
            }
          }}
        >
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
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    backgroundColor: C.bg,
    minHeight: 72,
  },
  backBtn: { minHeight: 44, justifyContent: 'center' },
  nextBtn: {
    backgroundColor: C.red,
    borderRadius: 2,
    minHeight: 52,
    paddingHorizontal: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: { flex: 1, padding: 22, paddingTop: 32, backgroundColor: C.bg },
  tocBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    minHeight: 52,
  },
  brand: {
    fontFamily: F.display,
    fontSize: 28,
    lineHeight: 30,
    color: C.red,
    letterSpacing: 0.5,
    paddingTop: 4,
  },
  tocLabel: { fontFamily: F.italic, fontSize: 14, color: C.mut },
  tocDivider: {
    width: HAIRLINE,
    alignSelf: 'stretch',
    backgroundColor: C.line,
    marginHorizontal: 12,
  },
  tocBtn: { minHeight: 44, justifyContent: 'center' },
  heroArt: { alignItems: 'center', marginTop: 18, marginHorizontal: -10 },
  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 12,
  },
  h1: {
    fontFamily: F.display,
    fontSize: 64,
    lineHeight: 60,
    color: C.red,
    letterSpacing: -0.5,
    paddingTop: 6,
    flexShrink: 1,
  },
  tagline: {
    fontFamily: F.display,
    fontSize: 21,
    lineHeight: 23,
    color: C.red,
    textAlign: 'left',
    marginTop: 8,
  },
  lead: {
    fontFamily: F.body,
    fontSize: 17,
    lineHeight: 26,
    color: C.ink,
    marginTop: 16,
  },
  sectionFirst: { marginTop: 14, borderTopWidth: 0, paddingTop: 8 },
  sectionWrap: {
    marginTop: 30,
    marginBottom: 10,
    alignItems: 'center',
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingTop: 16,
  },
  part: { fontFamily: F.body, fontSize: 13, color: C.ink, textAlign: 'center' },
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
  addRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  input: {
    fontFamily: F.body,
    fontSize: 17,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    paddingHorizontal: 2,
    height: 48,
    color: C.ink,
    backgroundColor: 'transparent',
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 999,
    borderWidth: HAIRLINE,
    borderColor: C.red,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  addBtnText: { color: C.red, fontSize: 24, marginTop: -2 },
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
    paddingVertical: 7,
    paddingLeft: 14,
    paddingRight: 11,
    gap: 6,
    backgroundColor: C.pink,
  },
  chipText: { fontFamily: F.body, fontSize: 15, color: C.ink, flexShrink: 1 },
  chipX: { fontSize: 17, color: C.red },
  empty: {
    fontFamily: F.italic,
    color: C.mut,
    fontSize: 15,
    textAlign: 'center',
  },
  linkBtn: {
    alignSelf: 'flex-start',
    minHeight: 32,
    justifyContent: 'center',
    marginTop: 8,
  },
  link: {
    fontFamily: F.semibold,
    color: C.red,
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  opt: {
    borderWidth: HAIRLINE,
    borderColor: C.line,
    borderRadius: 999,
    paddingHorizontal: 15,
    minHeight: 40,
    justifyContent: 'center',
  },
  optOn: { backgroundColor: C.red, borderColor: C.red },
  optText: { fontFamily: F.body, fontSize: 15, color: C.ink },
  optTextOn: { color: C.paper },
  basics: {
    marginTop: 26,
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 10,
  },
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
    justifyContent: 'space-between',
    rowGap: 22,
    marginTop: 14,
  },
  tile: {
    alignItems: 'center',
    paddingBottom: 6,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
  },
  tileName: {
    fontFamily: F.display,
    fontSize: 24,
    lineHeight: 25,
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
  dHeroBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, zIndex: 2 },
  dKicker: { fontFamily: F.semibold, fontSize: 12, letterSpacing: 2.5, color: C.ink },
  dClose: { width: 44, height: 44, borderRadius: 999, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
  dCloseX: { fontSize: 26, color: C.red, marginTop: -3 },
  dBigNo: { position: 'absolute', right: -6, bottom: -40, fontFamily: F.display, fontSize: 220, lineHeight: 220, color: '#EDA08F' },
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
  detailBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 6,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    marginHorizontal: 0,
  },
  detailHead: {
    fontFamily: F.display,
    fontSize: 26,
    lineHeight: 28,
    color: C.ink,
    marginTop: 24,
    marginBottom: 4,
    paddingTop: 2,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    paddingBottom: 4,
  },
  primary: {
    backgroundColor: C.red,
    borderRadius: 2,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 26,
  },
  primaryText: {
    fontFamily: F.display,
    color: C.paper,
    fontSize: 26,
    letterSpacing: 0.5,
  },
  src: {
    fontFamily: F.italic,
    fontSize: 13,
    color: C.mut,
    marginTop: 8,
    textAlign: 'center',
  },
  note: {
    fontFamily: F.body,
    fontSize: 14,
    color: C.mut,
    marginVertical: 6,
    lineHeight: 20,
    textAlign: 'center',
  },
  h3: {
    fontFamily: F.display,
    fontSize: 34,
    lineHeight: 35,
    color: C.red,
    textAlign: 'center',
    marginTop: 4,
    paddingTop: 4,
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
  why: {
    fontFamily: F.italic,
    fontSize: 15,
    color: C.ink,
    marginTop: 12,
    lineHeight: 22,
    textAlign: 'center',
  },
  ing: { fontFamily: F.body, fontSize: 15, color: C.ink, paddingVertical: 3 },
  stepRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  stepNo: {
    fontFamily: F.display,
    fontSize: 28,
    color: C.red,
    width: 22,
    lineHeight: 28,
  },
  step: {
    flex: 1,
    fontFamily: F.body,
    fontSize: 15,
    color: C.ink,
    lineHeight: 22,
  },
});
