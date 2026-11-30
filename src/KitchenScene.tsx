import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { ND, reduceMotion } from './motion';
import { C } from './theme';

// Ladeanimation: eine Köchin mit braunen Locken schnippelt Möhren, im Topf blubbert es, ein Herzchen steigt auf.
// Jede bewegte Teilfigur ist eine eigene SVG-Ebene, die als Ganzes animiert wird (läuft im Browser und auf dem iPhone).
const VB_W = 240;
const VB_H = 160;
const line = { stroke: C.ink, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const thin = { ...line, strokeWidth: 1.1 };
const CREAM = '#FFFDF5';
const HAIR = '#7A4A2B';
const HAIR_DARK = '#5A341C';
const SKIN = '#FBE3D0';
const CARROT = '#E8893A';
const GREEN = '#7FA05A';
const TILE = '#E8DDC2';

function Layer({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${VB_W} ${VB_H}`} style={StyleSheet.absoluteFill} pointerEvents="none">
      {children}
    </Svg>
  );
}

/** Eine Locke: kleiner gefüllter Kringel. */
const Curl = (x: number, y: number, r = 4.2) => (
  <G key={`${x}-${y}`}>
    <Circle cx={x} cy={y} r={r} fill={HAIR} />
    <Circle cx={x} cy={y} r={r} {...thin} />
    <Path d={`M${x - r * 0.45} ${y} q${r * 0.45} ${-r * 0.6} ${r * 0.6} ${r * 0.1}`} stroke={HAIR_DARK} strokeWidth={0.9} fill="none" strokeLinecap="round" />
  </G>
);

export function KitchenScene({ width = 300 }: { width?: number }) {
  const w = width;
  const h = (width * VB_H) / VB_W;
  const k = w / VB_W; // Pixel pro viewBox-Einheit
  const chop = useRef(new Animated.Value(0)).current;
  const steam = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const blink = useRef(new Animated.Value(1)).current;
  const heart = useRef(new Animated.Value(0)).current;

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
      Animated.loop(
        Animated.sequence([
          Animated.delay(2600),
          Animated.timing(blink, { toValue: 0.1, duration: 70, useNativeDriver: ND }),
          Animated.timing(blink, { toValue: 1, duration: 90, useNativeDriver: ND }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(heart, { toValue: 1, duration: 2400, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
          Animated.delay(900),
          Animated.timing(heart, { toValue: 0, duration: 0, useNativeDriver: ND }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [chop, steam, bob, blink, heart]);

  const armRot = chop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-18deg'] });
  const headRot = bob.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] });
  const curlSwing = bob.interpolate({ inputRange: [0, 1], outputRange: ['5deg', '-5deg'] });
  const hop = (d: number) => chop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -d * k, -d * 0.4 * k] });
  const steamY = steam.interpolate({ inputRange: [0, 1], outputRange: [6 * k, -14 * k] });
  const steamO = steam.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 1, 0.8, 0] });
  const lid = chop.interpolate({ inputRange: [0, 1], outputRange: [0, -1.6 * k] });
  const heartY = heart.interpolate({ inputRange: [0, 1], outputRange: [0, -38 * k] });
  const heartX = heart.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, 4 * k, 0, -4 * k, 0] });
  const heartO = heart.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 1, 0] });
  const heartS = heart.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.4, 1, 1.1] });
  const full = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };

  return (
    <View style={{ width: w, height: h }} accessibilityLabel="Zeichnung: Eine Köchin mit braunen Locken schnippelt Möhren, im Topf blubbert es">
      {/* ---------- Hintergrund ---------- */}
      <Layer w={w} h={h}>
        {/* Fliesenspiegel */}
        {[66, 78, 90, 102].map((y) => (
          <Path key={y} d={`M8 ${y} L232 ${y}`} stroke={TILE} strokeWidth={1} />
        ))}
        {Array.from({ length: 19 }, (_, i) => 8 + i * 12).map((x) => (
          <Path key={x} d={`M${x} 54 L${x} 112`} stroke={TILE} strokeWidth={1} />
        ))}
        <Path d="M8 54 L232 54" stroke={TILE} strokeWidth={1} />

        {/* Fenster mit Vorhängen und Pflänzchen */}
        <Rect x="140" y="6" width="40" height="38" fill="#EEF3F0" />
        <Path d="M140 6 L180 6 L180 44 L140 44 Z M160 6 L160 44 M140 25 L180 25" {...line} />
        <Path d="M136 4 L184 4" {...line} strokeWidth={2} />
        <Path d="M137 5 Q146 20 140 40 Q144 30 150 26 Q146 14 149 5 Z" fill={C.pink} />
        <Path d="M137 5 Q146 20 140 40 M149 5 Q146 14 150 26" {...thin} />
        <Path d="M183 5 Q174 20 180 40 Q176 30 170 26 Q174 14 171 5 Z" fill={C.pink} />
        <Path d="M183 5 Q174 20 180 40 M171 5 Q174 14 170 26" {...thin} />
        <Path d="M138 44 L182 44" {...line} strokeWidth={2.2} />
        <Path d="M162 44 L163 36 L171 36 L172 44" {...line} fill={C.red} />
        <Path d="M167 36 Q164 28 160 27 M167 36 Q168 27 173 25 M167 36 Q166 30 167 24" stroke={GREEN} strokeWidth={1.6} fill="none" strokeLinecap="round" />

        {/* Regal mit Gläsern */}
        <Path d="M16 34 L84 34" {...line} strokeWidth={2} />
        <Path d="M22 34 L22 37 M78 34 L78 37" {...line} />
        <Path d="M22 34 L22 22 Q22 18 26 18 L34 18 Q38 18 38 22 L38 34 Z" {...line} fill={C.pink} />
        <Path d="M22 22 L38 22" {...line} />
        <Rect x="25" y="25" width="10" height="6" fill={CREAM} />
        <Path d="M27 28 L33 28" {...thin} />
        <Path d="M44 34 L44 16 Q44 13 48 13 L56 13 Q60 13 60 16 L60 34 Z" {...line} fill="#F7E08A" />
        <Path d="M44 19 L60 19" {...line} />
        <Path d="M48 24 q4 -3 8 0 M48 28 q4 -3 8 0" stroke="#C99A3C" strokeWidth={1} fill="none" />
        <Circle cx="70" cy="29" r="5" fill={C.red} />
        <Circle cx="70" cy="29" r="5" {...line} />
        <Path d="M70 24 q2 -3 4 -2" stroke={GREEN} strokeWidth={1.4} fill="none" strokeLinecap="round" />

        {/* Utensilienleiste */}
        <Path d="M14 48 L52 48" {...line} strokeWidth={1.8} />
        <Path d="M20 48 L20 70 M20 70 Q14 70 14 76 Q20 82 26 76 Q26 70 20 70 Z" {...line} fill={CREAM} />
        <Path d="M33 48 L33 64 M29 64 Q29 78 33 80 Q37 78 37 64 Z M31 66 L31 76 M35 66 L35 76" {...line} />
        <Path d="M46 48 L46 66 M42 66 L50 66 L50 76 Q46 79 42 76 Z" {...line} fill={C.pink} />

        {/* Körper der Köchin: Bluse, Schürze */}
        <Path d="M104 56 L104 62 M112 56 L112 62" {...line} />
        <Path d="M92 72 Q96 62 108 61 Q120 62 124 72 L126 112 L90 112 Z" fill={CREAM} />
        <Path d="M92 72 Q96 62 108 61 Q120 62 124 72 L126 112 M92 72 L90 112" {...line} />
        <Path d="M98 76 Q108 72 118 76 L121 112 L95 112 Z" fill={C.pink} />
        <Path d="M98 76 Q108 72 118 76 L121 112 M98 76 L95 112" {...line} />
        <Path d="M98 76 L102 63 M118 76 L114 63" {...thin} />
        <Path d="M101 92 L115 92 L114 102 L102 102 Z" {...thin} fill="#F6C6B9" />
        <Path d="M104 66 Q108 70 112 66" {...thin} />
        {/* Locken, die über die Schultern fallen */}
        {Curl(94, 64, 4)}
        {Curl(122, 64, 4)}
        {Curl(92, 71, 3.6)}
        {Curl(124, 71, 3.6)}
        {/* linker Arm hält die Möhre: Ärmel, Arm */}
        <Path d="M94 70 Q86 78 84 88 Q82 94 78 98" {...line} strokeWidth={4.6} />
        <Path d="M94 70 Q86 78 84 88 Q82 94 78 98" stroke={SKIN} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <Path d="M90 74 Q94 70 97 75 L92 82 Q88 80 90 74 Z" {...line} fill={CREAM} />

        {/* Herd mit Topf */}
        <Rect x="170" y="108" width="60" height="4" fill={C.ink} />
        <Ellipse cx="200" cy="108" rx="30" ry="3" fill={C.pink} />
        <Path d="M176 82 L178 104 Q179 108 184 108 L216 108 Q221 108 222 104 L224 82" {...line} fill={CREAM} />
        <Path d="M178 92 L222 92" stroke={C.red} strokeWidth={1.4} />
        <Path d="M184 97 L186 97 M192 97 L194 97 M200 97 L202 97 M208 97 L210 97" {...thin} />
        <Path d="M176 86 Q169 86 170 90 M224 86 Q231 86 230 90" {...line} />

        {/* Arbeitsplatte mit Schubladen (verdeckt die Beine) */}
        <Rect x="8" y="112" width="224" height="40" fill={C.bg} />
        <Path d="M6 112 L234 112" {...line} strokeWidth={2.2} />
        <Path d="M12 116 L228 116" {...thin} />
        <Path d="M14 116 L14 152 M226 116 L226 152 M120 116 L120 152 M14 132 L120 132" {...thin} />
        <Path d="M58 124 L76 124 M58 142 L76 142" {...line} />
        <Circle cx="166" cy="124" r="3" {...thin} />
        <Circle cx="178" cy="124" r="3" {...thin} />
        <Circle cx="190" cy="124" r="3" {...thin} />
        <Path d="M160 132 L196 132 L196 148 L160 148 Z M164 136 L192 136" {...thin} />

        {/* Schüssel mit Tomaten links */}
        <Ellipse cx="36" cy="112" rx="18" ry="2" fill={C.pink} />
        <Circle cx="30" cy="98" r="5.5" fill={C.red} />
        <Circle cx="30" cy="98" r="5.5" {...line} />
        <Circle cx="40" cy="97" r="5" fill={C.red} />
        <Circle cx="40" cy="97" r="5" {...line} />
        <Path d="M30 93 l-2 -2 M30 93 l2 -2 M40 92 l2 -2" stroke={GREEN} strokeWidth={1.3} strokeLinecap="round" />
        <Path d="M20 100 Q22 112 35 112 Q48 112 50 100 Z" {...line} fill={CREAM} />
        <Path d="M24 104 L46 104" stroke={C.red} strokeWidth={1.2} />
        {/* Salzstreuer */}
        <Path d="M54 112 L55 100 Q58 97 61 100 L62 112 Z" {...line} fill={CREAM} />
        <Circle cx="57" cy="102" r="0.6" fill={C.ink} />
        <Circle cx="59" cy="103" r="0.6" fill={C.ink} />

        {/* Brett mit Möhre */}
        <Ellipse cx="119" cy="111" rx="54" ry="3" fill={C.pink} />
        <Path d="M66 104 L172 104 Q174 104 174 106 L174 108 Q174 110 172 110 L66 110 Q64 110 64 108 L64 106 Q64 104 66 104 Z" {...line} fill="#E9C99A" />
        <Path d="M70 107 L90 107 M100 107 L130 107" stroke="#C9A06A" strokeWidth={0.8} />
        <Path d="M68 98 Q68 94 74 95 L114 99 Q118 100 114 102 L74 103 Q68 102 68 98 Z" {...line} fill={CARROT} />
        <Path d="M68 98 L60 92 M68 98 L59 100 M68 98 L61 96" stroke={GREEN} strokeWidth={2} strokeLinecap="round" />
        <Path d="M82 97 L82 103 M94 98 L94 103 M105 99 L105 102" {...thin} />
        {/* linke Hand über der Möhre */}
        <Circle cx="78" cy="98" r="3.4" fill={SKIN} />
        <Circle cx="78" cy="98" r="3.4" {...line} />
      </Layer>

      {/* Dampf und Herzchen aus dem Topf */}
      <Animated.View style={[full, { opacity: steamO, transform: [{ translateY: steamY }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M190 74 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" stroke={C.red} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d="M202 72 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" {...line} strokeWidth={1.3} />
          <Path d="M214 74 c-4 -4 4 -8 0 -12" {...line} strokeWidth={1.3} />
        </Layer>
      </Animated.View>
      <Animated.View
        style={[full, { opacity: heartO, transformOrigin: `${207 * k}px ${66 * k}px`, transform: [{ translateY: heartY }, { translateX: heartX }, { scale: heartS }] }]}
        pointerEvents="none"
      >
        <Layer w={w} h={h}>
          <Path d="M207 70 C200 64 201 58 205 58 Q207 58 207 61 Q207 58 209 58 C213 58 214 64 207 70 Z" fill={C.red} />
        </Layer>
      </Animated.View>
      {/* klappernder Deckel */}
      <Animated.View style={[full, { transform: [{ translateY: lid }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M172 82 Q200 72 228 82 Z" {...line} fill={C.red} />
          <Path d="M184 80 Q200 75 216 80" stroke={CREAM} strokeWidth={1} fill="none" opacity={0.7} />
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
            <Ellipse cx={p.x} cy="101.5" rx="3" ry="2.4" fill={CARROT} />
            <Ellipse cx={p.x} cy="101.5" rx="3" ry="2.4" {...line} strokeWidth={1} />
            <Circle cx={p.x} cy="101.5" r="0.8" fill="#F6B57A" />
          </Layer>
        </Animated.View>
      ))}

      {/* Kopf mit Lockenmähne und silbernen Ohrringen, wiegt sich leicht */}
      <Animated.View style={[full, { transformOrigin: `${108 * k}px ${58 * k}px`, transform: [{ rotate: headRot }] }]} pointerEvents="none">
        {/* Locken am Hinterkopf schwingen gegenläufig mit */}
        <Animated.View style={[full, { transformOrigin: `${108 * k}px ${36 * k}px`, transform: [{ rotate: curlSwing }] }]}>
          <Layer w={w} h={h}>
            {Curl(95, 50, 4.4)}
            {Curl(121, 50, 4.4)}
            {Curl(94, 57, 4)}
            {Curl(122, 57, 4)}
          </Layer>
        </Animated.View>
        <Layer w={w} h={h}>
          <Path d="M94 44 Q92 26 108 24 Q124 26 122 44 Q120 54 108 54 Q96 54 94 44 Z" fill={HAIR} />
          <Ellipse cx="108" cy="44" rx="11" ry="12" fill={SKIN} />
          <Ellipse cx="108" cy="44" rx="11" ry="12" {...line} />
          {(
            [
              [96, 36, 4.6],
              [101, 31, 5],
              [108, 29, 5.2],
              [115, 31, 5],
              [120, 36, 4.6],
              [94.5, 42, 3.2],
              [121.5, 42, 3.2],
              [104, 32.5, 3.4],
              [112, 32.5, 3.4],
            ] as const
          ).map(([x, y, r]) => Curl(x, y, r))}
          {/* Nase, Mund, Wangen, Ohrringe */}
          <Path d="M108 46 q-1.2 2 0.6 2.4" {...thin} />
          <Path d="M104.5 51 Q108 54 111.5 51" stroke={C.red} strokeWidth={1.4} fill="none" strokeLinecap="round" />
          <Circle cx="101" cy="49" r="2.3" fill={C.pink} />
          <Circle cx="115" cy="49" r="2.3" fill={C.pink} />
          <Circle cx="97.5" cy="50.5" r="1.4" fill="#C9CDD3" />
          <Circle cx="97.5" cy="50.5" r="1.4" {...thin} strokeWidth={0.7} />
          <Circle cx="97.1" cy="50.1" r="0.4" fill="#FFFFFF" />
          <Circle cx="118.5" cy="50.5" r="1.4" fill="#C9CDD3" />
          <Circle cx="118.5" cy="50.5" r="1.4" {...thin} strokeWidth={0.7} />
          <Circle cx="118.1" cy="50.1" r="0.4" fill="#FFFFFF" />
        </Layer>
        {/* Augen mit Wimpern, blinzeln ab und zu */}
        <Animated.View style={[full, { transformOrigin: `${108 * k}px ${44.5 * k}px`, transform: [{ scaleY: blink }] }]}>
          <Layer w={w} h={h}>
            <Ellipse cx="103.6" cy="44.5" rx="1.4" ry="1.8" fill={C.ink} />
            <Ellipse cx="112.4" cy="44.5" rx="1.4" ry="1.8" fill={C.ink} />
            <Path d="M101.6 43 l-1.4 -1 M102.4 42.4 l-0.8 -1.4 M114.4 43 l1.4 -1 M113.6 42.4 l0.8 -1.4" {...thin} strokeWidth={0.9} />
          </Layer>
        </Animated.View>
      </Animated.View>

      {/* rechter Arm mit Messer: hackt auf und ab */}
      <Animated.View style={[full, { transformOrigin: `${120 * k}px ${68 * k}px`, transform: [{ rotate: armRot }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M120 70 Q126 78 126 86 Q127 92 129 96" {...line} strokeWidth={4.6} />
          <Path d="M120 70 Q126 78 126 86 Q127 92 129 96" stroke={SKIN} strokeWidth={2.6} fill="none" strokeLinecap="round" />
          <Path d="M117 74 Q120 68 125 72 L126 80 Q120 81 117 74 Z" {...line} fill={CREAM} />
          <Path d="M127 96 L136 96" {...line} strokeWidth={3.6} stroke={C.red} />
          <Path d="M135 93.5 L153 93.5 Q154 103 147 103 L135 103 Z" {...line} fill="#F4F4F2" strokeWidth={1.3} />
          <Path d="M139 96 L150 96" stroke="#C8C8C4" strokeWidth={0.8} />
          <Circle cx="129" cy="96" r="3.4" fill={SKIN} />
          <Circle cx="129" cy="96" r="3.4" {...line} />
        </Layer>
      </Animated.View>
    </View>
  );
}
