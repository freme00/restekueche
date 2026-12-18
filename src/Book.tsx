import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DishArt } from './DishArt';
import { FadeIn, Hov, ND, reduceMotion } from './motion';
import type { Suggestion } from './recipes';
import type { BookEntry } from './storage';
import { BTN, C, F, HAIRLINE } from './theme';

// Vickys Herz-Kochbuch: gemerkte Lieblingsrezepte und alles, was schon gekocht wurde.

const HEART = 'M12 21 C5 15.6 2 12.2 2 8.3 C2 5.3 4.3 3 7.2 3 C9.2 3 10.9 4.1 12 5.8 C13.1 4.1 14.8 3 16.8 3 C19.7 3 22 5.3 22 8.3 C22 12.2 19 15.6 12 21 Z';

export function Heart({ size = 22, on = false, color = C.red }: { size?: number; on?: boolean; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={HEART} fill={on ? color : 'none'} stroke={color} strokeWidth={1.8} strokeLinejoin="round" />
    </Svg>
  );
}

/** Rundes Herz zum Merken, wie die anderen runden Knöpfe. */
export function HeartButton({ on, onPress, size = 44, label }: { on: boolean; onPress: () => void; size?: number; label?: string }) {
  const pop = useRef(new Animated.Value(1)).current;
  return (
    <Hov
      onPress={() => {
        if (!on && !reduceMotion()) {
          pop.setValue(0.6);
          Animated.spring(pop, { toValue: 1, friction: 4, tension: 160, useNativeDriver: ND }).start();
        }
        onPress();
      }}
      hitSlop={6}
      style={[st.round, { width: size, height: size }, on && { backgroundColor: C.paper }]}
      hoverStyle={{ backgroundColor: C.pink }}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label ?? (on ? 'Aus dem Herz-Kochbuch nehmen' : 'Ins Herz-Kochbuch legen')}
    >
      <Animated.View style={{ transform: [{ scale: pop }] }}>
        <Heart size={Math.round(size * 0.5)} on={on} />
      </Animated.View>
    </Hov>
  );
}

/** Drei Herzen: 1 = lieber nicht wieder, 2 = gut, 3 = Lieblingsessen. */
export function Rating({ value, onChange, size = 34 }: { value?: number; onChange: (n: number) => void; size?: number }) {
  const words = ['', 'Lieber nicht wieder', 'Gut!', 'Lieblingsessen!'];
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <View style={{ flexDirection: 'row', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Hat’s geschmeckt?">
        {[1, 2, 3].map((n) => (
          <Hov
            key={n}
            onPress={() => onChange(n)}
            style={st.rateBtn}
            hoverStyle={{ transform: [{ scale: 1.12 }] }}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === n }}
            accessibilityLabel={words[n]}
          >
            <Heart size={size} on={!!value && n <= value} />
          </Hov>
        ))}
      </View>
      <Text style={st.rateWord}>{value ? words[value] : 'Hat’s geschmeckt?'}</Text>
    </View>
  );
}

// ---------- Kochbuch-Logik ----------

export function findEntry(book: BookEntry[], name: string) {
  return book.find((b) => b.name === name);
}

function upsert(book: BookEntry[], r: Suggestion, change: (b: BookEntry) => BookEntry): BookEntry[] {
  const old = findEntry(book, r.name);
  const next = change(old ?? { name: r.name, r, fav: false, cooked: [] });
  // ohne Herz, Kochen und Bewertung gibt es nichts zu merken
  const keep = next.fav || next.cooked.length > 0 || next.rating != null || !!next.note;
  const rest = book.filter((b) => b.name !== r.name);
  return keep ? [...rest, next].slice(-120) : rest;
}

