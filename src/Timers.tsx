import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { Hov, ND, PopIn, reduceMotion } from './motion';
import { BTN, C, F } from './theme';

// Küchenwecker: laufen für die ganze App, nicht nur im Kochmodus. So klingelt ein Wecker auch,
// wenn Vicky gerade die Zutatenliste oder die Vorschläge ansieht, und er übersteht ein Neuladen.

export type Wecker = { id: number; step: number; end: number; total: number; label: string; recipe?: string };

export const MAX_TIMERS = 4;

export const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

let audio: any = null;
/** Ton vorbereiten. Muss aus einem Antippen heraus aufgerufen werden, sonst bleibt Safari auf dem iPhone stumm. */
function primeAudio() {
  if (Platform.OS !== 'web') return;
  try {
    const A: any = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!A) return;
    if (!audio) audio = new A();
    if (audio.state === 'suspended') audio.resume?.().catch?.(() => {});
  } catch {}
}

/** Kurzer Gong im Browser, wenn der Wecker abläuft. */
function beep() {
  if (Platform.OS !== 'web') return;
  try {
    primeAudio();
    const ctx = audio;
    if (!ctx) return;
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

export interface TimersApi {
  timers: Wecker[];
  /** Sekunden bis zum Klingeln (0 = abgelaufen) */
  leftOf: (t: Wecker) => number;
  /** der Wecker, der gerade klingelt */
  ringing: Wecker | undefined;
  add: (step: number, mins: number, label: string, recipe?: string) => void;
  remove: (id: number) => void;
  /** gespeicherte Wecker nach dem Neuladen wieder aufnehmen */
  restore: (list: Wecker[]) => void;
}

/** Alle Küchenwecker der App. `awake` hält den Bildschirm zusätzlich an (Kochmodus offen). */
export function useTimers(awake: boolean): TimersApi {
  const [timers, setTimers] = useState<Wecker[]>([]);
  const nextId = useRef(1);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!timers.length) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [timers.length]);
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
  const add = useCallback((step: number, mins: number, label: string, recipe?: string) => {
    primeAudio();
    setTimers((ts) => (ts.length >= MAX_TIMERS ? ts : [...ts, { id: nextId.current++, step, end: Date.now() + mins * 60000, total: mins, label, recipe }]));
  }, []);
  const remove = useCallback((id: number) => {
    rung.current.delete(id);
    setTimers((ts) => ts.filter((t) => t.id !== id));
  }, []);
  const restore = useCallback((list: Wecker[]) => {
    // was beim Neuladen schon länger als zehn Minuten abgelaufen ist, braucht niemand mehr
    const keep = list.filter((t) => t.end > Date.now() - 10 * 60000).slice(0, MAX_TIMERS);
    nextId.current = keep.reduce((m, t) => Math.max(m, t.id), 0) + 1;
    setTimers(keep);
  }, []);

  // Bildschirm bleibt an, solange gekocht wird oder ein Wecker läuft (Safari ab 16.4, Chrome)
  const keep = awake || timers.length > 0;
  useEffect(() => {
    if (Platform.OS !== 'web' || !keep) return;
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
  }, [keep]);

  return { timers, leftOf, ringing: timers.find((t) => leftOf(t) === 0), add, remove, restore };
}

/**
 * Klingel-Karte: erscheint, sobald ein Wecker abgelaufen ist. Leertaste, Enter oder Esc stellen ihn ab,
 * ohne dass dahinter geblättert oder etwas geschlossen wird.
 */
