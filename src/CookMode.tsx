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
  const { width } = useWindowDimensions();
  const wide = width >= 860;
  const steps = r?.steps ?? [];
  const last = steps.length + 1;
  const pageRef = useRef(0);
  pageRef.current = page;
  const x = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (r) setPage(0);
  }, [r]);

  function go(next: number) {
    const cur = pageRef.current;
    if (next < 0 || next > last || next === cur) {
      Animated.spring(x, { toValue: 0, friction: 7, tension: 120, useNativeDriver: ND }).start();
      return;
    }
    const dir = next > cur ? 1 : -1;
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
  const ingredients = [...r.used, ...r.missing, ...r.basics];
  const textSize = wide ? 40 : steps[page - 1] && steps[page - 1].length > 140 ? 24 : 28;

  return (
    <View style={[StyleSheet.absoluteFill, s.wrap]}>
      {/* Kopf: Titel, Fortschritt, Schließen */}
      <View style={[s.head, { paddingHorizontal: wide ? 48 : 22 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.kicker}>KOCHMODUS</Text>
          <Text style={s.title} numberOfLines={1}>
            {r.name.toUpperCase()}
          </Text>
        </View>
        <Hov onPress={onClose} hitSlop={10} style={s.close} accessibilityLabel="Kochmodus beenden" hoverStyle={{ backgroundColor: C.pink }}>
          <Text style={s.closeX}>×</Text>
        </Hov>
      </View>
      <View style={[s.bar, { marginHorizontal: wide ? 48 : 22 }]}>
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
                      <View key={it + i} style={s.ing}>
                        <Text style={s.ingText}>{it}</Text>
                      </View>
                    ))}
                  </View>
                </>
              )}
              {page > 0 && page < last && (
                <>
                  <Text style={[s.stepNo, wide && { fontSize: 200, lineHeight: 190 }]}>{page}</Text>
                  <Text style={s.of}>
                    SCHRITT {page} VON {steps.length}
                  </Text>
                  <Text style={[s.stepText, { fontSize: textSize, lineHeight: Math.round(textSize * 1.4) }]}>{steps[page - 1]}</Text>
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

      <View style={[s.foot, { paddingHorizontal: wide ? 48 : 22 }]}>
        {page > 0 ? (
          <Hov onPress={() => go(page - 1)} style={s.backBtn} hoverStyle={{ backgroundColor: '#F3E3CC' }} accessibilityLabel="Vorheriger Schritt">
            <Text style={s.backText}>← Zurück</Text>
          </Hov>
        ) : (
          <View />
        )}
        {wide && page > 0 && page < last && <Text style={s.hint}>Tipp: Pfeiltasten oder Leertaste</Text>}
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

const WEB_NOSELECT: any = Platform.OS === 'web' ? { userSelect: 'none', cursor: 'grab' } : null;

const s = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  head: { flexDirection: 'row', alignItems: 'center', paddingTop: 18, paddingBottom: 10, gap: 12 },
  kicker: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, color: C.red },
  title: { fontFamily: F.display, fontSize: 28, lineHeight: 32, color: C.ink, paddingTop: 2 },
  close: { width: 44, height: 44, borderRadius: 999, borderWidth: HAIRLINE, borderColor: C.red, alignItems: 'center', justifyContent: 'center' },
  closeX: { fontSize: 26, color: C.red, marginTop: -3 },
  bar: { flexDirection: 'row', gap: 6 },
  barHit: { flex: 1, paddingVertical: 8 },
  barSeg: { height: 4, borderRadius: 2, backgroundColor: '#E6D9BD' },
  page: { flexGrow: 1, justifyContent: 'center', paddingVertical: 28 },
  inner: { width: '100%', alignSelf: 'center', alignItems: 'center' },
  big: { fontFamily: F.display, fontSize: 56, lineHeight: 56, color: C.red, marginTop: 18, paddingTop: 6, textAlign: 'center' },
  sub: { fontFamily: F.italic, fontSize: 17, color: C.mut, marginTop: 8, textAlign: 'center' },
  ingWrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 22 },
  ing: { backgroundColor: C.pink, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  ingText: { fontFamily: F.body, fontSize: 17, color: C.ink },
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
  backBtn: { minHeight: 52, paddingHorizontal: 18, justifyContent: 'center', borderRadius: 2 },
  backText: { fontFamily: F.semibold, fontSize: 16, color: C.red },
  hint: { fontFamily: F.italic, fontSize: 13, color: C.mut },
  nextBtn: { backgroundColor: C.red, borderRadius: 2, minHeight: 52, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  nextHover: { backgroundColor: '#B82E22', transform: [{ translateY: -2 }] },
  nextText: { fontFamily: F.display, color: C.paper, fontSize: 26, letterSpacing: 0.5 },
});
