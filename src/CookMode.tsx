import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { DishArt } from './DishArt';
import { Seal } from './Seal';
import { PlateIllustration } from './Illustration';
import { EASE, Hov, ND, PopIn, reduceMotion } from './motion';
import type { Suggestion } from './recipes';
import { BTN, C, F, HAIRLINE } from './theme';
import { mentions, minutesIn, timerPurpose } from './cooktext';
export { mentions, minutesIn, timerPurpose };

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
  // Alles auf einer Seite soll ins Fenster passen: Inhalt messen und bei Bedarf schrittweise verkleinern
  const [viewH, setViewH] = useState(0);
  const [fit, setFit] = useState(1);
  useEffect(() => setFit(1), [page, width, height]);
  const innerH = useRef(0);
  const onInner = (h: number) => {
    innerH.current = h;
    const room = viewH - 2 * Math.round(28 * fit) - 6;
    if (room > 0 && h > room + 1) setFit((f) => Math.max(0.4, f * Math.max(0.75, room / h)));
  };
  useEffect(() => {
    if (innerH.current) onInner(innerH.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewH]);

  // sanftes Hereingleiten beim Öffnen
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!r) return enter.setValue(0);
    if (reduceMotion()) return enter.setValue(1);
    Animated.timing(enter, { toValue: 1, duration: 260, easing: EASE, useNativeDriver: ND }).start();
  }, [!!r]);
  // gleiches Rezept wieder geöffnet: Seite und Wecker bleiben, wie sie waren
  const openName = useRef('');
  useEffect(() => {
    if (r && r.name !== openName.current) {
      openName.current = r.name;
      setPage(0);
      pageRef.current = 0;
      setTimers([]);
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
  type Wecker = { id: number; step: number; end: number; total: number; label: string };
  const [timers, setTimers] = useState<Wecker[]>([]);
  const [picker, setPicker] = useState(false);
  const [pickName, setPickName] = useState('');
  const nextId = useRef(1);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timers.length) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timers.length]);
  useEffect(() => {
    if (!r) setPicker(false);
  }, [r]);
  const leftOf = (t: Wecker) => Math.max(0, Math.ceil((t.end - now) / 1000));
  // klingelt beim Ablaufen und noch zweimal nach, solange niemand abstellt
  const rung = useRef(new Map<number, number>());
  useEffect(() => {
    for (const t of timers) {
      if (now < t.end) continue;
      const due = Math.min(3, Math.floor((now - t.end) / 5000) + 1);
      if ((rung.current.get(t.id) ?? 0) < due) {
        rung.current.set(t.id, due);
        beep();
      }
    }
  });
  const MAX_TIMERS = 4;
  function addTimer(step: number, mins: number, label: string) {
    setTimers((ts) => (ts.length >= MAX_TIMERS ? ts : [...ts, { id: nextId.current++, step, end: Date.now() + mins * 60000, total: mins, label }]));
    setPicker(false);
    setPickName('');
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
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      // Enter/Leertaste auf einem Knopf lösen den Knopf aus, nicht das Blättern
      const el = e.target as HTMLElement | null;
      if ((e.key === 'Enter' || e.key === ' ') && el?.closest?.('[role="button"],button,a')) return;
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
  const roomy = width >= 600;
  const tall = height >= 1000;
  const textBase =
    wide || roomy
      ? Math.round((len > 240 ? 30 : len > 140 ? 34 : 42) * (tall ? 1.15 : 1))
      : len > 240 ? (small ? 19 : 22) : len > 140 ? (small ? 22 : 25) : small ? 26 : 30;
  const longStep = len > 140;
  const noBase = len > 140 ? (wide ? 110 : small ? 60 : 84) : wide ? (small ? 150 : 200) : small ? 100 : 140;
  const textSize = Math.max(16, Math.round(textBase * Math.max(fit, 0.6)));
  const noSize = Math.max(44, Math.round(noBase * fit * fit));
  const mins = minutesIn(stepText);
  // Zutaten, die in diesem Schritt vorkommen, als kleine Pillen darunter
  const inStep = ingredients.filter((it) => mentions(stepText, it.x));
  const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
  const stepTimer = timers.find((t) => t.step === page);
  const ringing = timers.find((t) => leftOf(t) === 0);
  const stepLeft = stepTimer ? leftOf(stepTimer) : 0;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, s.wrap, { opacity: enter, transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] }]}>
      {/* Kopf: Titel, Fortschritt, Schließen */}
      <View style={[s.head, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
        <View style={{ transform: [{ rotate: '-10deg' }] }}>
          <Seal size={wide ? 96 : 54} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>KOCHMODUS</Text>
          <Text style={[s.title, !wide && { fontSize: 22, lineHeight: 24 }]} numberOfLines={wide ? 1 : 2}>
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
          <View style={s.tLine}>
            <AlarmClock size={wide ? 20 : 22} />
            {wide && <Text style={s.addBtnText}>Wecker</Text>}
          </View>
        </Hov>
        <Hov onPress={onClose} hitSlop={10} style={s.close} accessibilityLabel="Kochmodus beenden" hoverStyle={{ backgroundColor: C.pink }}>
          <Text style={s.closeX}>×</Text>
        </Hov>
      </View>
      {(picker || timers.length > 0) && (
        <View style={[s.timerRow, { paddingHorizontal: wide ? 48 : 22 }, BOX]}>
          {timers.map((t) => {
            const sec = leftOf(t);
            const done = sec === 0;
            const frac = done ? 1 : 1 - sec / (t.total * 60);
            const where = t.step > 0 ? `Schritt ${t.step}` : `${t.total} Min.`;
            return (
              <View key={t.id} style={[s.tChip, done && s.tChipDone]}>
                {!done && <View pointerEvents="none" style={[s.tFill, { width: `${Math.round(frac * 100)}%` as any }]} />}
                <Hov
                  onPress={() => (done ? removeTimer(t.id) : t.step > 0 ? go(t.step) : undefined)}
                  style={s.tMain}
                  accessibilityLabel={done ? `${t.label}: Zeit ist um, abstellen` : `${t.label}, ${where}, noch ${mmss(sec)}`}
                >
                  <Text style={[s.tLabel, { maxWidth: wide ? 210 : 132 }, done && { color: C.paper }]} numberOfLines={1}>
                    {t.label}
                  </Text>
                  <View style={s.tLine}>
                    {done && <AlarmClock size={20} color={C.paper} ringing={!ringing} />}
                    <Text style={done ? s.tDone : s.tTime}>{done ? 'Zeit ist um!' : mmss(sec)}</Text>
                    {!done && <Text style={s.tWhere}>{where}</Text>}
                  </View>
                </Hov>
                <Hov onPress={() => removeTimer(t.id)} hitSlop={6} style={s.tX} accessibilityLabel={`${t.label} abstellen`}>
                  <Text style={[s.tXText, done && { color: C.paper }]}>{done ? '✓' : '×'}</Text>
                </Hov>
              </View>
            );
          })}
          {picker && (
            <View style={s.pick}>
              <Text style={s.pickLabel}>NEUER WECKER</Text>
              <TextInput
                value={pickName}
                onChangeText={setPickName}
                placeholder="Wofür? z. B. Nudeln"
                placeholderTextColor={C.mut}
                style={[s.pickInput, { width: wide ? 200 : '100%' }]}
                accessibilityLabel="Wofür ist der Wecker?"
                maxLength={28}
                onSubmitEditing={() => addTimer(0, 5, pickName.trim() || 'Eigener Wecker')}
                returnKeyType="done"
              />
              {[3, 5, 10, 15, 20, 30].map((m) => (
                <Hov key={m} onPress={() => addTimer(0, m, pickName.trim() || 'Eigener Wecker')} style={s.pickBtn} hoverStyle={{ backgroundColor: C.pink }} accessibilityLabel={`Wecker auf ${m} Minuten`}>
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
          <ScrollView onLayout={(e) => setViewH(e.nativeEvent.layout.height)} contentContainerStyle={[s.page, { paddingHorizontal: wide ? 48 : 22, paddingVertical: Math.round(28 * fit) }]}>
            <View style={[s.inner, wide && { maxWidth: 900 }]} onLayout={(e) => onInner(e.nativeEvent.layout.height)}>
              {page === 0 && (
                <>
                  {fit > 0.5 && <DishArt kind={r.dish} width={Math.round((wide ? 300 : 220) * fit)} height={Math.round((wide ? 225 : 165) * fit)} />}
                  <Text style={[s.big, fit < 1 && { fontSize: Math.round(56 * Math.max(0.6, fit)), lineHeight: Math.round(56 * Math.max(0.6, fit)), marginTop: Math.round(18 * fit) }]}>ALLES BEREIT?</Text>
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
                  <Text style={[s.stepText, { fontSize: textSize, lineHeight: Math.round(textSize * 1.4), marginTop: Math.round(26 * fit) }, (wide || roomy) && { maxWidth: 760 }, longStep && { textAlign: 'left', alignSelf: 'stretch' }, longStep && (wide || roomy) && { alignSelf: 'center' }]}>{stepText}</Text>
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
                      onPress={() => addTimer(page, mins, timerPurpose(stepText, ingredients.map((it) => it.x), page))}
                      style={[s.timerBtn, timers.length >= MAX_TIMERS && { opacity: 0.4 }]}
                      disabled={timers.length >= MAX_TIMERS}
                      hoverStyle={{ backgroundColor: C.pink }}
                      accessibilityLabel={`Wecker auf ${mins} Minuten stellen`}
                    >
                      <View style={s.tLine}>
                        <AlarmClock size={22} />
                        <Text style={s.timerBtnText}>{`Wecker · ${mins}\u00A0Min.`}</Text>
                      </View>
                      <Text style={s.timerFor} numberOfLines={1}>für „{timerPurpose(stepText, ingredients.map((it) => it.x), page)}“</Text>
                    </Hov>
                  )}
                  {!!stepTimer && (
                    <Hov
                      onPress={() => stepLeft === 0 && removeTimer(stepTimer.id)}
                      disabled={stepLeft > 0}
                      style={[s.timerBtn, stepLeft === 0 && { backgroundColor: C.red, borderColor: C.red }, stepLeft > 0 && { borderStyle: 'dashed' }]}
                      hoverStyle={{ opacity: 0.85 }}
                      accessibilityLabel={stepLeft === 0 ? 'Wecker abstellen' : `Wecker läuft, noch ${mmss(stepLeft)}`}
                    >
                      <View style={s.tLine}>
                        <AlarmClock size={stepLeft === 0 ? 24 : 26} color={stepLeft === 0 ? C.paper : C.red} ringing={stepLeft === 0 && !ringing} />
                        {stepLeft === 0 ? (
                          <Text style={[s.timerBtnText, { fontSize: 22, color: C.paper }]}>Zeit ist um! Abstellen ✓</Text>
                        ) : (
                          <>
                            <Text style={s.timerBig}>{mmss(stepLeft)}</Text>
                            <Text style={s.timerFor}>läuft</Text>
                          </>
                        )}
                      </View>
                    </Hov>
                  )}
                </>
              )}
              {page === last && (
                <>
                  <View style={{ transform: [{ scale: 1.6 * fit }], marginVertical: Math.round(30 * fit) }}>
                    <PlateIllustration />
                  </View>
                  <Text style={s.done}>Guten Appetit!</Text>
                  <Text style={s.sub}>Hmm, wie das duftet. Ab an den Tisch, solange es warm ist.</Text>
                  <View style={{ marginTop: Math.round(22 * fit), transform: [{ rotate: '-8deg' }], opacity: 0.9 }}>
                    <Seal size={Math.round((wide ? 190 : 140) * fit)} />
                  </View>
                </>
              )}
            </View>
          </ScrollView>
        </Animated.View>
      </View>

      <View style={[{ paddingHorizontal: wide ? 48 : 22 }, BOX]}>
      <View style={s.foot}>
        {page > 0 ? (
          <Hov onPress={() => go(page - 1)} style={[s.backBtn, wide && { minWidth: 190 }]} hoverStyle={{ backgroundColor: C.blush }} accessibilityLabel="Vorheriger Schritt">
            <Text style={s.backText}>← Zurück</Text>
          </Hov>
        ) : (
          <View />
        )}
        {wide && page > 0 && page < last && <Text style={s.hint}>Mit Pfeiltasten oder Leertaste blättern · Esc beendet</Text>}
        {page < last ? (
          <Hov onPress={() => go(page + 1)} style={[s.nextBtn, wide && { minWidth: 190 }]} hoverStyle={s.nextHover} pressStyle={BTN.pressed} accessibilityLabel="Nächster Schritt">
            <View style={BTN.frame} pointerEvents="none" />
            <Text style={s.nextText}>{page === 0 ? 'Los geht’s →' : page === steps.length ? 'Fertig →' : 'Weiter →'}</Text>
          </Hov>
        ) : (
          <Hov onPress={onClose} style={[s.nextBtn, !wide && { paddingHorizontal: 20, flexShrink: 1 }]} hoverStyle={s.nextHover} pressStyle={BTN.pressed}>
            <View style={BTN.frame} pointerEvents="none" />
            <Text style={s.nextText}>{wide ? 'Zurück zum Rezept' : 'Zum Rezept'}</Text>
          </Hov>
        )}
      </View>
      </View>

      {/* Klingel-Karte: erscheint, sobald ein Wecker abgelaufen ist */}
      {ringing && (
        <View style={[StyleSheet.absoluteFill, s.ringBack]} pointerEvents="box-none">
          <PopIn>
          <View style={[s.ringCard, { width: Math.min(380, width - 40) }]} accessibilityRole="alert">
            <AlarmClock size={wide ? 112 : 92} color={C.red} ringing />
            <Text style={s.ringTitle}>ZEIT IST UM!</Text>
            <Text style={s.ringLabel}>{ringing.label}</Text>
            {ringing.step > 0 && <Text style={s.ringWhere}>Schritt {ringing.step}</Text>}
            <Hov onPress={() => removeTimer(ringing.id)} style={[s.nextBtn, { marginTop: 22, alignSelf: 'stretch' }]} hoverStyle={s.nextHover} pressStyle={BTN.pressed} accessibilityLabel="Wecker abstellen">
              <View style={BTN.frame} pointerEvents="none" />
              <Text style={[s.nextText, { textAlign: 'center' }]}>Abstellen ✓</Text>
            </Hov>
            {ringing.step > 0 && ringing.step !== page && (
              <Hov
                onPress={() => {
                  removeTimer(ringing.id);
                  go(ringing.step);
                }}
                style={s.ringLink}
                accessibilityLabel={`Abstellen und zu Schritt ${ringing.step}`}
              >
                <Text style={s.ringLinkText}>Abstellen und zu Schritt {ringing.step}</Text>
              </Hov>
            )}
          </View>
          </PopIn>
        </View>
      )}
    </Animated.View>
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
  barHit: { flex: 1, paddingVertical: 20 },
  barSeg: { height: 4, borderRadius: 2, backgroundColor: C.sand },
  page: { flexGrow: 1, justifyContent: 'center', paddingVertical: 28 },
  inner: { width: '100%', alignSelf: 'center', alignItems: 'center' },
  big: { fontFamily: F.display, fontSize: 56, lineHeight: 56, color: C.red, marginTop: 18, paddingTop: 6, textAlign: 'center' },
  sub: { fontFamily: F.italic, fontSize: 17, color: C.mut, marginTop: 8, textAlign: 'center' },
  ingWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 22 },
  ing: { backgroundColor: C.pink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8, maxWidth: '100%', borderWidth: 1.5, borderColor: C.pink },
  ingSmall: { backgroundColor: C.pink, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, maxWidth: '100%', borderWidth: 1.5, borderColor: C.pink },
  ingSmallText: { fontFamily: F.body, fontSize: 14, color: C.ink },
  ingMissing: { backgroundColor: 'transparent', borderColor: C.red, borderStyle: 'dashed' },
  ingBasic: { backgroundColor: C.sand, borderColor: C.sand },
  timerBtn: { marginTop: 22, borderWidth: 1.5, borderColor: C.red, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 6, minHeight: 52, justifyContent: 'center', alignItems: 'center', maxWidth: '100%' },
  timerFor: { fontFamily: F.italic, fontSize: 14, color: C.mut, textAlign: 'center' },
  timerBig: { fontFamily: F.display, fontSize: 34, lineHeight: 38, color: C.red, paddingTop: 4, fontVariant: ['tabular-nums'] },
  timerBtnText: { fontFamily: F.semibold, fontSize: 16, color: C.red, textAlign: 'center' },
  addBtn: { borderWidth: 1.5, borderColor: C.red, borderRadius: 999, paddingHorizontal: 14, minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  addBtnText: { fontFamily: F.semibold, fontSize: 15, color: C.red },
  timerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingTop: 14 },
  tChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.paper, borderRadius: 2, overflow: 'hidden', borderWidth: 1.5, borderColor: C.pink, minHeight: 52 },
  tChipDone: { backgroundColor: C.red, borderColor: C.red },
  tFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: C.blush },
  tMain: { paddingLeft: 14, paddingRight: 6, paddingVertical: 6, justifyContent: 'center' },
  tLabel: { fontFamily: F.semibold, fontSize: 13, color: C.red },
  tLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tDone: { fontFamily: F.semibold, fontSize: 17, lineHeight: 26, color: C.paper },
  tWhere: { fontFamily: F.body, fontSize: 12, color: C.mut },
  tTime: { fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.ink, paddingTop: 3, fontVariant: ['tabular-nums'] },
  tX: { width: 44, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tXText: { fontSize: 20, color: C.red },
  pick: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, flexShrink: 1, maxWidth: '100%' },
  pickLabel: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2, color: C.mut, marginRight: 2 },
  pickInput: { borderBottomWidth: 1, borderColor: C.red, fontFamily: F.body, fontSize: 16, color: C.ink, paddingVertical: 8, minHeight: 44 },
  ringBack: { backgroundColor: 'rgba(250,244,230,0.78)', alignItems: 'center', justifyContent: 'center' },
  ringCard: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.red, borderRadius: 2, paddingVertical: 28, paddingHorizontal: 26, alignItems: 'center', shadowColor: '#EDA08F', shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 8, height: 8 } },
  ringTitle: { fontFamily: F.display, fontSize: 40, lineHeight: 44, color: C.red, marginTop: 14, paddingTop: 4 },
  ringLabel: { fontFamily: F.semibold, fontSize: 19, color: C.ink, marginTop: 6, textAlign: 'center' },
  ringWhere: { fontFamily: F.italic, fontSize: 15, color: C.mut, marginTop: 4 },
  ringLink: { marginTop: 12, minHeight: 40, justifyContent: 'center' },
  ringLinkText: { fontFamily: F.semibold, fontSize: 15, color: C.red, textDecorationLine: 'underline' },
  pickBtn: { borderWidth: 1, borderColor: C.red, borderRadius: 999, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center' },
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
    gap: 12,
  },
  backBtn: BTN.ghost,
  backText: BTN.ghostText,
  hint: { fontFamily: F.italic, fontSize: 15, color: C.ink, opacity: 0.7 },
  nextBtn: BTN.box,
  nextHover: BTN.hover,
  nextText: BTN.text,
});

