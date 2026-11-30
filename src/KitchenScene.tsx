import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { ND, reduceMotion } from './motion';
import { C } from './theme';

// Ladeanimation: eine Köchin im flächigen Stil (ohne Gesicht, große braune Lockenmähne, Ringelärmel) schnippelt ruhig Möhren,
// im Topf dampft es, ab und zu steigt ein Herzchen auf.
// Jede bewegte Teilfigur ist eine eigene SVG-Ebene, die als Ganzes animiert wird (läuft im Browser und auf dem iPhone).
const VB_W = 240;
const VB_H = 160;
const line = { stroke: C.ink, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const thin = { ...line, strokeWidth: 1.1 };
const CREAM = '#FFFDF5';
const HAIR = '#5E4331';
const HAIR_DARK = '#3A2A1F';
const HAIR_LIGHT = '#D8B676'; // minimale blonde Strähnchen
const SKIN = '#B98760';
const SHIRT = '#F4F1EA';
const STRIPE = '#1F1B17';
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

export function KitchenScene({ width = 300 }: { width?: number }) {
  const w = width;
  const h = (width * VB_H) / VB_W;
  const k = w / VB_W; // Pixel pro viewBox-Einheit
  const chop = useRef(new Animated.Value(0)).current;
  const steam = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const heart = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion()) return;
    const ease = Easing.inOut(Easing.sin);
    const loops = [
      // ruhiges Schneiden: etwa ein Schnitt pro Sekunde
      Animated.loop(
        Animated.sequence([
          Animated.timing(chop, { toValue: 1, duration: 520, easing: ease, useNativeDriver: ND }),
          Animated.timing(chop, { toValue: 0, duration: 480, easing: ease, useNativeDriver: ND }),
        ]),
      ),
      Animated.loop(Animated.timing(steam, { toValue: 1, duration: 3200, easing: Easing.linear, useNativeDriver: ND })),
      Animated.loop(
        Animated.sequence([
          Animated.timing(sway, { toValue: 1, duration: 2600, easing: ease, useNativeDriver: ND }),
          Animated.timing(sway, { toValue: 0, duration: 2600, easing: ease, useNativeDriver: ND }),
        ]),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.delay(1600),
          Animated.timing(heart, { toValue: 1, duration: 3600, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
          Animated.timing(heart, { toValue: 0, duration: 0, useNativeDriver: ND }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [chop, steam, sway, heart]);

  const armRot = chop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-11deg'] });
  const headRot = sway.interpolate({ inputRange: [0, 1], outputRange: ['-2.5deg', '2.5deg'] });
  const hop = (d: number) => chop.interpolate({ inputRange: [0, 0.15, 0.5, 1], outputRange: [0, -d * 0.6 * k, 0, 0] });
  const steamY = steam.interpolate({ inputRange: [0, 1], outputRange: [6 * k, -12 * k] });
  const steamO = steam.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 0.9, 0.7, 0] });
  const heartY = heart.interpolate({ inputRange: [0, 1], outputRange: [0, -34 * k] });
  const heartX = heart.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 3 * k, 0] });
  const heartO = heart.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 1, 1, 0] });
  const heartS = heart.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.5, 1, 1.05] });
  const full = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };
  const headTf = { transformOrigin: `${108 * k}px ${60 * k}px`, transform: [{ rotate: headRot }] };

  return (
    <View style={{ width: w, height: h }} accessibilityLabel="Zeichnung: Eine Köchin mit brauner Lockenmähne schnippelt Möhren, im Topf dampft es">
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

      </Layer>

      {/* Lockenmähne hinten (bewegt sich mit dem Kopf) */}
      <Animated.View style={[full, headTf]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path
            d="M95 35 Q93 23 104 20 Q110 17 116 20 Q126 23 124 35 Q129 43 126 51 Q130 59 126 67 Q123 74 116 72 Q112 75 108 71 Q104 75 100 72 Q93 74 90 67 Q86 59 90 51 Q87 43 95 35 Z"
            fill={HAIR}
          />
          <Path d="M94 34 q-3 5 0 10 q-3 5 0 10 q-3 5 0 10 M122 34 q3 5 0 10 q3 5 0 10 q3 5 0 10" stroke={HAIR_DARK} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <Path d="M95 66 q-2 4 1 8 M123 66 q2 4 -1 8 M100 70 q0 3 2 5 M117 70 q0 3 -2 5" stroke={HAIR_DARK} strokeWidth={1.1} fill="none" strokeLinecap="round" />
          <Path d="M90 50 q2 4 0 8 M126 50 q-2 4 0 8 M100 22 q4 -3 8 -2 M113 21 q5 1 7 5" stroke={HAIR_DARK} strokeWidth={1} fill="none" strokeLinecap="round" />
          {/* feine blonde Strähnchen */}
          <Path d="M91.5 46 q-2 5 0 10 q-2 5 0.5 9 M124.5 44 q2 5 0 10 q2 5 -0.5 9 M104 21.5 q3 -1.5 6 -1" stroke={HAIR_LIGHT} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        </Layer>
      </Animated.View>

      {/* Körper: weißes Shirt, Kette mit Schmetterling, linker Arm mit Ringelärmel */}
      <Layer w={w} h={h}>
        <Path d="M104 58 L112 58 L112 66 L104 66 Z" fill={SKIN} />
        <Path d="M90 76 Q90 66 100 64 L116 64 Q126 66 126 76 L127 112 L89 112 Z" fill={SHIRT} />
        <Path d="M101 64 Q108 69 115 64" stroke="#E2DDD2" strokeWidth={1.2} fill="none" />
        <Path d="M103 64.5 Q108 68 113 64.5" stroke={STRIPE} strokeWidth={0.9} fill="none" />
        <Path d="M108 74 l-2.4 -1.6 q-1.2 1.4 0.4 3 z M108 74 l2.4 -1.6 q1.2 1.4 -0.4 3 z" fill="#D9823B" />
        <Path d="M108 72.6 L108 75.6" stroke={STRIPE} strokeWidth={0.6} />
        <Path d="M98 96 Q108 99 118 96" stroke="#E2DDD2" strokeWidth={1} fill="none" />
        {/* linker Arm: Oberarm weiß, Unterarm mit Ringeln, Hand */}
        <Path d="M93 70 Q86 78 85 88" stroke={SHIRT} strokeWidth={7} fill="none" strokeLinecap="round" />
        <Path d="M85 88 Q83 93 80 96" stroke={SHIRT} strokeWidth={6.4} fill="none" strokeLinecap="round" />
        <Path d="M85.6 85 Q83.6 92 80.4 95.6" stroke={STRIPE} strokeWidth={6.4} strokeDasharray="1.6 1.6" fill="none" />
      </Layer>

      {/* Vordergrund: Brett, Möhre, Schüssel */}
      <Layer w={w} h={h}>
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
        {/* linke Hand hält die Möhre */}
        <Ellipse cx="78" cy="98" rx="3.2" ry="2.8" fill={SKIN} />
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
      {/* Deckel */}
      <Animated.View style={full} pointerEvents="none">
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


      {/* Kopf ohne Gesicht, mit Lockenmähne vorn und silbernen Ohrringen */}
      <Animated.View style={[full, headTf]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Ellipse cx="108" cy="45" rx="10" ry="12.5" fill={SKIN} />
          <Path d="M101 55 Q108 60 115 55" stroke="#A3754F" strokeWidth={1} fill="none" opacity={0.6} />
          <Circle cx="98.6" cy="51" r="1.4" fill="#C9CDD3" />
          <Circle cx="98.2" cy="50.6" r="0.45" fill="#FFFFFF" />
          <Circle cx="117.4" cy="51" r="1.4" fill="#C9CDD3" />
          <Circle cx="117" cy="50.6" r="0.45" fill="#FFFFFF" />
          {/* Locken vorn: fallen seitlich über Stirn und Wangen */}
          <Path d="M96 46 Q92 34 100 27 Q108 21 118 26 Q124 30 123 38 Q118 31 110 31 Q104 32 101 37 Q98 41 99 48 Q97 50 96 46 Z" fill={HAIR} />
          <Path d="M100 29 q4 -3 9 -2 M103 33 q5 -4 12 -1 M118 29 q3 3 3 7 M97 36 q-1 5 1 9" stroke={HAIR_DARK} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <Path d="M98 47 Q95 54 97 60 Q94 56 94 50 Z M119 46 Q122 53 120 60 Q123 55 123 49 Z" fill={HAIR} />
          <Path d="M112 31 Q120 31 121 40 Q122 46 118 50 Q119 42 115 37 Q113 34 109 33 Z" fill={HAIR} />
          <Path d="M114 33 q5 3 5 10 M111 32 q-6 0 -9 5" stroke={HAIR_DARK} strokeWidth={1} fill="none" strokeLinecap="round" />
          <Path d="M101 27 q5 -3 11 -1 M97 38 q-1 4 0.5 8 M120.5 36 q1 4 -0.5 8" stroke={HAIR_LIGHT} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        </Layer>
      </Animated.View>

      {/* rechter Arm mit Messer: schneidet ruhig */}
      <Animated.View style={[full, { transformOrigin: `${120 * k}px ${68 * k}px`, transform: [{ rotate: armRot }] }]} pointerEvents="none">
        <Layer w={w} h={h}>
          <Path d="M122 70 Q127 78 126.5 86" stroke={SHIRT} strokeWidth={7} fill="none" strokeLinecap="round" />
          <Path d="M126.5 86 Q127 91 128.6 94.6" stroke={SHIRT} strokeWidth={6.4} fill="none" strokeLinecap="round" />
          <Path d="M126.4 85 Q127.2 91 128.8 95" stroke={STRIPE} strokeWidth={6.4} strokeDasharray="1.6 1.6" fill="none" />
          <Path d="M127 96 L136 96" {...line} strokeWidth={3.6} stroke={C.red} />
          <Path d="M135 93.5 L153 93.5 Q154 103 147 103 L135 103 Z" {...line} fill="#F4F4F2" strokeWidth={1.3} />
          <Path d="M139 96 L150 96" stroke="#C8C8C4" strokeWidth={0.8} />
          <Ellipse cx="129" cy="96.5" rx="3.2" ry="2.8" fill={SKIN} />
        </Layer>
      </Animated.View>
    </View>
  );
}
