import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { Lora_400Regular, Lora_400Regular_Italic, Lora_600SemiBold, Lora_700Bold } from '@expo-google-fonts/lora';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import type { ScrollViewInstance } from 'react-native';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { HeroIllustration, PlateIllustration } from './src/Illustration';
import { AiError, suggestWithClaude } from './src/claude';
import { BASICS, CUISINES, CuisineKey, matchLocal, Suggestion } from './src/recipes';
import { loadApiKey, loadState, saveApiKey, saveState } from './src/storage';
import { C, F, HAIRLINE } from './src/theme';

const TIMES = [
  { v: 0, l: 'egal' },
  { v: 20, l: '≤ 20 Min' },
  { v: 40, l: '≤ 40 Min' },
];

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
  const [pantry, setPantry] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [cuisine, setCuisine] = useState<CuisineKey>('alle');
  const [maxMinutes, setMaxMinutes] = useState(0);
  const [basicsAvailable, setBasicsAvailable] = useState(true);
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
        setBasicsAvailable(st.basicsAvailable);
      }
      setApiKey(k);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) saveState({ pantry, cuisine, maxMinutes, basicsAvailable });
  }, [loaded, pantry, cuisine, maxMinutes, basicsAvailable]);

  function addItems() {
    const parts = input.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);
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

  function showResults(list: Suggestion[], text: string) {
    setResults(list);
    setNote(text);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
  }

  async function findRecipes() {
    if (!pantry.length) return showResults([], 'Trag zuerst ein paar Zutaten ein.');
    const opts = { cuisine, maxMinutes, basicsAvailable };
    if (!apiKey) {
      return showResults(
        matchLocal(pantry, opts),
        'Aus der eingebauten Sammlung. Hinterlege in den Einstellungen einen API-Schlüssel für KI-Rezepte.',
      );
    }
    setBusy(true);
    setResults(null);
    try {
      const r = await suggestWithClaude({ apiKey, pantry, ...opts });
      showResults(r, `KI-Vorschläge für ${pantry.length} Zutaten.`);
    } catch (e) {
      const msg = e instanceof AiError ? e.message : 'Unbekannter Fehler.';
      showResults(matchLocal(pantry, opts), `${msg} Deshalb Vorschläge aus der eingebauten Sammlung.`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <View style={s.tocBar}>
            <Text style={s.tocLabel}>Resteküche</Text>
            <View style={s.tocDivider} />
            <Pressable onPress={() => setSettingsOpen(true)} style={s.tocBtn} accessibilityLabel="Einstellungen" hitSlop={8}>
              <Text style={s.tocLabel}>Einstellungen</Text>
            </Pressable>
          </View>
          <View style={s.heroArt}>
            <HeroIllustration width={340} height={140} />
          </View>
          <View style={s.hero}>
            <Text style={s.h1}>{'WAS NOCH\nDA IST'}</Text>
            <Text style={s.tagline}>{'Rezepte für\ndie letzten\nReste'}</Text>
          </View>
          <Text style={s.lead}>Trag ein, was noch übrig ist, auch wenn es nach wenig aussieht. Daraus wird ein Essen.</Text>

          <Section n="I" title="Deine Vorräte" />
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
              <Pressable
                key={x + i}
                style={s.chip}
                onPress={() => setPantry((p) => p.filter((_, j) => j !== i))}
                accessibilityLabel={`${x} entfernen`}
              >
                <Text style={s.chipText} numberOfLines={1}>
                  {x}
                </Text>
                <Text style={s.chipX}>×</Text>
              </Pressable>
            ))}
          </View>
          {pantry.length > 0 && (
            <Pressable onPress={clearAll} style={s.linkBtn} hitSlop={8}>
              <Text style={s.link}>Alle entfernen</Text>
            </Pressable>
          )}

          <Section n="II" title="Richtung" />
          <View style={s.chips}>
            {CUISINES.map((c) => (
              <Pressable key={c.key} onPress={() => setCuisine(c.key)} style={[s.opt, cuisine === c.key && s.optOn]}>
                <Text style={[s.optText, cuisine === c.key && s.optTextOn]}>{c.label}</Text>
              </Pressable>
            ))}
          </View>

          <Section n="III" title="Zeit" />
          <View style={s.chips}>
            {TIMES.map((t) => (
              <Pressable key={t.v} onPress={() => setMaxMinutes(t.v)} style={[s.opt, maxMinutes === t.v && s.optOn]}>
                <Text style={[s.optText, maxMinutes === t.v && s.optTextOn]}>{t.l}</Text>
              </Pressable>
            ))}
          </View>

          <View style={s.switchRow}>
            <Text style={s.switchText}>{BASICS.join(', ')} sind da</Text>
            <Switch value={basicsAvailable} onValueChange={setBasicsAvailable} trackColor={{ true: C.red, false: '#D9CFB6' }} />
          </View>

          <Pressable style={[s.primary, busy && { opacity: 0.7 }]} onPress={findRecipes} disabled={busy}>
            {busy ? <ActivityIndicator color={C.bg} /> : <Text style={s.primaryText}>Rezepte finden</Text>}
          </Pressable>
          <Text style={s.src}>{busy ? 'Claude denkt nach …' : apiKey ? 'Rezepte von Claude' : 'Eingebaute Sammlung (kein API-Schlüssel)'}</Text>

          {results && (
            <View style={{ marginTop: 32 }}>
              <Section n="IV" title="Heute auf dem Tisch" big />
              {!!note && <Text style={s.note}>{note}</Text>}
              {results.length === 0 && <PlateIllustration />}
              {results.length === 0 && pantry.length > 0 && (
                <Text style={s.empty}>Mit diesen Zutaten und Filtern passt nichts. Versuch eine andere Richtung oder trag mehr ein.</Text>
              )}
              {results.map((r, i) => (
                <RecipeCard key={r.name + i} r={r} n={i + 1} />
              ))}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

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

function Section({ n, title, big }: { n: string; title: string; big?: boolean }) {
  return (
    <View style={s.sectionWrap}>
      <Text style={s.part}>Teil {n}</Text>
      <Text style={[s.section, big && s.sectionBig]}>{title.toUpperCase()}</Text>
    </View>
  );
}

function RecipeCard({ r, n }: { r: Suggestion; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.card}>
      <Text style={s.part}>Rezept {n}</Text>
      <Text style={s.h3}>{r.name.toUpperCase()}</Text>
      <View style={s.metaBar}>
        <Text style={s.metaCell} numberOfLines={1}>
          {r.cuisine}
        </Text>
        <View style={s.tocDivider} />
        <Text style={s.metaCell}>{r.timeMinutes} Min</Text>
        <View style={s.tocDivider} />
        <Text style={s.metaCell} numberOfLines={1}>
          {r.portions}
        </Text>
      </View>
      {!!r.why && <Text style={s.why}>{r.why}</Text>}
      <View style={{ marginTop: 6 }}>
        {r.used.map((x, i) => (
          <Text key={'u' + i} style={s.ing}>
            <Text style={{ color: C.red }}>●  </Text>
            {x}
          </Text>
        ))}
        {r.missing.map((x, i) => (
          <Text key={'m' + i} style={[s.ing, { color: C.red }]}>
            ○  {x} <Text style={{ color: C.mut, fontFamily: F.italic }}>fehlt</Text>
          </Text>
        ))}
        {r.basics.length > 0 && <Text style={[s.ing, { color: C.mut, fontFamily: F.italic }]}>dazu {r.basics.join(', ')}</Text>}
      </View>
      <Pressable onPress={() => setOpen((o) => !o)} style={s.linkBtn} hitSlop={8}>
        <Text style={s.link}>{open ? 'Zubereitung ausblenden' : 'Zubereitung zeigen'}</Text>
      </Pressable>
      {open &&
        r.steps.map((st, i) => (
          <View key={i} style={s.stepRow}>
            <Text style={s.stepNo}>{i + 1}</Text>
            <Text style={s.step}>{st}</Text>
          </View>
        ))}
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
          Der Schlüssel wird nur verschlüsselt auf diesem iPhone gespeichert und direkt an Anthropic geschickt. Ohne Schlüssel nutzt die App die
          eingebaute Rezeptsammlung.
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
  page: { paddingHorizontal: 22, paddingTop: 6, paddingBottom: 64, backgroundColor: C.bg, flexGrow: 1 },
  modal: { flex: 1, padding: 22, paddingTop: 32, backgroundColor: C.bg },
  tocBar: { flexDirection: 'row', alignItems: 'center', borderTopWidth: HAIRLINE, borderBottomWidth: HAIRLINE, borderColor: C.line, minHeight: 44 },
  tocLabel: { fontFamily: F.body, fontSize: 14, color: C.ink, paddingHorizontal: 4 },
  tocDivider: { width: HAIRLINE, alignSelf: 'stretch', backgroundColor: C.line, marginHorizontal: 12 },
  tocBtn: { minHeight: 44, justifyContent: 'center', flex: 1 },
  heroArt: { alignItems: 'center', marginTop: 18, marginHorizontal: -10 },
  hero: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 14, gap: 12 },
  h1: { fontFamily: F.display, fontSize: 64, lineHeight: 60, color: C.red, letterSpacing: -0.5, paddingTop: 6, flexShrink: 1 },
  tagline: { fontFamily: F.display, fontSize: 21, lineHeight: 23, color: C.red, textAlign: 'left', marginTop: 8 },
  lead: { fontFamily: F.body, fontSize: 17, lineHeight: 26, color: C.ink, marginTop: 16 },
  sectionWrap: { marginTop: 30, marginBottom: 10, alignItems: 'center', borderTopWidth: HAIRLINE, borderColor: C.line, paddingTop: 16 },
  part: { fontFamily: F.body, fontSize: 13, color: C.ink, textAlign: 'center' },
  section: { fontFamily: F.display, fontSize: 34, lineHeight: 36, color: C.ink, textAlign: 'center', marginTop: 4, paddingTop: 4 },
  sectionBig: { fontSize: 42, lineHeight: 44, color: C.red },
  label: { fontFamily: F.semibold, fontSize: 15, color: C.ink, marginTop: 24, marginBottom: 10 },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    fontFamily: F.body,
    fontSize: 16,
    borderWidth: HAIRLINE,
    borderColor: C.line,
    borderRadius: 2,
    paddingHorizontal: 12,
    height: 48,
    color: C.ink,
    backgroundColor: C.paper,
  },
  addBtn: { width: 48, height: 48, borderRadius: 2, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: C.paper, fontSize: 26, marginTop: -2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10, justifyContent: 'center' },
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
  empty: { fontFamily: F.italic, color: C.mut, fontSize: 15, textAlign: 'center' },
  linkBtn: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', marginTop: 8 },
  link: { fontFamily: F.semibold, color: C.red, fontSize: 15, textDecorationLine: 'underline' },
  opt: { borderWidth: HAIRLINE, borderColor: C.line, borderRadius: 999, paddingHorizontal: 15, minHeight: 40, justifyContent: 'center' },
  optOn: { backgroundColor: C.red, borderColor: C.red },
  optText: { fontFamily: F.body, fontSize: 15, color: C.ink },
  optTextOn: { color: C.paper },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 26,
    gap: 12,
    borderTopWidth: HAIRLINE,
    borderBottomWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 10,
  },
  switchText: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink },
  primary: { backgroundColor: C.red, borderRadius: 2, minHeight: 56, alignItems: 'center', justifyContent: 'center', marginTop: 26 },
  primaryText: { fontFamily: F.display, color: C.paper, fontSize: 26, letterSpacing: 0.5 },
  src: { fontFamily: F.italic, fontSize: 13, color: C.mut, marginTop: 8, textAlign: 'center' },
  note: { fontFamily: F.body, fontSize: 14, color: C.mut, marginVertical: 6, lineHeight: 20, textAlign: 'center' },
  card: { marginTop: 22, paddingTop: 20, borderTopWidth: HAIRLINE, borderColor: C.line },
  h3: { fontFamily: F.display, fontSize: 34, lineHeight: 35, color: C.red, textAlign: 'center', marginTop: 4, paddingTop: 4 },
  metaBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderTopWidth: HAIRLINE, borderBottomWidth: HAIRLINE, borderColor: C.line, minHeight: 36, marginTop: 12 },
  metaCell: { fontFamily: F.body, fontSize: 13, color: C.ink, flexShrink: 1 },
  why: { fontFamily: F.italic, fontSize: 15, color: C.ink, marginTop: 12, lineHeight: 22, textAlign: 'center' },
  ing: { fontFamily: F.body, fontSize: 15, color: C.ink, paddingVertical: 3 },
  stepRow: { flexDirection: 'row', gap: 12, marginTop: 12 },
  stepNo: { fontFamily: F.display, fontSize: 28, color: C.red, width: 22, lineHeight: 28 },
  step: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink, lineHeight: 22 },
});