/** Findet "8 Minuten", "8 Min." oder "8-10 Minuten" (nimmt die größere Zahl). */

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


/** Kleiner Wecker zum Klingeln: wackelt, solange ringing gesetzt ist. */
export function AlarmClock({ size = 40, color = C.red, ringing = false }: { size?: number; color?: string; ringing?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!ringing || reduceMotion()) return;
    const shake = (to: number) => Animated.timing(v, { toValue: to, duration: 60, easing: Easing.linear, useNativeDriver: ND });
    const loop = Animated.loop(Animated.sequence([shake(1), shake(-1), shake(1), shake(-1), shake(1), shake(-1), shake(0), Animated.delay(520)]));
    loop.start();
    return () => {
      loop.stop();
      v.setValue(0);
    };
  }, [ringing, v]);
  const rot = v.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] });
  const jump = v.interpolate({ inputRange: [-1, 0, 1], outputRange: [-size * 0.03, 0, -size * 0.03] });
  const waves = v.interpolate({ inputRange: [-1, 0, 1], outputRange: [1, 0.25, 1] });
  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      {ringing && (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: waves }]}>
          <Svg width={size} height={size} viewBox="0 0 48 48">
            <Path d="M4 18 Q1.5 24 4 30 M44 18 Q46.5 24 44 30" stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: jump }, { rotate: rot }] }]}>
        <Svg width={size} height={size} viewBox="0 0 48 48">
          <Path d="M8.5 14 A7 7 0 0 1 18 6.2 Z" fill={color} />
          <Path d="M39.5 14 A7 7 0 0 0 30 6.2 Z" fill={color} />
          <Path d="M20 7.4 L28 7.4 M24 7.4 L24 10.6" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Path d="M14 39.5 L11 43.5 M34 39.5 L37 43.5" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
          <Circle cx="24" cy="26" r="14.5" fill={color} />
          <Circle cx="24" cy="26" r="11" fill={color === C.paper ? C.red : C.paper} />
          <Path d="M24 26 L24 18.6 M24 26 L29 29" stroke={color} strokeWidth={2} strokeLinecap="round" />
          <Circle cx="24" cy="26" r="1.6" fill={color} />
        </Svg>
      </Animated.View>
    </View>
  );
}