export const toggleFav = (book: BookEntry[], r: Suggestion) => upsert(book, r, (b) => ({ ...b, r, fav: !b.fav }));
export const markCooked = (book: BookEntry[], r: Suggestion) => upsert(book, r, (b) => ({ ...b, r, cooked: [...b.cooked, Date.now()].slice(-50) }));
export const rateDish = (book: BookEntry[], r: Suggestion, n: number) => upsert(book, r, (b) => ({ ...b, rating: n, fav: n === 3 ? true : n === 1 ? false : b.fav }));
export const noteDish = (book: BookEntry[], r: Suggestion, note: string) => upsert(book, r, (b) => ({ ...b, note: note.trim() ? note.slice(0, 300) : undefined }));

/** Für die Ideen-Fee: was ihr schmeckt und was nicht. */
export function tastes(book: BookEntry[]) {
  return {
    loved: book.filter((b) => b.rating === 3 || (b.fav && b.rating !== 1)).map((b) => b.name),
    disliked: book.filter((b) => b.rating === 1).map((b) => b.name),
  };
}

export function dateDe(t: number) {
  try {
    return new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
  } catch {
    const d = new Date(t);
    return `${d.getDate()}.${d.getMonth() + 1}.`;
  }
}

// ---------- Teilen ----------

/** Text teilen (Nachrichten-App), sonst in die Zwischenablage. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  if (Platform.OS !== 'web') {
    try {
      const { Share } = await import('react-native');
      await Share.share({ message: text });
      return 'shared';
    } catch {
      return 'failed';
    }
  }
  const nav: any = typeof navigator !== 'undefined' ? navigator : null;
  try {
    if (nav?.share && (!nav.canShare || nav.canShare({ text }))) {
      await nav.share({ text });
      return 'shared';
    }
  } catch (e: any) {
    if (e?.name === 'AbortError') return 'shared';
  }
  try {
    await nav?.clipboard?.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/** „Bringst du was mit?“ für die fehlenden Zutaten eines Rezepts. */
export function bringText(r: Suggestion) {
  const list = r.missing.length === 1 ? r.missing[0] : `${r.missing.slice(0, -1).join(', ')} und ${r.missing[r.missing.length - 1]}`;
  return `Bringst du ${list} mit? Heute gibt’s ${r.name} ♡`;
}

export function BringButton({ r }: { r: Suggestion }) {
  const [done, setDone] = useState<'' | 'copied' | 'failed'>('');
  if (!r.missing.length) return null;
  const text = bringText(r);
  return (
    <View style={{ alignItems: 'center', marginTop: 10, gap: 6 }}>
      <Hov
        onPress={async () => {
          const res = await shareText(text);
          setDone(res === 'shared' ? '' : res);
        }}
        style={[BTN.ghost, { minHeight: 44, paddingHorizontal: 18 }]}
        hoverStyle={{ backgroundColor: C.blush }}
        accessibilityRole="button"
        accessibilityLabel={`Nachricht vorbereiten: ${text}`}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Svg width={18} height={18} viewBox="0 0 20 20">
            <Path d="M2.5 9.6 L17.5 3 L13 17.2 L9.6 11 Z M9.6 11 L17.5 3" stroke={C.red} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" fill="none" />
          </Svg>
          <Text style={[BTN.ghostText, { fontSize: 18 }]}>Mitbringen lassen</Text>
        </View>
      </Hov>
      {done === 'copied' && <Text style={st.small}>Kopiert! Jetzt nur noch in die Nachricht einfügen.</Text>}
      {done === 'failed' && <Text style={[st.small, { userSelect: 'text' } as any]} selectable>{text}</Text>}
    </View>
  );
}

// ---------- Herzchen zum Abschluss ----------

