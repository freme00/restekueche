import { DMSerifDisplay_400Regular } from '@expo-google-fonts/dm-serif-display';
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
import { Illustration } from './src/Illustration';
import { AiError, suggestWithClaude } from './src/claude';
import { BASICS, CUISINES, CuisineKey, matchLocal, Suggestion } from './src/recipes';
import { loadApiKey, loadState, saveApiKey, saveState } from './src/storage';
import { C, F } from './src/theme';

const TIMES = [
  { v: 0, l: 'egal' },
  { v: 20, l: '≤ 20 Min' },
  { v: 40, l: '≤ 40 Min' },
];

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    DMSerifDisplay_400Regular,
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
          <View style={s.topRow}>
            <Text style={s.kicker}>Rezepte für das, was noch da ist</Text>
            <Pressable onPress={() => setSettingsOpen(true)} style={s.gear} accessibilityLabel="Einstellungen" hitSlop={8}>
              <Text style={s.gearText}>Einstellungen</Text>
            </Pressable>
          </View>
          <View style={s.hero}>
            <Text style={s.h1}>Resteküche</Text>
            <Illustration width={132} height={96} />
          </View>
          <Text style={s.lead}>Trag ein, was noch übrig ist, auch wenn es nach wenig aussieht. Daraus wird ein Essen.</Text>

          <View style={s.rule} />

          <Text style={s.section}>Deine Vorräte</Text>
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

          <Text style={s.section}>Richtung</Text>
          <View style={s.chips}>
            {CUISINES.map((c) => (
              <Pressable key={c.key} onPress={() => setCuisine(c.key)} style={[s.opt, cuisine === c.key && s.optOn]}>
                <Text style={[s.optText, cuisine === c.key && s.optTextOn]}>{c.label}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.section}>Zeit</Text>
          <View style={s.chips}>
            {TIMES.map((t) => (
              <Pressable key={t.v} onPress={() => setMaxMinutes(t.v)} style={[s.opt, maxMinutes === t.v && s.optOn]}>
                <Text style={[s.optText, maxMinutes === t.v && s.optTextOn]}>{t.l}</Text>
              </Pressable>
            ))}
          </View>

          <View style={s.switchRow}>
            <Text style={s.switchText}>{BASICS.join(', ')} sind da</Text>
            <Switch value={basicsAvailable} onValueChange={setBasicsAvailable} trackColor={{ true: C.red, false: C.line }} />
          </View>

          <Pressable style={[s.primary, busy && { opacity: 0.7 }]} onPress={findRecipes} disabled={busy}>
            {busy ? <ActivityIndicator color={C.bg} /> : <Text style={s.primaryText}>Rezepte finden</Text>}
          </Pressable>
          <Text style={s.src}>{busy ? 'Claude denkt nach …' : apiKey ? 'Rezepte von Claude' : 'Eingebaute Sammlung (kein API-Schlüssel)'}</Text>

          {results && (
            <View style={{ marginTop: 32 }}>
              <View style={s.rule} />
              <Text style={s.h2}>Heute auf dem Tisch</Text>
              {!!note && <Text style={s.note}>{note}</Text>}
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

function RecipeCard({ r, n }: { r: Suggestion; n: number }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.card}>
      <Text style={s.cardNo}>No. {n}</Text>
      <Text style={s.h3}>{r.name}</Text>
      <Text style={s.meta}>
        {[r.cuisine, `${r.timeMinutes} Min`, r.portions].filter(Boolean).join('  ·  ')}
      </Text>
      {!!r.why && <Text style={s.why}>{r.why}</Text>}
      <View style={s.thinRule} />
      {r.used.map((x, i) => (
        <Text key={'u' + i} style={s.ing}>
          <Text style={{ color: C.red, fontFamily: F.bold }}>✓ </Text>
          {x}
        </Text>
      ))}
      {r.missing.map((x, i) => (
        <Text key={'m' + i} style={[s.ing, { color: C.red }]}>
          + {x} <Text style={{ color: C.mut }}>(fehlt)</Text>
        </Text>
      ))}
      {r.basics.length > 0 && <Text style={[s.ing, { color: C.mut }]}>Basics: {r.basics.join(', ')}</Text>}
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
        <Text style={s.h2}>Einstellungen</Text>
        <Text style={s.section}>Anthropic API-Schlüssel</Text>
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
  page: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 64, backgroundColor: C.bg, flexGrow: 1 },
  modal: { flex: 1, padding: 22, paddingTop: 32, backgroundColor: C.bg },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  kicker: { fontFamily: F.italic, fontSize: 15, color: C.red, flexShrink: 1 },
  gear: { minHeight: 44, justifyContent: 'center', paddingLeft: 12 },
  gearText: { fontFamily: F.semibold, fontSize: 14, color: C.red, textDecorationLine: 'underline' },
  hero: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 4 },
  h1: { fontFamily: F.display, fontSize: 46, lineHeight: 50, color: C.red, flexShrink: 1 },
  lead: { fontFamily: F.body, fontSize: 17, lineHeight: 25, color: C.ink, marginTop: 12 },
  rule: { height: 2, backgroundColor: C.red, marginTop: 22, marginBottom: 4 },
  thinRule: { height: 1, backgroundColor: C.line, marginVertical: 10 },
  section: { fontFamily: F.display, fontSize: 22, color: C.ink, marginTop: 22, marginBottom: 10 },
  addRow: { flexDirection: 'row', gap: 8 },
  input: {
    fontFamily: F.body,
    fontSize: 16,
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: 4,
    paddingHorizontal: 12,
    height: 48,
    color: C.ink,
    backgroundColor: C.paper,
  },
  addBtn: { width: 48, height: 48, borderRadius: 4, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { color: C.bg, fontSize: 26, marginTop: -2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    borderWidth: 1.5,
    borderColor: C.red,
    borderRadius: 999,
    paddingVertical: 6,
    paddingLeft: 12,
    paddingRight: 10,
    gap: 6,
    backgroundColor: C.paper,
  },
  chipText: { fontFamily: F.body, fontSize: 15, color: C.ink, flexShrink: 1 },
  chipX: { fontSize: 17, color: C.red },
  empty: { fontFamily: F.italic, color: C.mut, fontSize: 15 },
  linkBtn: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center', marginTop: 6 },
  link: { fontFamily: F.semibold, color: C.red, fontSize: 15, textDecorationLine: 'underline' },
  opt: { borderWidth: 1.5, borderColor: C.line, borderRadius: 999, paddingHorizontal: 15, minHeight: 40, justifyContent: 'center', backgroundColor: C.paper },
  optOn: { backgroundColor: C.red, borderColor: C.red },
  optText: { fontFamily: F.semibold, fontSize: 15, color: C.ink },
  optTextOn: { color: C.bg },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, gap: 12 },
  switchText: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink },
  primary: { backgroundColor: C.red, borderRadius: 4, minHeight: 54, alignItems: 'center', justifyContent: 'center', marginTop: 24 },
  primaryText: { fontFamily: F.display, color: C.bg, fontSize: 21 },
  src: { fontFamily: F.italic, fontSize: 13, color: C.mut, marginTop: 8, textAlign: 'center' },
  h2: { fontFamily: F.display, fontSize: 32, color: C.red, marginTop: 14, marginBottom: 4 },
  note: { fontFamily: F.body, fontSize: 14, color: C.mut, marginVertical: 6, lineHeight: 20 },
  card: { borderWidth: 1.5, borderColor: C.red, borderRadius: 4, padding: 18, marginTop: 16, backgroundColor: C.paper },
  cardNo: { fontFamily: F.italic, fontSize: 14, color: C.red },
  h3: { fontFamily: F.display, fontSize: 25, lineHeight: 30, color: C.ink, marginTop: 2 },
  meta: { fontFamily: F.semibold, fontSize: 13, color: C.mut, marginTop: 6 },
  why: { fontFamily: F.italic, fontSize: 15, color: C.ink, marginTop: 8, lineHeight: 21 },
  ing: { fontFamily: F.body, fontSize: 15, color: C.ink, paddingVertical: 2 },
  stepRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  stepNo: { fontFamily: F.display, fontSize: 20, color: C.red, width: 20, lineHeight: 22 },
  step: { flex: 1, fontFamily: F.body, fontSize: 15, color: C.ink, lineHeight: 22 },
});
