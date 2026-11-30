import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import type { ScrollViewInstance } from 'react-native';
import { AiError, suggestWithClaude } from './src/claude';
import { BASICS, CUISINES, CuisineKey, matchLocal, Suggestion } from './src/recipes';
import { loadApiKey, loadState, saveApiKey, saveState } from './src/storage';

const C = {
  bg: '#ffffff',
  ink: '#18201a',
  mut: '#5b665d',
  green: '#2d6a3e',
  greenBg: '#e6f2e8',
  tomato: '#d9412a',
  saff: '#fbe7b8',
  line: '#d9e2da',
  card: '#fbfcfb',
};

const TIMES = [
  { v: 0, l: 'egal' },
  { v: 20, l: '≤ 20 Min' },
  { v: 40, l: '≤ 40 Min' },
];

export default function App() {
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
      const [s, k] = await Promise.all([loadState(), loadApiKey()]);
      if (s) {
        setPantry(s.pantry);
        setCuisine(s.cuisine);
        setMaxMinutes(s.maxMinutes);
        setBasicsAvailable(s.basicsAvailable);
      }
      setApiKey(k);
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded) saveState({ pantry, cuisine, maxMinutes, basicsAvailable });
  }, [loaded, pantry, cuisine, maxMinutes, basicsAvailable]);

  function addItems() {
    const parts = input.split(/[,;\n]/).map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    setPantry((p) => [...p, ...parts.filter((x) => !p.some((y) => y.toLowerCase() === x.toLowerCase()))]);
    setInput('');
  }

  async function findRecipes() {
    if (!pantry.length) {
      setResults([]);
      setNote('Trag zuerst ein paar Zutaten ein.');
      return;
    }
    const opts = { cuisine, maxMinutes, basicsAvailable };
    if (!apiKey) {
      setResults(matchLocal(pantry, opts));
      setNote('Aus der eingebauten Sammlung. Hinterlege in den Einstellungen einen API-Schlüssel für KI-Rezepte.');
      return;
    }
    setBusy(true);
    setNote('');
    try {
      const r = await suggestWithClaude({ apiKey, pantry, ...opts });
      setResults(r);
      setNote(`KI-Vorschläge für ${pantry.length} Zutaten.`);
    } catch (e) {
      const msg = e instanceof AiError ? e.message : 'Unbekannter Fehler.';
      setResults(matchLocal(pantry, opts));
      setNote(`${msg} Deshalb Vorschläge aus der eingebauten Sammlung.`);
    } finally {
      setBusy(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 150);
    }
  }

  return (
    <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView ref={scrollRef} contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
          <View style={s.header}>
            <Text style={s.h1}>Resteküche</Text>
            <Pressable onPress={() => setSettingsOpen(true)} style={s.gear} accessibilityLabel="Einstellungen">
              <Text style={{ fontSize: 22 }}>⚙︎</Text>
            </Pressable>
          </View>
          <Text style={s.lead}>Trag ein, was noch da ist. Du bekommst Rezepte, die genau damit funktionieren.</Text>

          <View style={s.panel}>
            <Text style={s.label}>Deine Vorräte</Text>
            <View style={s.addRow}>
              <TextInput
                style={s.input}
                value={input}
                onChangeText={setInput}
                onSubmitEditing={addItems}
                placeholder="z. B. 2 Eier, halbe Zucchini, Reis"
                placeholderTextColor={C.mut}
                returnKeyType="done"
                blurOnSubmit={false}
              />
              <Pressable style={s.btn} onPress={addItems}>
                <Text style={s.btnText}>+</Text>
              </Pressable>
            </View>
            <View style={s.chips}>
              {pantry.length === 0 && <Text style={s.empty}>Noch nichts eingetragen.</Text>}
              {pantry.map((x, i) => (
                <Pressable key={x + i} style={s.chip} onPress={() => setPantry((p) => p.filter((_, j) => j !== i))}>
                  <Text style={s.chipText}>{x}</Text>
                  <Text style={s.chipX}>×</Text>
                </Pressable>
              ))}
            </View>
            {pantry.length > 0 && (
              <Pressable onPress={() => setPantry([])}>
                <Text style={s.link}>Alle entfernen</Text>
              </Pressable>
            )}

            <Text style={[s.label, { marginTop: 18 }]}>Richtung</Text>
            <View style={s.chips}>
              {CUISINES.map((c) => (
                <Pressable key={c.key} onPress={() => setCuisine(c.key)} style={[s.opt, cuisine === c.key && s.optOn]}>
                  <Text style={[s.optText, cuisine === c.key && s.optTextOn]}>{c.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={[s.label, { marginTop: 18 }]}>Zeit</Text>
            <View style={s.chips}>
              {TIMES.map((t) => (
                <Pressable key={t.v} onPress={() => setMaxMinutes(t.v)} style={[s.opt, maxMinutes === t.v && s.optOn]}>
                  <Text style={[s.optText, maxMinutes === t.v && s.optTextOn]}>{t.l}</Text>
                </Pressable>
              ))}
            </View>

            <View style={s.switchRow}>
              <Text style={s.switchText}>{BASICS.join(', ')} sind da</Text>
              <Switch value={basicsAvailable} onValueChange={setBasicsAvailable} trackColor={{ true: C.green }} />
            </View>

            <Pressable style={[s.primary, busy && { opacity: 0.6 }]} onPress={findRecipes} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Rezepte finden</Text>}
            </Pressable>
            <Text style={s.src}>{apiKey ? 'Rezepte von Claude' : 'Eingebaute Sammlung (kein API-Schlüssel)'}</Text>
          </View>

          {results && (
            <View style={{ marginTop: 28 }}>
              <Text style={s.h2}>Vorschläge</Text>
              {!!note && <Text style={s.note}>{note}</Text>}
              {results.length === 0 && pantry.length > 0 && (
                <Text style={s.empty}>Mit diesen Zutaten und Filtern passt nichts. Versuch eine andere Richtung oder trag mehr ein.</Text>
              )}
              {results.map((r, i) => (
                <RecipeCard key={r.name + i} r={r} />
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

function RecipeCard({ r }: { r: Suggestion }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={s.card}>
      <Text style={s.h3}>{r.name}</Text>
      <View style={[s.chips, { marginTop: 6 }]}>
        <Text style={s.tag}>{r.cuisine}</Text>
        <Text style={[s.tag, { backgroundColor: C.saff }]}>{r.timeMinutes} Min</Text>
        <Text style={s.tag}>{r.portions}</Text>
      </View>
      {!!r.why && <Text style={s.note}>{r.why}</Text>}
      {r.used.map((x) => (
        <Text key={'u' + x} style={s.ing}>
          <Text style={{ color: C.green, fontWeight: '700' }}>✓ </Text>
          {x}
        </Text>
      ))}
      {r.missing.map((x) => (
        <Text key={'m' + x} style={[s.ing, { color: C.tomato }]}>
          + {x} <Text style={{ color: C.mut }}>(fehlt, weglassbar)</Text>
        </Text>
      ))}
      {r.basics.length > 0 && <Text style={[s.ing, { color: C.mut }]}>Basics: {r.basics.join(', ')}</Text>}
      <Pressable onPress={() => setOpen((o) => !o)} style={{ marginTop: 10 }}>
        <Text style={s.link}>{open ? 'Zubereitung ausblenden' : 'Zubereitung zeigen'}</Text>
      </Pressable>
      {open &&
        r.steps.map((st, i) => (
          <Text key={i} style={s.step}>
            {i + 1}. {st}
          </Text>
        ))}
    </View>
  );
}

function Settings(props: { visible: boolean; apiKey: string; onClose: () => void; onSave: (k: string) => void }) {
  const [k, setK] = useState(props.apiKey);
  useEffect(() => setK(props.apiKey), [props.apiKey, props.visible]);
  return (
    <Modal visible={props.visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      <View style={[s.page, { paddingTop: 28 }]}>
        <Text style={s.h2}>Einstellungen</Text>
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
          Der Schlüssel wird nur verschlüsselt auf diesem iPhone gespeichert und direkt an Anthropic geschickt. Ohne Schlüssel nutzt die App
          die eingebaute Rezeptsammlung.
        </Text>
        <Pressable onPress={() => Linking.openURL('https://platform.claude.com/settings/keys')}>
          <Text style={s.link}>Schlüssel erstellen</Text>
        </Pressable>
        <Pressable style={[s.primary, { marginTop: 24 }]} onPress={() => props.onSave(k.trim())}>
          <Text style={s.primaryText}>Speichern</Text>
        </Pressable>
        <Pressable style={{ marginTop: 16, alignSelf: 'center' }} onPress={props.onClose}>
          <Text style={s.link}>Abbrechen</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  page: { padding: 20, paddingBottom: 60, backgroundColor: C.bg, flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontSize: 38, fontWeight: '800', color: C.ink, letterSpacing: -0.8 },
  gear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  lead: { fontSize: 16, color: C.mut, marginTop: 4, marginBottom: 18, lineHeight: 22 },
  panel: { borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 16, backgroundColor: C.card },
  label: { fontSize: 15, fontWeight: '600', color: C.ink, marginBottom: 8 },
  addRow: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, fontSize: 16, borderWidth: 1.5, borderColor: C.line, borderRadius: 10, paddingHorizontal: 12, minHeight: 46, color: C.ink, backgroundColor: C.bg },
  btn: { width: 46, height: 46, borderRadius: 10, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: '#fff', fontSize: 24, fontWeight: '600', marginTop: -2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.greenBg, borderRadius: 999, paddingVertical: 7, paddingLeft: 12, paddingRight: 10, gap: 6 },
  chipText: { fontSize: 15, color: C.ink },
  chipX: { fontSize: 16, color: C.mut },
  empty: { color: C.mut, fontSize: 15 },
  link: { color: C.green, fontWeight: '600', fontSize: 15, marginTop: 8 },
  opt: { borderWidth: 1.5, borderColor: C.line, borderRadius: 10, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', backgroundColor: C.bg },
  optOn: { backgroundColor: C.ink, borderColor: C.ink },
  optText: { fontSize: 15, fontWeight: '600', color: C.ink },
  optTextOn: { color: '#fff' },
  switchRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 18, gap: 12 },
  switchText: { flex: 1, fontSize: 15, color: C.ink },
  primary: { backgroundColor: C.green, borderRadius: 12, minHeight: 50, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  src: { fontSize: 13, color: C.mut, marginTop: 8, textAlign: 'center' },
  h2: { fontSize: 28, fontWeight: '700', color: C.ink, marginBottom: 6, letterSpacing: -0.5 },
  note: { fontSize: 14, color: C.mut, marginVertical: 6, lineHeight: 20 },
  card: { borderWidth: 1, borderColor: C.line, borderTopWidth: 6, borderTopColor: C.green, borderRadius: 14, padding: 16, marginTop: 14, backgroundColor: C.card },
  h3: { fontSize: 21, fontWeight: '700', color: C.ink },
  tag: { fontSize: 13, backgroundColor: C.greenBg, color: C.ink, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  ing: { fontSize: 15, color: C.ink, paddingVertical: 2 },
  step: { fontSize: 15, color: C.ink, marginTop: 6, lineHeight: 21 },
});
