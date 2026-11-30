import { useEffect, useRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, type StyleProp, type ViewStyle } from 'react-native';

// Kleine, ruhige Bewegungen. Wer in iOS "Bewegung reduzieren" eingeschaltet hat, bekommt keine Animationen.
export const ND = Platform.OS !== 'web';
let reduce = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => (reduce = v))
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => (reduce = v));
export const reduceMotion = () => reduce;

export const EASE = Easing.out(Easing.cubic);

/** Blendet Inhalt beim Erscheinen weich von unten ein, optional verzögert (für Listen nacheinander). */
export function FadeIn({ delay = 0, dy = 14, style, children }: { delay?: number; dy?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return;
    Animated.timing(v, {
      toValue: 1,
      duration: 360,
      delay,
      easing: EASE,
      useNativeDriver: ND,
    }).start();
  }, [v, delay]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [
            {
              translateY: v.interpolate({
                inputRange: [0, 1],
                outputRange: [dy, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Lässt ein Element kurz aufploppen (z. B. eine neu eingetragene Zutat). */
export function PopIn({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const v = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  useEffect(() => {
    if (reduce) return;
    Animated.spring(v, {
      toValue: 1,
      friction: 6,
      tension: 140,
      useNativeDriver: ND,
    }).start();
  }, [v]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v,
          transform: [
            {
              scale: v.interpolate({
                inputRange: [0, 1],
                outputRange: [0.6, 1],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Sanftes Auf und Ab, solange etwas lädt. */
export function Bob({ children }: { children: ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, {
          toValue: 1,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: ND,
        }),
        Animated.timing(v, {
          toValue: 0,
          duration: 700,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: ND,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return (
    <Animated.View
      style={{
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -6],
            }),
          },
          {
            rotate: v.interpolate({
              inputRange: [0, 1],
              outputRange: ['-2deg', '2deg'],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

/** Wert, der beim Drücken federnd kleiner wird (für antippbare Karten). */
export function usePressScale() {
  const v = useRef(new Animated.Value(1)).current;
  const to = (x: number) =>
    Animated.spring(v, {
      toValue: x,
      friction: 7,
      tension: 220,
      useNativeDriver: ND,
    }).start();
  return { scale: v, onPressIn: () => to(0.95), onPressOut: () => to(1) };
}