/** Ein paar rote Herzchen steigen auf und verblassen. */
export function HeartBurst({ width = 300, height = 200 }: { width?: number; height?: number }) {
  const n = 9;
  const vals = useRef([...Array(n)].map(() => new Animated.Value(0))).current;
  const spots = useRef([...Array(n)].map((_, i) => ({ x: ((i + 0.5) / n) * width + (Math.random() - 0.5) * 30, s: 12 + Math.random() * 14, d: Math.random() * 500 }))).current;
  useEffect(() => {
    if (reduceMotion()) return;
    Animated.stagger(
      90,
      vals.map((v, i) => Animated.timing(v, { toValue: 1, duration: 1700, delay: spots[i].d, easing: Easing.out(Easing.quad), useNativeDriver: ND })),
    ).start();
  }, [vals, spots]);
  if (reduceMotion()) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height, alignItems: 'flex-start' }}>
      {vals.map((v, i) => (
        <Animated.View
          key={i}
          style={{
            position: 'absolute',
            bottom: 0,
            left: spots[i].x,
            opacity: v.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.9, 0] }),
            transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -height] }) }, { rotate: `${(i % 3) * 10 - 10}deg` }],
          }}
        >
          <Heart size={spots[i].s} on color={i % 3 === 0 ? C.pink : C.red} />
        </Animated.View>
      ))}
    </View>
  );
}

// ---------- Das Kochbuch ----------

