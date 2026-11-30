import { useEffect, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { DishArt } from './DishArt';
import { PlateIllustration } from './Illustration';
import { EASE, Hov, ND, reduceMotion } from './motion';
import type { Suggestion } from './recipes';
import { C, F, HAIRLINE } from './theme';

/**
 * Kochmodus (liegt als Ebene über der Rezeptseite): ein Schritt pro Seite, groß und gut lesbar aus einem Meter Entfernung.
 * Weiter per Wischen, Pfeiltasten, Leertaste oder Knopf.
 * Seiten: 0 = "Alles bereit?", 1..n = Schritte, n+1 = "Guten Appetit!".
 */
export function CookMode({ r, onClose }: { r: Suggestion | null; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const { width, height } = useWindowDimensions();
  const wide = width >= 860;
  const steps = r?.steps ?? [];
  const last = steps.length + 1;
  const pageRef = useRef(0);
  const x = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (r) {
      setPage(0);
      pageRef.current = 0;
    }
  }, [r]);

  // Bildschirm bleibt an, solange der Kochmodus offen ist (Safari ab 16.4, Chrome)
  useEffect(() => {
    if (Platform.OS !== 'web' || !r) return;
    const nav: any = typeof navigator !== 'undefined' ? navigator : null;
    if (!nav?.wakeLock?.request) return;
    let lock: any = null;
    let alive = true;
    const ask = () =>
      nav.wakeLock
        .request('screen')
        .then((l: any) => (alive ? (lock = l) : l.release()))
        .catch(() => {});
    const onVis = () => document.visibilityState === 'visible' && ask();
    ask();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVis);
      lock?.release?.().catch?.(() => {});
    };
  }, [r]);

  // Küchenwecker: mehrere gleichzeitig, oben nebeneinander
  type Wecker = { id: number; step: number; end: number; total: number };
  const [timers, setTimers] = useState<Wecker[]>([]);
  const [picker, setPicker] = useState(false);
  const nextId = useRef(1);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timers.length) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timers.length]);
  useEffect(() => {
    if (!r) {
      setTimers([]);
      setPicker(false);
    }
  }, [r]);
  const leftOf = (t: Wecker) => Math.max(0, Math.ceil((t.end - now) / 1000));
  const rung = useRef(new Set<number>());
  useEffect(() => {
    for (const t of timers)
      if (leftOf(t) === 0 && !rung.current.has(t.id)) {
        rung.current.add(t.id);
        beep();
      }
  });
  const MAX_TIMERS = 4;
  function addTimer(step: number, mins: number) {
    setTimers((ts) => (ts.length >= MAX_TIMERS ? ts : [...ts, { id: nextId.current++, step, end: Date.now() + mins * 60000, total: mins }]));
    setPicker(false);
  }
  const removeTimer = (id: number) => setTimers((ts) => ts.filter((t) => t.id !== id));

  function go(next: number) {
    const cur = pageRef.current;
    if (next < 0 || next > last || next === cur) {
      Animated.spring(x, { toValue: 0, friction: 7, tension: 120, useNativeDriver: ND }).start();
      return;
    }
    const dir = next > cur ? 1 : -1;
    pageRef.current = next; // sofort merken, damit schnelles Doppeltippen keinen Schritt verschluckt
    if (reduceMotion()) {
      x.setValue(0);
      setPage(next);
      return;
    }
    Animated.parallel([
      Animated.timing(x, { toValue: -dir * 60, duration: 140, easing: EASE, useNativeDriver: ND }),
      Animated.timing(fade, { toValue: 0, duration: 140, useNativeDriver: ND }),
    ]).start(() => {
      setPage(next);
      x.setValue(dir * 60);
      Animated.parallel([
        Animated.timing(x, { toValue: 0, duration: 260, easing: EASE, useNativeDriver: ND }),
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: ND }),
      ]).start();
    });
  }
  const goRef = useRef(go);
  goRef.current = go;

  // Wischen (Finger oder Trackpad-Klick und Ziehen)
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => Platform.OS === 'web',
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderMove: (_, g) => x.setValue(g.dx * 0.6),
      onPanResponderRelease: (_, g) => {
        if (g.dx < -60 || g.vx < -0.5) goRef.current(pageRef.current + 1);
        else if (g.dx > 60 || g.vx > 0.5) goRef.current(pageRef.current - 1);
        else goRef.current(pageRef.current);
      },
      onPanResponderTerminate: () => goRef.current(pageRef.current),
    }),
  ).current;

  // Tastatur am Mac: Pfeile und Leertaste (Escape schließt über das Rezept-Fenster)
  useEffect(() => {
    if (Platform.OS !== 'web' || !r) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        goRef.current(pageRef.current + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goRef.current(pageRef.current - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [r, onClose]);

  if (!r) return null;
  const ingredients = [
    ...r.used.map((x) => ({ x, kind: 'da' as const })),
    ...r.missing.map((x) => ({ x, kind: 'fehlt' as const })),
    ...r.basics.map((x) => ({ x, kind: 'basis' as const })),
  ];
  const stepText = steps[page - 1] ?? '';
  const len = stepText.length;
  // lange Schritte bekommen kleinere Schrift, damit alles ohne Scrollen passt
  const small = height < 720; // kleines Fenster oder kleines iPhone
  const textSize = wide ? (len > 240 ? 28 : len > 140 ? 32 : 40) : len > 240 ? (small ? 18 : 20) : len > 140 ? (small ? 21 : 23) : small ? 24 : 28;
  const noSize = len > 140 ? (wide ? 110 : small ? 60 : 84) : wide ? (small ? 150 : 200) : small ? 100 : 140;
  const mins = minutesIn(stepText);
  // Zutaten, die in diesem Schritt vorkommen, als kleine Pillen darunter
  const inStep = ingredients.filter((it) => mentions(stepText, it.x));
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const stepTimer = timers.find((t) => t.step === page);
  const stepLeft = stepTimer ? leftOf(stepTimer) : 0;

  return (
    <View style={[StyleSheet.absoluteFill, s.wrap]}>
      {/* Kopf: Titel, Fortschritt, Schließen */}
      <View style={[s.head, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>KOCHMODUS</Text>
          <Text style={s.title} numberOfLines={1}>
            {r.name.toUpperCase()}
          </Text>
        </View>
        <Hov
          onPress={() => setPicker((v) => !v)}
          style={[s.addBtn, picker && { backgroundColor: C.pink }, timers.length >= MAX_TIMERS && { opacity: 0.4 }]}
          disabled={timers.length >= MAX_TIMERS}
          hoverStyle={{ backgroundColor: C.pink }}
          accessibilityLabel="Wecker stellen"
        >
          <Text style={s.addBtnText}>{wide ? '⏱ + Wecker' : '+ ⏱'}</Text>
        </Hov>
        <Hov onPress={onClose} hitSlop={10} style={s.close} accessibilityLabel="Kochmodus beenden" hoverStyle={{ backgroundColor: C.pink }}>
          <Text style={s.closeX}>×</Text>
        </Hov>
      </View>
      {(picker || timers.length > 0) && (
        <View style={[s.timerRow, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
          {timers.map((t, i) => {
            const sec = leftOf(t);
            const done = sec === 0;
            const frac = done ? 1 : 1 - sec / (t.total * 60);
            const name = t.step > 0 ? `SCHRITT ${t.step}` : `WECKER ${timers.slice(0, i + 1).filter((u) => u.step === 0).length}`;
            return (
              <View key={t.id} style={[s.tChip, done && s.tChipDone]}>
                {!done && <View pointerEvents="none" style={[s.tFill, { width: `${Math.round(frac * 100)}%` as any }]} />}
                <Hov
                  onPress={() => (done ? removeTimer(t.id) : t.step > 0 ? go(t.step) : undefined)}
                  style={s.tMain}
                  accessibilityLabel={done ? `${name}: Zeit ist um, abstellen` : `${name}, noch ${mmss(sec)}`}
                >
                  <Text style={[s.tName, done && { color: C.paper }]}>{name}</Text>
                  <Text style={[s.tTime, done && { color: C.paper }]}>{done ? 'Zeit ist um!' : mmss(sec)}</Text>
                </Hov>
                <Hov onPress={() => removeTimer(t.id)} hitSlop={6} style={s.tX} accessibilityLabel={`${name} abstellen`}>
                  <Text style={[s.tXText, done && { color: C.paper }]}>{done ? '✓' : '×'}</Text>
                </Hov>
              </View>
            );
          })}
          {picker && (
            <View style={s.pick}>
              <Text style={s.pickLabel}>NEUER WECKER</Text>
              {[3, 5, 10, 15, 20, 30].map((m) => (
                <Hov key={m} onPress={() => addTimer(0, m)} style={s.pickBtn} hoverStyle={{ backgroundColor: C.pink }} accessibilityLabel={`Wecker auf ${m} Minuten`}>
                  <Text style={s.pickBtnText}>{m} Min.</Text>
                </Hov>
              ))}
            </View>
          )}
        </View>
      )}
      <View style={[s.bar, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
        {Array.from({ length: last + 1 }, (_, i) => (
          <Pressable key={i} onPress={() => go(i)} style={s.barHit} accessibilityLabel={i === 0 ? 'Vorbereitung' : i === last ? 'Fertig' : `Schritt ${i}`}>
            <View style={[s.barSeg, i <= page && { backgroundColor: C.red }]} />
          </Pressable>
        ))}
      </View>

      <View style={[{ flex: 1 }, WEB_NOSELECT]} {...pan.panHandlers}>
        <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateX: x }] }}>
          <ScrollView contentContainerStyle={[s.page, { paddingHorizontal: wide ? 48 : 22 }]}>
            <View style={[s.inner, wide && { maxWidth: 900 }]}>
              {page === 0 && (
                <>
                  <DishArt kind={r.dish} width={wide ? 300 : 220} height={wide ? 225 : 165} />
                  <Text style={s.big}>ALLES BEREIT?</Text>
                  <Text style={s.sub}>Leg dir das hier zurecht, dann geht’s los.</Text>
                  <View style={s.ingWrap}>
                    {ingredients.map((it, i) => (
                      <View key={it.x + i} style={[s.ing, it.kind === 'fehlt' && s.ingMissing, it.kind === 'basis' && s.ingBasic]}>
                        <Text style={[s.ingText, it.kind === 'fehlt' && { color: C.red }]}>
                          {it.x}
                          {it.kind === 'fehlt' ? ' · fehlt' : ''}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
              {page > 0 && page < last && (
                <>
                  <Text style={[s.stepNo, { fontSize: noSize, lineHeight: noSize * 0.96 }]}>{page}</Text>
                  <Text style={s.of}>
                    SCHRITT {page} VON {steps.length}
                  </Text>
                  <Text style={[s.stepText, { fontSize: textSize, lineHeight: Math.round(textSize * 1.4) }]}>{stepText}</Text>
                  {inStep.length > 0 && (
                    <View style={[s.ingWrap, { marginTop: 18 }]}>
                      {inStep.map((it, i) => (
                        <View key={it.x + i} style={[s.ingSmall, it.kind === 'fehlt' && s.ingMissing, it.kind === 'basis' && s.ingBasic]}>
                          <Text style={[s.ingSmallText, it.kind === 'fehlt' && { color: C.red }]}>{it.x}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {!!mins && !stepTimer && (
                    <Hov
                      onPress={() => addTimer(page, mins)}
                      style={[s.timerBtn, timers.length >= MAX_TIMERS && { opacity: 0.4 }]}
                      disabled={timers.length >= MAX_TIMERS}
                      hoverStyle={{ backgroundColor: C.pink }}
                      accessibilityLabel={`Wecker auf ${mins} Minuten stellen`}
                    >
                      <Text style={s.timerBtnText}>⏱ Wecker auf {mins} Min. stellen</Text>
                    </Hov>
                  )}
                  {!!stepTimer && (
                    <Hov onPress={() => removeTimer(stepTimer.id)} style={[s.timerBtn, stepLeft === 0 && { backgroundColor: C.red, borderColor: C.red }]} hoverStyle={{ opacity: 0.85 }} accessibilityLabel="Wecker abstellen">
                      <Text style={[s.timerBtnText, { fontSize: 22 }, stepLeft === 0 && { color: C.paper }]}>{stepLeft === 0 ? 'Zeit ist um! Abstellen ✓' : `⏱ ${mmss(stepLeft)}  ·  abbrechen`}</Text>
                    </Hov>
                  )}
                </>
              )}
              {page === last && (
                <>
                  <View style={{ transform: [{ scale: 1.6 }], marginVertical: 30 }}>
                    <PlateIllustration />
                  </View>
                  <Text style={s.done}>Guten Appetit!</Text>
                  <Text style={s.sub}>Hmm, das duftet schon. Lass es dir schmecken!</Text>
                </>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </View>

      <View style={[s.foot, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
        {page > 0 ? (
          <Hov onPress={() => go(page - 1)} style={s.backBtn} hoverStyle={{ backgroundColor: C.pink }} accessibilityLabel="Vorheriger Schritt">
            <Text style={s.backText}>← Zurück</Text>
          </Hov>
        ) : (
          <View />
        )}
        {wide && page > 0 && page < last && <Text style={s.hint}>Pfeiltasten oder Leertaste blättern · Esc beendet</Text>}
        {page < last ? (
          <Hov onPress={() => go(page + 1)} style={s.nextBtn} hoverStyle={s.nextHover} accessibilityLabel="Nächster Schritt">
            <Text style={s.nextText}>{page === 0 ? 'Los geht’s →' : page === steps.length ? 'Fertig →' : 'Weiter →'}</Text>
          </Hov>
        ) : (
          <Hov onPress={onClose} style={s.nextBtn} hoverStyle={s.nextHover}>
            <Text style={s.nextText}>Zurück zum Rezept</Text>
          </Hov>
        )}
      </View>
    </View>
  );
}

const BOX = { width: '100%' as const, maxWidth: 1256, alignSelf: 'center' as const };
const WEB_NOSELECT: any = Platform.OS === 'web' ? { userSelect: 'none', cursor: 'grab' } : null;

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: 18, paddingBottom: 0, gap: 12 },
  kicker: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, color: C.red },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 32, color: C.ink, paddingTop: 2 },
  close: { width: 44, height: 44, borderRadius: 999, borderWidth: HAIRLINE, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  closeX: { fontSize: 26, color: C.red, marginTop: -3 },
  bar: { flexDirection: 'row', gap: 6 },
  barHit: { flex: 1, paddingVertical: 18 },
  barSeg: { height: 4, borderRadius: 2, backgroundColor: '#E6D9BD' },
  page: { flexGrow: 1, justifyContent: 'center', paddingVertical: 28 },
  inner: { width: '100%', alignSelf: 'center', alignItems: 'center' },
  big: { fontFamily: F.display, fontSize: 56, lineHeight: 56, color: C.red, marginTop: 18, paddingTop: 6, textAlign: 'center' },
  sub: { fontFamily: F.italic, fontSize: 17, color: C.mut, marginTop: 8, textAlign: 'center' },
  ingWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 22 },
  ing: { backgroundColor: C.pink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, maxWidth: '100%', borderWidth: 1.5, borderColor: C.pink },
  ingSmall: { backgroundColor: C.pink, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, maxWidth: '100%', borderWidth: 1.5, borderColor: C.pink },
  ingSmallText: { fontFamily: F.body, fontSize: 14, color: C.ink },
  ingMissing: { backgroundColor: 'transparent', borderColor: C.red, borderStyle: 'dashed' },
  ingBasic: { backgroundColor: '#EFE3C8', borderColor: '#EFE3C8' },
  timerBtn: { marginTop: 22, borderWidth: 1.5, borderColor: C.red, borderRadius: 999, paddingHorizontal: 20, minHeight: 48, justifyContent: 'center' },
  timerBtnText: { fontFamily: F.semibold, fontSize: 16, color: C.red, textAlign: 'center' },
  addBtn: { borderWidth: 1.5, borderColor: C.red, borderRadius: 999, paddingHorizontal: 14, minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { fontFamily: F.semibold, fontSize: 15, color: C.red },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingTop: 14 },
  tChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F6E4DF', borderRadius: 14, overflow: 'hidden', borderWidth: 1.5, borderColor: C.pink, minHeight: 52 },
  tChipDone: { backgroundColor: C.red, borderColor: C.red },
  tFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: C.pink },
  tMain: { paddingLeft: 14, paddingRight: 6, paddingVertical: 6, justifyContent: 'center' },
  tName: { fontFamily: F.semibold, fontSize: 10, letterSpacing: 1.8, color: C.red },
  tTime: { fontFamily: F.semibold, fontSize: 22, lineHeight: 26, color: C.ink, fontVariant: ['tabular-nums'] },
  tX: { width: 40, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tXText: { fontSize: 20, color: C.red },
  pick: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, flexShrink: 1, maxWidth: '100%' },
  pickLabel: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2, color: C.mut, marginRight: 2 },
  pickBtn: { borderWidth: 1, borderColor: C.red, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: 'center' },
  pickBtnText: { fontFamily: F.semibold, fontSize: 15, color: C.red },
  ingText: { fontFamily: F.body, fontSize: 17, color: C.ink, textAlign: 'center' },
  stepNo: { fontFamily: F.display, fontSize: 140, lineHeight: 136, color: C.red, paddingTop: 10 },
  of: { fontFamily: F.semibold, fontSize: 12, letterSpacing: 3, color: C.mut, marginTop: 4 },
  stepText: { fontFamily: F.body, color: C.ink, textAlign: 'center', marginTop: 26 },
  done: { fontFamily: F.displayItalic, fontSize: 64, lineHeight: 70, color: C.red, textAlign: 'center' },
  foot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: HAIRLINE,
    borderColor: C.line,
    paddingVertical: 12,
    minHeight: 76,
  },
  backBtn: { minHeight: 52, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 2, borderWidth: 1.5, borderColor: C.red },
  backText: { fontFamily: F.semibold, fontSize: 16, color: C.red },
  hint: { fontFamily: F.italic, fontSize: 15, color: C.ink, opacity: 0.7 },
  nextBtn: { backgroundColor: C.red, borderRadius: 2, minHeight: 52, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  nextHover: { backgroundColor: '#B82E22', transform: [{ translateY: -2 }] },
  nextText: { fontFamily: F.display, color: C.paper, fontSize: 26, letterSpacing: 0.5 },
});

/** Findet "8 Minuten", "8 Min." oder "8-10 Minuten" (nimmt die größere Zahl). */
export function minutesIn(t: string): number {
  const m = t.match(/(\d+)(?:\s*(?:-|–|bis)\s*(\d+))?\s*(?:Minuten|Minute|Min\.?)(?![a-zäöü])/i);
  if (!m) return 0;
  const n = Number(m[2] ?? m[1]);
  return n > 0 && n <= 180 ? n : 0;
}

/** Kurzer Gong im Browser, wenn der Wecker abläuft. */
function beep() {
  if (Platform.OS !== 'web') return;
  try {
    const A: any = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!A) return;
    const ctx = new A();
    [0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.32);
    });
  } catch {}
}

/** Kommt die Zutat im Schritt vor? Vergleicht Wortanfänge, z. B. "Eier" in "die Eier verquirlen", "Zucchini" in "Zucchinischeiben". */
export function mentions(step: string, ingredient: string): boolean {
  const t = step.toLowerCase();
  const words = ingredient
    .toLowerCase()
    .replace(/^(\d+[.,]?\d*\s*(g|kg|ml|l|el|tl|stück|stk\.?)?\s*)|^(eine?|halbe?|ein paar|etwas)\s+/g, '')
    .split(/[\s,/-]+/)
    .filter((w) => w.length >= 2);
  const tokens = t.split(/[^a-zäöüß]+/);
  return words.some((w) => (w.length <= 3 ? tokens.some((x) => x.startsWith(w)) : t.includes(w.slice(0, Math.max(4, w.length - 2)))));
}