export function AlarmCard({ t, goto }: { t: TimersApi; goto?: (step: number) => void }) {
  const { width } = useWindowDimensions();
  const ringing = t.ringing;
  const id = ringing?.id;
  useEffect(() => {
    if (Platform.OS !== 'web' || id == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'Enter' && e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === 'keydown') t.remove(id);
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKey, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!ringing) return null;
  const wide = width >= 860;
  return (
    <View style={[StyleSheet.absoluteFill, s.ringBack]}>
      <PopIn>
        <View style={[s.ringCard, { width: Math.min(380, width - 40) }]} accessibilityRole="alert">
          <AlarmClock size={wide ? 112 : 92} color={C.red} ringing />
          <Text style={s.ringTitle}>ZEIT IST UM!</Text>
          <Text style={s.ringLabel}>{ringing.label}</Text>
          {ringing.step > 0 && <Text style={s.ringWhere}>Schritt {ringing.step}{ringing.recipe ? ` · ${ringing.recipe}` : ''}</Text>}
          <Hov onPress={() => t.remove(ringing.id)} style={[BTN.box, { marginTop: 22, alignSelf: 'stretch' }]} hoverStyle={BTN.hover} pressStyle={BTN.pressed} accessibilityLabel="Wecker abstellen">
            <View style={BTN.frame} pointerEvents="none" />
            <Text style={[BTN.text, { textAlign: 'center' }]}>Abstellen ✓</Text>
          </Hov>
          {!!goto && ringing.step > 0 && (
            <Hov
              onPress={() => {
                t.remove(ringing.id);
                goto(ringing.step);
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
  );
}

/** Kleine Zeile außerhalb des Kochmodus: zeigt, dass ein Wecker läuft, und wie lange noch. */
export function TimerPill({ t, onPress }: { t: TimersApi; onPress?: () => void }) {
  const running = t.timers.filter((x) => t.leftOf(x) > 0).sort((a, b) => a.end - b.end);
  if (!running.length) return null;
  const first = running[0];
  const more = running.length - 1;
  const body = (
    <View style={s.pillLine}>
      <AlarmClock size={20} />
      <Text style={s.pillLabel} numberOfLines={1}>
        {first.label}
      </Text>
      <Text style={s.pillTime}>{mmss(t.leftOf(first))}</Text>
      {more > 0 && <Text style={s.pillMore}>+{more}</Text>}
    </View>
  );
  const label = `Wecker läuft: ${first.label}, noch ${mmss(t.leftOf(first))}${more > 0 ? `, und ${more} weitere` : ''}`;
  return onPress ? (
    <Hov onPress={onPress} style={s.pill} hoverStyle={{ backgroundColor: C.blush }} accessibilityLabel={`${label}. Zum Kochmodus`}>
      {body}
    </Hov>
  ) : (
    <View style={s.pill} accessibilityLabel={label}>
      {body}
    </View>
  );
}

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

const s = StyleSheet.create({
  ringBack: { backgroundColor: 'rgba(247,240,220,0.8)', alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  ringCard: { backgroundColor: C.bg, borderWidth: 1, borderColor: C.red, borderRadius: 2, paddingVertical: 28, paddingHorizontal: 26, alignItems: 'center', shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 8, height: 8 } },
  ringTitle: { fontFamily: F.display, fontSize: 40, lineHeight: 44, color: C.red, marginTop: 14, paddingTop: 4 },
  ringLabel: { fontFamily: F.semibold, fontSize: 19, color: C.ink, marginTop: 6, textAlign: 'center' },
  ringWhere: { fontFamily: F.italic, fontSize: 15, color: C.mut, marginTop: 4, textAlign: 'center' },
  ringLink: { marginTop: 12, minHeight: 44, justifyContent: 'center' },
  ringLinkText: { fontFamily: F.semibold, fontSize: 15, color: C.red, textDecorationLine: 'underline' },
  pill: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, borderColor: C.pink, backgroundColor: C.paper, paddingHorizontal: 14, maxWidth: '100%' },
  pillLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillLabel: { fontFamily: F.semibold, fontSize: 14, color: C.red, flexShrink: 1 },
  pillTime: { fontFamily: F.display, fontSize: 24, lineHeight: 28, color: C.ink, paddingTop: 3, fontVariant: ['tabular-nums'] },
  pillMore: { fontFamily: F.body, fontSize: 13, color: C.mut },
});