export function BookPage({
  visible,
  book,
  rescued,
  onClose,
  onOpen,
  onChange,
}: {
  visible: boolean;
  book: BookEntry[];
  rescued: number;
  onClose: () => void;
  onOpen: (r: Suggestion) => void;
  onChange: (b: BookEntry[]) => void;
}) {
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const pad = wide ? 48 : 22;
  // zuletzt herausgenommenes Gericht, zum Zurücklegen
  const [undo, setUndo] = useState<{ b: BookEntry; i: number } | null>(null);
  useEffect(() => {
    if (!visible) setUndo(null);
  }, [visible]);
  const removeEntry = (b: BookEntry) => {
    const i = book.findIndex((x) => x.name === b.name);
    if (i < 0) return;
    setUndo({ b, i });
    onChange(book.filter((_, j) => j !== i));
  };
  const favs = book.filter((b) => b.fav).sort((a, b) => (b.rating ?? 2) - (a.rating ?? 2) || (b.cooked.at(-1) ?? 0) - (a.cooked.at(-1) ?? 0));
  const cooked = book.filter((b) => !b.fav && b.cooked.length).sort((a, b) => (b.cooked.at(-1) ?? 0) - (a.cooked.at(-1) ?? 0));
  return (
    <Modal visible={visible} animationType={reduceMotion() ? 'none' : 'slide'} presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView edges={Platform.OS === 'web' ? ['top', 'bottom'] : ['bottom']} style={{ flex: 1, backgroundColor: C.bg }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: pad, paddingBottom: 48 }}>
          <View style={st.center}>
            <View style={st.head}>
              <View style={{ flex: 1 }}>
                <Text style={st.kicker}>Für uns zwei</Text>
                <Text style={st.title} accessibilityRole="header">UNSER KOCHBUCH</Text>
              </View>
              <Hov onPress={onClose} hitSlop={10} style={st.round} hoverStyle={{ backgroundColor: C.pink }} accessibilityLabel="Kochbuch schließen">
                <Text style={st.x}>×</Text>
              </Hov>
            </View>
            <View style={st.rescued}>
              <Heart size={18} on />
              <Text style={st.rescuedText}>
                {rescued > 0 ? `Schon ${rescued} ${rescued === 1 ? 'Rest' : 'Reste'} gerettet` : 'Noch kein Rest gerettet, aber das ändert sich heute.'}
              </Text>
            </View>

            {!favs.length && !cooked.length && (
              <View style={{ alignItems: 'center', marginTop: 40, gap: 10 }}>
                <Heart size={56} />
                <Text style={st.emptyTitle}>Noch ganz leer.</Text>
                <Text style={st.empty}>Tipp bei einem Rezept auf das Herz, dann landet es hier. Was du kochst, schreibt sich von selbst ein.</Text>
              </View>
            )}
            {undo && (
              <View style={st.undoRow}>
                <Text style={[st.rowMeta, { flex: 1 }]}>„{undo.b.name}“ ist aus dem Kochbuch.</Text>
                <Hov onPress={() => { const next = [...book]; next.splice(Math.min(undo.i, next.length), 0, undo.b); onChange(next); setUndo(null); }} hitSlop={8} hoverStyle={{ opacity: 0.6 }} accessibilityRole="button">
                  <Text style={st.link}>Rückgängig</Text>
                </Hov>
              </View>
            )}
            {favs.length > 0 && <Text style={st.part}>Lieblingsrezepte</Text>}
            {favs.map((b, i) => (
              <BookRow key={b.name} b={b} i={i} onOpen={() => onOpen(b.r)} onChange={(x) => onChange(x(book))} onRemove={() => removeEntry(b)} />
            ))}
            {cooked.length > 0 && <Text style={st.part}>Schon gekocht</Text>}
            {cooked.map((b, i) => (
              <BookRow key={b.name} b={b} i={i} onOpen={() => onOpen(b.r)} onChange={(x) => onChange(x(book))} onRemove={() => removeEntry(b)} />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function BookRow({ b, i, onOpen, onChange, onRemove }: { b: BookEntry; i: number; onOpen: () => void; onChange: (f: (book: BookEntry[]) => BookEntry[]) => void; onRemove: () => void }) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(b.note ?? '');
  const last = b.cooked.at(-1);
  const times = b.cooked.length;
  return (
    <FadeIn delay={Math.min(i * 60, 300)} dy={8} style={st.row}>
      <Hov onPress={onOpen} style={st.rowMain} hoverStyle={{ backgroundColor: C.blush }} accessibilityRole="button" accessibilityLabel={`${b.name} aufschlagen`}>
        <DishArt kind={b.r.dish} width={92} height={69} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={st.rowName}>{b.name.toUpperCase()}</Text>
          <Text style={st.rowMeta}>
            {last ? `${times > 1 ? `${times}× gekocht, zuletzt` : 'gekocht am'} ${dateDe(last)}` : 'noch nicht gekocht'}
            {b.rating ? ` · ${['', 'lieber nicht wieder', 'gut', 'Lieblingsessen'][b.rating]}` : ''}
          </Text>
          {!!b.note && !editing && <Text style={st.rowNote}>„{b.note}“</Text>}
        </View>
      </Hov>
      <View style={st.rowSide}>
        <HeartButton on={b.fav} size={40} onPress={() => onChange((book) => toggleFav(book, b.r))} />
        <Hov onPress={() => setEditing((e) => !e)} hitSlop={6} hoverStyle={{ opacity: 0.6 }} accessibilityRole="button" accessibilityLabel="Notiz schreiben">
          <Text style={st.link}>{editing ? 'fertig' : 'Notiz'}</Text>
        </Hov>
      </View>
      {editing && (
        <View style={st.noteRow}>
          <TextInput
            value={note}
            onChangeText={setNote}
            onBlur={() => onChange((book) => noteDish(book, b.r, note))}
            onSubmitEditing={() => {
              onChange((book) => noteDish(book, b.r, note));
              setEditing(false);
            }}
            placeholder="z. B. Nächstes Mal mehr Feta"
            placeholderTextColor={C.mut}
            style={st.noteInput}
            accessibilityLabel={`Notiz zu ${b.name}`}
            autoFocus
          />
          <Hov onPress={onRemove} hitSlop={8} hoverStyle={{ opacity: 0.6 }} accessibilityRole="button" style={{ marginTop: 10, alignSelf: 'flex-start' }}>
            <Text style={[st.link, { color: C.mut }]}>Aus dem Kochbuch nehmen</Text>
          </Hov>
        </View>
      )}
    </FadeIn>
  );
}

// ---------- Geheimfach ----------

/** Kleine Nachrichten, die beim Kochen zufällig auftauchen. Erreichbar durch langes Drücken aufs Logo. */
export function SecretBox({ visible, secrets, onChange, onClose }: { visible: boolean; secrets: string[]; onChange: (x: string[]) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const add = () => {
    const t = text.trim();
    if (t) onChange([...secrets, t.slice(0, 300)]);
    setText('');
  };
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={st.dim}>
        <View style={st.secretCard}>
          <Text style={st.kicker}>Psst …</Text>
          <Text style={[st.title, { fontSize: 34, lineHeight: 36 }]}>DAS GEHEIMFACH</Text>
          <Text style={st.empty}>Was hier steht, findet Vicky ab und zu nach dem Kochen auf der Schlussseite. Jede Nachricht kommt einmal dran, dann geht es von vorn los.</Text>
          {secrets.map((x, i) => (
            <View key={i} style={st.secretRow}>
              <Text style={[st.rowNote, { flex: 1 }]}>„{x}“</Text>
              <Hov onPress={() => onChange(secrets.filter((_, j) => j !== i))} hitSlop={8} hoverStyle={{ opacity: 0.6 }} accessibilityLabel="Nachricht löschen">
                <Text style={st.link}>löschen</Text>
              </Hov>
            </View>
          ))}
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={add}
            placeholder="z. B. Danke fürs Kochen, du bist die Beste"
            placeholderTextColor={C.mut}
            style={[st.noteInput, { marginTop: 12 }]}
            accessibilityLabel="Neue Nachricht"
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 }}>
            <Hov onPress={onClose} hitSlop={8} hoverStyle={{ opacity: 0.6 }}>
              <Text style={st.link}>Schließen</Text>
            </Hov>
            <Hov onPress={add} style={[BTN.box, { minHeight: 46, paddingHorizontal: 22 }]} hoverStyle={BTN.hover} disabled={!text.trim()}>
              <Text style={st.btnText}>Hineinlegen</Text>
            </Hov>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  undoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: C.blush, borderRadius: 10 },
  round: { width: 44, height: 44, borderRadius: 999, borderWidth: HAIRLINE, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  rateBtn: { padding: 4 },
  rateWord: { fontFamily: F.italic, fontSize: 15, color: C.mut },
  center: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'flex-end', paddingTop: 28, paddingBottom: 12, borderBottomWidth: HAIRLINE, borderColor: C.line, gap: 12 },
  kicker: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', color: C.red },
  title: { fontFamily: F.display, fontSize: 48, lineHeight: 50, color: C.red, paddingTop: 4 },
  x: { fontSize: 24, color: C.red, marginTop: -2 },
  rescued: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 14 },
  rescuedText: { fontFamily: F.italic, fontSize: 16, color: C.ink },
  part: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', color: C.mut, marginTop: 30, marginBottom: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', borderBottomWidth: HAIRLINE, borderColor: C.line, paddingVertical: 8 },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4, paddingRight: 8, borderRadius: 4, minWidth: 220 },
  rowSide: { alignItems: 'center', gap: 6, paddingLeft: 4 },
  rowName: { fontFamily: F.display, fontSize: 24, lineHeight: 27, color: C.ink, paddingTop: 2 },
  rowMeta: { fontFamily: F.italic, fontSize: 13, color: C.mut },
  rowNote: { fontFamily: F.italic, fontSize: 14, color: C.red },
  link: { fontFamily: F.italic, fontSize: 14, color: C.red, textDecorationLine: 'underline' },
  noteRow: { width: '100%', paddingTop: 6, paddingBottom: 4 },
  noteInput: { fontFamily: F.body, fontSize: 16, color: C.ink, borderBottomWidth: 1.5, borderColor: C.red, height: 44, paddingHorizontal: 2, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as any) : null) },
  emptyTitle: { fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.red, textAlign: 'center', paddingTop: 4 },
  empty: { fontFamily: F.italic, fontSize: 15, lineHeight: 22, color: C.mut, textAlign: 'center', maxWidth: 460, alignSelf: 'center', marginTop: 6 },
  small: { fontFamily: F.italic, fontSize: 13, color: C.mut, textAlign: 'center', maxWidth: 360 },
  dim: { flex: 1, backgroundColor: 'rgba(31,27,23,0.35)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  secretCard: { width: '100%', maxWidth: 460, backgroundColor: C.bg, borderRadius: 4, padding: 24, borderWidth: HAIRLINE, borderColor: C.line },
  secretRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderBottomWidth: HAIRLINE, borderColor: C.sand, paddingVertical: 8 },
  btnText: { fontFamily: F.display, fontSize: 20, letterSpacing: 1.5, color: C.paper },
});
