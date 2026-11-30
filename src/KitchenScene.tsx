import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { ND, reduceMotion } from './motion';
import { C } from './theme';

// Ladeanimation: eine kleine Strichfigur mit Kochmütze schnippelt in der Küche, im Topf blubbert es.
// Jede bewegte Teilfigur ist eine eigene SVG-Ebene, die als Ganzes animiert wird (läuft im Browser und auf dem iPhone).
const VB_W = 240;
const VB_H = 160;
const line = { stroke: C.ink, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const CREAM = '#FFFDF5';

function Layer({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      {children}
    </Svg>
  );
}

export function KitchenScene({ width = 280 }: { width?: number }) {
  const w = width;
  const h = (width * VB_H) / VB_W;
  const k = w / VB_W; // Pixel pro viewBox-Einheit
  const chop = useRef(new Animated.Value(0)).current;
  const steam = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion()) return;
    const loops = [
      Animated.loop(
        Animated.sequence([
          Animated.timing(chop, { toValue: 1, duration: 230, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
          Animated.timing(chop, { toValue: 0, duration: 170, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        ]),
      ),
      Animated.loop(Animated.timing(steam, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: ND })),
      Animated.loop(
        Animated.sequence([
          Animated.timing(bob, { toValue: 1, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
          Animated.timing(bob, { toValue: 0, duration: 800, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [chop, steam, bob]);

  // Arm dreht sich um die Schulter (108, 64): hoch = -14°, runter = 0°.
  const armRot = chop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-18deg'] });
  const headRot = bob.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  // Scheibchen hüpfen kurz, wenn das Messer unten ist.
  const hop = (d: number) => chop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -d * k, -d * 0.4 * k] });
  const steamY = steam.interpolate({ inputRange: [0, 1], outputRange: [6 * k, -14 * k] });
  const steamO = steam.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 1, 0.8, 0] });
  const lid = chop.interpolate({ inputRange: [0, 1], outputRange: [0, -1.6 * k] });
  const full = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };

  return (
    <View style={{ width: w, height: h }} accessibilityLabel="Zeichnung: Eine kleine Köchin schnippelt Zutaten, im Topf blubbert es">
      {/* Hintergrund: Regal, Herd, Topf, Arbeitsplatte, Körper der Figur */}
      <Layer w={w} h={h}>
        {/* Regal mit Gläsern */}
        <Path d="M18 34 L76 34" {...line} />
        <Path d="M24 34 L24 22 Q24 18 28 18 L34 18 Q38 18 38 22 L38 34" {...line} fill={C.pink} />
        <Path d="M24 22 L38 22" {...line} />
        <Path d="M46 34 L46 16 Q46 13 50 13 L56 13 Q60 13 60 16 L60 34" {...line} fill="#F7E08A" />
        <Path d="M46 19 L60 19" {...line} />
        <Circle cx="69" cy="29" r="5" fill={C.red} />
        <Circle cx="69" cy="29" r="5" {...line} />
        {/* Kräutertopf am Fenster */}
        <Path d="M138 8 L170 8 L170 40 L138 40 Z M154 8 L154 40 M138 24 L170 24" {...line} />

        {/* Körper der Figur: Hals, Rumpf mit Schürze */}
        <Path d="M108 56 L108 112" {...line} strokeWidth={2.2} />
        <Path d="M98 72 Q108 68 118 72 L120 112 L96 112 Z" fill={C.pink} />
        <Path d="M98 72 Q108 68 118 72 L120 112 M98 72 L96 112" {...line} />
        <Path d="M100 74 L104 64 M116 74 L112 64" {...line} strokeWidth={1.3} />
        {/* linker Arm hält die Möhre fest */}
        <Path d="M108 64 Q94 72 88 86 Q86 94 80 100" {...line} strokeWidth={2.2} />

        {/* Topf auf dem Herd */}
        <Ellipse cx="200" cy="109" rx="30" ry="4" fill={C.pink} />
        <Path d="M176 82 L178 104 Q179 108 184 108 L216 108 Q221 108 222 104 L224 82" {...line} fill={CREAM} />
        <Path d="M176 86 L170 86 M224 86 L230 86" {...line} />
        <Path d="M180 108 L178 112 M220 108 L222 112" {...line} />

        {/* Arbeitsplatte (verdeckt die Beine) */}
        <Rect x="8" y="112" width="224" height="40" fill={C.bg} />
        <Path d="M6 112 L234 112" {...line} />
        <Path d="M14 112 L14 150 M226 112 L226 150 M120 118 L120 150" {...line} strokeWidth={1.2} />
        <Path d="M58 128 L76 128 M164 128 L182 128" {...line} strokeWidth={1.4} />
        {/* Brett mit Möhre */}
        <Ellipse cx="117" cy="111" rx="54" ry="3" fill={C.pink} />
        <Path d="M64 104 L174 104 Q176 104 176 106 L176 108 Q176 110 174 110 L64 110 Q62 110 62 108 L62 106 Q62 104 64 104 Z" {...line} fill="#E9C99A" />
        <Path d="M60 98 Q60 94 66 95 L110 99 Q114 100 110 102 L66 103 Q60 102 60 98 Z" {...line} fill="#E8893A" />
        <Path d="M60 98 L52 92 M60 98 L52 100 M60 98 L54 96" stroke="#7FA05A" strokeWidth={2} strokeLinecap="round" />
        <Path d="M74 97 L74 103 M86 98 L86 103 M98 99 L98 102" {...line} strokeWidth={1} />
        <Circle cx="80" cy="100" r="2" fill={C.ink} />
      </Layer>

      {/* Dampf aus dem Topf */}
      <Animated.View style={[full, { opacity: steamO, transform: [{ translateY: steamY }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M190 74 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" stroke={C.red} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d="M202 72 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" {...line} strokeWidth={1.4} />
          <Path d="M214 74 c-4 -4 4 -8 0 -12" {...line} strokeWidth={1.4} />
        </Layer>
      </Animated.View>
      {/* klappernder Deckel */}
      <Animated.View style={[full, { transform: [{ translateY: lid }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M172 82 Q200 72 228 82 Z" {...line} fill={C.red} />
          <Circle cx="200" cy="75" r="2.6" {...line} fill={CREAM} />
        </Layer>
      </Animated.View>

      {/* Möhrenscheiben hüpfen */}
      {[
        { x: 159, d: 8 },
        { x: 165.5, d: 12 },
        { x: 171, d: 6 },
      ].map((p, i) => (
        <Animated.View key={i} style={[full, { transform: [{ translateY: hop(p.d) }] }]} pointerEvents="none">
          <Layer w={w} h={h}>
            <Ellipse cx={p.x} cy="101.5" rx="3" ry="2.4" fill="#E8893A" />
            <Ellipse cx={p.x} cy="101.5" rx="3" ry="2.4" {...line} strokeWidth={1.2} />
          </Layer>
        </Animated.View>
      ))}

      {/* Kopf mit Kochmütze, wiegt sich leicht */}
      <Animated.View style={[full, { transformOrigin: `${108 * k}px ${56 * k}px`, transform: [{ rotate: headRot }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Circle cx="108" cy="44" r="12" {...line} fill={CREAM} />
          <Path d="M97 36 Q92 22 102 24 Q106 14 114 22 Q124 20 120 36 Z" {...line} fill={CREAM} />
          <Path d="M98 32 L119 32" {...line} strokeWidth={1.3} />
          <Circle cx="103.5" cy="45" r="1.3" fill={C.ink} />
          <Circle cx="112.5" cy="45" r="1.3" fill={C.ink} />
          <Path d="M104 50 Q108 53 112 50" {...line} strokeWidth={1.4} />
          <Circle cx="100" cy="49" r="2.2" fill={C.pink} />
          <Circle cx="116" cy="49" r="2.2" fill={C.pink} />
        </Layer>
      </Animated.View>

      {/* rechter Arm mit Messer: hackt auf und ab */}
      <Animated.View style={[full, { transformOrigin: `${108 * k}px ${64 * k}px`, transform: [{ rotate: armRot }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M108 64 Q120 70 124 82 Q126 90 128 96" {...line} strokeWidth={2.2} />
          <Path d="M125 96 L134 96" {...line} strokeWidth={3.4} />
          <Path d="M133 94 L152 94 Q153 103 146 103 L133 103 Z" {...line} fill={CREAM} strokeWidth={1.4} />
        </Layer>
      </Animated.View>
    </View>
  );
}
