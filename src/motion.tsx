import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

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
  // nach dem Einblenden ohne Deckkraft/Verschiebung weiterzeichnen: Safari lässt solche Ebenen sonst
  // kurz verschwinden, wenn ein Knopf daneben beim Überfahren seine Ebene wechselt
  const [done, setDone] = useState(reduce);
  useEffect(() => {
    if (reduce) return;
    Animated.timing(v, {
      toValue: 1,
      duration: 360,
      delay,
      easing: EASE,
      useNativeDriver: ND,
    }).start(({ finished }) => finished && setDone(true));
  }, [v, delay]);
  if (done) return <Animated.View style={style}>{children}</Animated.View>;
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
  const [done, setDone] = useState(reduce);
  useEffect(() => {
    if (reduce) return;
    Animated.spring(v, {
      toValue: 1,
      friction: 6,
      tension: 140,
      useNativeDriver: ND,
    }).start(({ finished }) => finished && setDone(true));
  }, [v]);
  if (done) return <Animated.View style={style}>{children}</Animated.View>;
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

/** Weiche CSS-Übergänge im Browser, damit Hover-Farben nicht hart umspringen. */
const WEB_TRANSITION: any =
  Platform.OS === 'web' ? { transitionProperty: 'background-color, opacity, transform, border-color, box-shadow', transitionDuration: '140ms', transitionTimingFunction: 'ease-out' } : null;

/** Pressable mit Hover-Zustand (Maus am Mac). Auf dem iPhone verhält es sich wie ein normales Pressable. */
export function Hov({ style, hoverStyle, pressStyle, onHoverIn, onHoverOut, ...rest }: PressableProps & { hoverStyle?: StyleProp<ViewStyle>; pressStyle?: StyleProp<ViewStyle> }) {
  const [h, setH] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      onHoverIn={(e) => {
        setH(true);
        onHoverIn?.(e);
      }}
      onHoverOut={(e) => {
        setH(false);
        onHoverOut?.(e);
      }}
      style={(st) => [WEB_TRANSITION, typeof style === 'function' ? style(st) : style, (h || st.pressed) && !rest.disabled && (st.pressed ? (pressStyle ?? hoverStyle) : hoverStyle)]}
    />
  );
}

/** Animierter Hover-Wert 0..1 für aufwendigere Effekte (Anheben, Wackeln). */
export function useHover() {
  const v = useRef(new Animated.Value(0)).current;
  const to = (x: number) => (reduce ? v.setValue(x) : Animated.spring(v, { toValue: x, friction: 7, tension: 160, useNativeDriver: ND }).start());
  return { v, onHoverIn: () => to(1), onHoverOut: () => to(0) };
}

/** Bewegt den Inhalt beim Überfahren leicht (für Listenzeilen und Zeichnungen). */
export function HoverShift({ children, x = 0, rotate = 0, scale = 1, style }: { children: ReactNode; x?: number; rotate?: number; scale?: number; style?: StyleProp<ViewStyle> }) {
  const hv = useHover();
  return (
    <Pressable onHoverIn={hv.onHoverIn} onHoverOut={hv.onHoverOut} style={style as any} accessible={false} focusable={false} tabIndex={-1}>
      <Animated.View
        style={{
          transform: [
            { translateX: hv.v.interpolate({ inputRange: [0, 1], outputRange: [0, x] }) },
            { rotate: hv.v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${rotate}deg`] }) },
            { scale: hv.v.interpolate({ inputRange: [0, 1], outputRange: [1, scale] }) },
          ],
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
