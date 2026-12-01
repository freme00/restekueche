import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { ND, reduceMotion } from './motion';
import { C } from './theme';

// Ladeanimation: eine Köchin im flächigen Stil (ohne Gesicht, dunkelbrauner Haarknoten, weiße Bluse, olivgrüner Pullunder) schnippelt ruhig Möhren
// in einer gemütlichen Küche (Salbeigrün, Holz, Fotowand, Pendelleuchte),
// im Topf dampft es, ab und zu steigt ein Herzchen auf.
// Jede bewegte Teilfigur ist eine eigene SVG-Ebene, die als Ganzes animiert wird (läuft im Browser und auf dem iPhone).
const VB_W = 240;
const VB_H = 160;
const line = { stroke: C.ink, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const thin = { ...line, strokeWidth: 1.1 };
const CREAM = '#FFFDF5';
const HAIR = '#4A3226';
const HAIR_DARK = '#241811';
const HAIR_LIGHT = '#9C7350'; // ganz feine hellere Strähnchen
const SKIN = '#D3A07C';
const SKIN_SHADE = '#B9845F';
const SHIRT = '#FAF7F0';
const VEST = '#3E4230'; // dunkles Olivgrün, Strick
const VEST_RIB = '#555A42';
const GOLD = '#C9A24A';
const SILVER = '#C9CDD3';
const SAGE = '#B5C1A2';
const SAGE_DARK = '#8E9C7C';
const BRASS = '#D4AE5A';
const WOOD = '#D9B07A';
const WOOD_DARK = '#9C7148';
const TERRA = '#D27A5A';
const CARROT = '#E8893A';
const GREEN = '#7FA05A';
const TILE = '#E8DDC2';

// Möhre wird wirklich geschnitten: sie wird Stück für Stück unter das Messer geschoben,
// bei jedem Schnitt fällt eine Scheibe ab und wandert auf ein Häufchen, die Möhre wird kürzer.
const CUT_X = 137; // Schnittlinie unter der Messerklinge
const SLICE = 2.5; // Dicke einer Scheibe
const MAX_CUTS = 3; // danach kommt eine neue Möhre
const CARROT_TOP = 115; // Ansatz des Grüns (in Möhren-Koordinaten): Möhre etwa so lang wie Hand plus halber Unterarm
const CARROT_Y = 100;
const carrotR = (u: number) => 2.5 - ((u - CARROT_TOP) / (CUT_X - CARROT_TOP)) * 0.8; // wird zur Spitze hin dünner
// Stellen rund um den Kopf, an denen das Herzchen auf der Startseite erscheint
const HEART_SPOTS = [
  [82, 51],
  [134, 50],
  [85, 58],
  [131, 57],
  [80, 54],
  [136, 53],
];
// Gedankenwolke ums Herzchen: Bögen (dx, dy, r) um die Mitte, dazu zwei Pünktchen Richtung Kopf
const CLOUD = [[0, 0, 4.6], [-5, 0.3, 3.4], [5, 0.3, 3.4], [-2.4, -3, 3.6], [2.6, -3, 3.6], [-2.2, 3, 3.3], [2.4, 3, 3.3]];
function ThoughtCloud({ x, y }: { x: number; y: number }) {
  const dx = 108 - x, dy = 50 - y, l = Math.hypot(dx, dy) || 1;
  const dots = [[9.6, 1.5], [13.4, 0.95]].map(([d, r]) => [x + (dx / l) * d, y + (dy / l) * d, r]);
  const all = [...CLOUD.map(([a, b, r]) => [x + a, y + b, r]), ...dots];
  return (
    <>
      {all.map(([cx, cy, r], i) => <Circle key={'s' + i} cx={cx + 0.9} cy={cy + 0.9} r={r + 0.35} fill={C.pink} />)}
      {all.map(([cx, cy, r], i) => <Circle key={'o' + i} cx={cx} cy={cy} r={r + 0.35} fill={C.ink} />)}
      {all.map(([cx, cy, r], i) => <Circle key={'f' + i} cx={cx} cy={cy} r={r} fill={C.paper} />)}
      <Path d={`M${x} ${y + 2.6} c-3.5 -2.7 -3 -5.4 -1.2 -5.4 q1.2 0 1.2 1.35 q0 -1.35 1.2 -1.35 c1.8 0 2.3 2.7 -1.2 5.4 z`} fill={C.red} />
    </>
  );
}
const PILE = [
  { x: 158, y: 102 },
  { x: 164.5, y: 102 },
  { x: 171, y: 102 },
  { x: 161.2, y: 98.2 },
  { x: 167.8, y: 98.2 },
];
function carrotPath(end: number) {
  const a = carrotR(CARROT_TOP);
  const b = carrotR(end);
  const m = (CARROT_TOP + end) / 2;
  return `M${CARROT_TOP} ${CARROT_Y} Q${CARROT_TOP} ${CARROT_Y - a} ${CARROT_TOP + 5} ${CARROT_Y - a} Q${m} ${CARROT_Y - (a + b) / 2 - 0.3} ${end} ${CARROT_Y - b} L${end} ${CARROT_Y + b} Q${m} ${CARROT_Y + (a + b) / 2 + 0.3} ${CARROT_TOP + 5} ${CARROT_Y + a} Q${CARROT_TOP} ${CARROT_Y + a} ${CARROT_TOP} ${CARROT_Y} Z`;
}

function Layer({ w, h, vb, children }: { w: number; h: number; vb: string; children: ReactNode }) {
  return (
    <Svg width={w} height={h} viewBox={vb} style={StyleSheet.absoluteFill} pointerEvents="none">
      {children}
    </Svg>
  );
}

export function KitchenScene({ width = 300, mini = false, talking = false }: { width?: number; mini?: boolean; talking?: boolean }) {
  // mini: nur die Köchin am Brett, ohne Küche drumherum (dezent für die Startseite)
  const [ox, oy, vw, vh] = mini ? [14, 12, 164, 104] : [0, 0, VB_W, VB_H];
  const vb = `${ox} ${oy} ${vw} ${vh}`;
  const w = width;
  const h = (width * vh) / vw;
  const k = w / vw; // Pixel pro viewBox-Einheit
  const px = (x: number, y: number) => `${(x - ox) * k}px ${(y - oy) * k}px`;
  const chop = useRef(new Animated.Value(0)).current;
  const steam = useRef(new Animated.Value(0)).current;
  const sway = useRef(new Animated.Value(0)).current;
  const heart = useRef(new Animated.Value(0)).current;
  const page = useRef(new Animated.Value(0)).current; // Seite umblättern (nur Startseite)
  const sip = useRef(new Animated.Value(0)).current; // Schluck aus der Tasse: 0 Tasse steht, 1 an den Lippen
  // Herz erscheint jedes Mal an einer anderen Stelle rund um den Kopf
  const [heartAt, setHeartAt] = useState(0);
  useEffect(() => {
    if (!mini) return;
    const id = heart.addListener(({ value }) => {
      if (value === 0) setHeartAt((i) => (i + 1 + Math.floor(Math.random() * (HEART_SPOTS.length - 1))) % HEART_SPOTS.length);
    });
    return () => heart.removeListener(id);
  }, [heart, mini]);
  const look = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(look, { toValue: talking ? 1 : 0, duration: talking ? 380 : 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }).start();
  }, [talking, look]);
  const [cuts, setCuts] = useState(reduceMotion() ? 2 : 0);
  const shift = useRef(new Animated.Value(reduceMotion() ? 2 * SLICE : 0)).current; // wie weit die Möhre vorgeschoben ist
  const fly = useRef(new Animated.Value(1)).current; // frisch abgeschnittene Scheibe wandert aufs Häufchen
  const fresh = useRef(new Animated.Value(1)).current; // neue Möhre blendet ein

  // Schneiden: Messer hoch, Möhre ein Stück vorschieben, Messer runter, Scheibe ab
  useEffect(() => {
    if (reduceMotion() || mini) return;
    const ease = Easing.inOut(Easing.sin);
    let alive = true;
    let n = 0;
    const cycle = () => {
      if (!alive) return;
      if (n >= MAX_CUTS) {
        Animated.timing(fresh, { toValue: 0, duration: 380, delay: 300, useNativeDriver: ND }).start(({ finished }) => {
          if (!finished || !alive) return;
          n = 0;
          shift.setValue(0);
          setCuts(0);
          Animated.timing(fresh, { toValue: 1, duration: 380, delay: 120, useNativeDriver: ND }).start(({ finished: f }) => f && cycle());
        });
        return;
      }
      Animated.parallel([
        Animated.timing(chop, { toValue: 1, duration: 520, easing: ease, useNativeDriver: ND }),
        Animated.timing(shift, { toValue: (n + 1) * SLICE, duration: 420, delay: 60, easing: ease, useNativeDriver: ND }),
      ]).start(({ finished }) => {
        if (!finished || !alive) return;
        Animated.timing(chop, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: ND }).start(({ finished: f }) => {
          if (!f || !alive) return;
          n += 1;
          setCuts(n);
          cycle();
        });
      });
    };
    cycle();
    return () => {
      alive = false;
      chop.stopAnimation();
      shift.stopAnimation();
      fresh.stopAnimation();
    };
  }, [chop, shift, fresh, mini]);

  // neue Scheibe startet unter dem Messer (vor dem Zeichnen, damit nichts springt)
  useLayoutEffect(() => {
    if (cuts === 0 || reduceMotion()) return;
    fly.setValue(0);
    Animated.timing(fly, { toValue: 1, duration: 460, easing: Easing.out(Easing.quad), useNativeDriver: ND }).start();
  }, [cuts, fly]);

  useEffect(() => {
    if (reduceMotion()) return;
    const ease = Easing.inOut(Easing.sin);
    const loops = mini ? [
      Animated.loop(
        Animated.sequence([
          Animated.timing(sway, { toValue: 1, duration: 2600, easing: ease, useNativeDriver: ND }),
          Animated.timing(sway, { toValue: 0, duration: 2600, easing: ease, useNativeDriver: ND }),
        ]),
      ),
    ] : [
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
    // Startseite: sie blättert im Kochbuch, findet etwas Schönes (Herz in der Gedankenwolke)
    // und trinkt ab und zu in Ruhe einen Schluck Tee, in unregelmäßigen Abständen
    let alive = true;
    let current: Animated.CompositeAnimation | null = null;
    let sinceSip = 0;
    const cycle = () => {
      if (!alive || !mini) return;
      const steps: Animated.CompositeAnimation[] = [
        Animated.delay(1800),
        Animated.timing(page, { toValue: 1, duration: 760, easing: ease, useNativeDriver: ND }),
        Animated.timing(page, { toValue: 0, duration: 0, useNativeDriver: ND }),
        Animated.delay(300),
        Animated.timing(heart, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
        Animated.timing(heart, { toValue: 2, duration: 2200, easing: Easing.out(Easing.sin), useNativeDriver: ND }),
        Animated.timing(heart, { toValue: 0, duration: 0, useNativeDriver: ND }),
      ];
      sinceSip += 1;
      if (sinceSip >= 2 && Math.random() < 0.55 + sinceSip * 0.1) {
        sinceSip = 0;
        steps.push(
          Animated.delay(500 + Math.random() * 900),
          Animated.timing(sip, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }),
          Animated.delay(900 + Math.random() * 500),
          Animated.timing(sip, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.cubic), useNativeDriver: ND }),
          Animated.delay(400),
        );
      }
      current = Animated.sequence(steps);
      current.start(({ finished }) => finished && cycle());
    };
    cycle();
    return () => {
      alive = false;
      current?.stop();
      loops.forEach((l) => l.stop());
    };
  }, [chop, steam, sway, heart, page, sip, mini]);

  const armRot = chop.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-11deg'] });
  const lampRot = sway.interpolate({ inputRange: [0, 1], outputRange: ['-1.6deg', '1.6deg'] });
  // look: 0 = liest im Buch, 1 = schaut hoch (weich überblendet)
  const headDeg = Animated.add(
    Animated.multiply(sway.interpolate({ inputRange: [0, 1], outputRange: mini ? [4, 8] : [-2.5, 2.5] }), look.interpolate({ inputRange: [0, 1], outputRange: [1, 0] })),
    Animated.add(look.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }), sip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -2, -6] })),
  );
  const headRot = headDeg.interpolate({ inputRange: [-10, 10], outputRange: ['-10deg', '10deg'] });
  const shiftX = Animated.multiply(shift, k);
  const carrotEnd = CUT_X - cuts * SLICE; // Schnittfläche in Möhren-Koordinaten
  const steamY = steam.interpolate({ inputRange: [0, 1], outputRange: [6 * k, -12 * k] });
  const steamO = steam.interpolate({ inputRange: [0, 0.25, 0.7, 1], outputRange: [0, 0.9, 0.7, 0] });
  const heartY = heart.interpolate({ inputRange: [0, 1], outputRange: [0, -22 * k] });
  const heartX = heart.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 3 * k, 0] });
  const heartO = heart.interpolate({ inputRange: [0, 0.2, 0.7, 1], outputRange: [0, 1, 1, 0] });
  const heartS = heart.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.5, 1, 1.05] });
  const full = { position: 'absolute' as const, left: 0, top: 0, width: w, height: h };
  // talking: sie schaut vom Kochbuch hoch (Startseite, nach Antippen)
  const headTf = { transformOrigin: px(108, 60), transform: [{ translateY: Animated.add(look.interpolate({ inputRange: [0, 1], outputRange: [0, -0.8 * k] }), sip.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.6 * k, 3 * k] })) }, { rotate: headRot }, { scale: 0.93 }] };

  return (
    <View style={{ width: w, height: h }} accessibilityLabel={mini ? 'Zeichnung: Eine Köchin mit dunklem Haarknoten trinkt Tee und blättert im Kochbuch' : 'Zeichnung: Eine Köchin mit dunklem Haarknoten, weißer Bluse und grünem Pullunder schnippelt Möhren, im Bräter dampft es'}>
      {!mini && (
        <>
      {/* ---------- Hintergrund ---------- */}
      <Layer w={w} h={h} vb={vb}>
        {/* Wandfarbe hinter der Arbeitsplatte, Metro-Fliesen im Versatz */}
        <Rect x="8" y="56" width="224" height="56" fill="#F3E6D8" />
        {[56, 64, 72, 80, 88, 96, 104].map((y) => (
          <Path key={'r' + y} d={`M8 ${y} L232 ${y}`} stroke={TILE} strokeWidth={0.9} />
        ))}
        {[56, 64, 72, 80, 88, 96, 104].flatMap((y, row) =>
          Array.from({ length: 14 }, (_, i) => 8 + i * 16 + (row % 2 ? 8 : 0))
            .filter((x) => x < 232)
            .map((x) => <Path key={`j${y}-${x}`} d={`M${x} ${y} L${x} ${y + 8}`} stroke={TILE} strokeWidth={0.9} />),
        )}

        {/* Fotowand mit kleinen Polaroids */}
        {[0, 1, 2].flatMap((row) =>
          [0, 1, 2, 3].map((col) => {
            const x = 12 + col * 13 + (row % 2) * 2;
            const y = 3 + row * 12.5;
            return (
              <Path key={`p${row}${col}`} d={`M${x} ${y} h10 v11.5 h-10 Z`} fill={CREAM} stroke="#D9CDB4" strokeWidth={0.6} />
            );
          }),
        )}
        {[0, 1, 2].flatMap((row) =>
          [0, 1, 2, 3].map((col) => {
            const x = 12 + col * 13 + (row % 2) * 2;
            const y = 3 + row * 12.5;
            const tones = ['#E8B4A8', '#B7C4A4', '#A9C1CF', '#E6CF9A', '#D7A2A6', '#9FB3A0'];
            return <Rect key={`q${row}${col}`} x={x + 1.2} y={y + 1.2} width={7.6} height={7.4} fill={tones[(row * 4 + col) % tones.length]} />;
          }),
        )}

        {/* Holzbord mit Pasta-Glas, Gläschen und Hängepflanze */}
        <Path d="M10 52 L66 52" stroke={WOOD_DARK} strokeWidth={2.4} strokeLinecap="round" />
        <Path d="M16 52 L16 43 Q16 41 18 41 L26 41 Q28 41 28 43 L28 52 Z" fill="#F7F3EA" />
        <Path d="M16 52 L16 43 Q16 41 18 41 L26 41 Q28 41 28 43 L28 52" {...thin} />
        <Path d="M18.5 51 L18.5 43 M20.5 51 L20.5 42.5 M22.5 51 L22.5 43 M24.5 51 L24.5 42.5 M26 51 L26 43.5" stroke="#E2B65C" strokeWidth={0.9} />
        <Rect x="15" y="38.5" width="14" height="3" rx="1" fill={WOOD} />
        <Path d="M33 52 L33 44 Q33 42 35 42 L41 42 Q43 42 43 44 L43 52 Z" {...thin} fill={C.pink} />
        <Path d="M50 52 L49 45 L59 45 L58 52 Z" fill={TERRA} />
        <Path d="M54 45 Q50 40 47 42 M54 45 Q55 38 60 38 M54 45 Q58 42 61 44" stroke={GREEN} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <Path d="M51 52 Q49 60 52 68 Q53 72 51 76 M56 52 Q58 58 56 64" stroke={GREEN} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        {[
          [49.6, 58],
          [52.4, 65],
          [51, 73],
          [57.4, 58],
          [56, 63.5],
        ].map(([x, y], i) => (
          <Ellipse key={'l' + i} cx={x} cy={y} rx={1.9} ry={1.2} fill={GREEN} />
        ))}

        {/* Bogenfenster mit Kräutern */}
        <Path d="M136 46 L136 22 Q136 8 152 8 Q168 8 168 22 L168 46 Z" fill="#E7EFEA" />
        <Path d="M136 46 L136 22 Q136 8 152 8 Q168 8 168 22 L168 46 Z M152 8 L152 46 M136 27 L168 27" {...line} />
        <Path d="M140 22 Q143 15 148 13" stroke="#FFFFFF" strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <Path d="M132 46 L172 46" stroke={WOOD_DARK} strokeWidth={2.4} strokeLinecap="round" />
        <Path d="M141 46 L140.5 40 L147.5 40 L147 46 Z" fill={TERRA} />
        <Path d="M144 40 Q142 34 139 33 M144 40 Q145 33 149 32 M144 40 L144 34" stroke={GREEN} strokeWidth={1.3} fill="none" strokeLinecap="round" />
        <Path d="M157 46 L156.5 41 L163.5 41 L163 46 Z" fill={C.pink} />
        <Circle cx="158" cy="38" r="2" fill={GREEN} />
        <Circle cx="161.5" cy="37" r="2.3" fill={GREEN} />
        <Circle cx="160" cy="34.4" r="1.8" fill={GREEN} />

        {/* Dunstabzug in Salbeigrün */}
        <Rect x="194" y="0" width="14" height="24" fill={SAGE_DARK} />
        <Path d="M190 24 L212 24 L224 40 L178 40 Z" fill={SAGE} />
        <Path d="M178 40 L224 40" stroke={SAGE_DARK} strokeWidth={2} />
        <Rect x="180" y="40" width="42" height="1.4" fill={BRASS} />

        {/* Herd mit rotem Bräter */}
        <Rect x="172" y="108" width="56" height="3" fill={C.ink} />
        <Ellipse cx="200" cy="107.5" rx="27" ry="2.2" fill="#00000022" />
        <Path d="M178 84 L179 102 Q180 108 187 108 L213 108 Q220 108 221 102 L222 84 Z" fill={C.red} />
        <Path d="M178 84 L222 84" stroke="#B8382C" strokeWidth={1.4} />
        <Path d="M184 92 Q186 102 194 103" stroke="#FFFFFF" strokeWidth={1.2} opacity={0.35} fill="none" strokeLinecap="round" />
        <Path d="M178 88 Q171 87 172 92 Q173 95 178 94 M222 88 Q229 87 228 92 Q227 95 222 94" stroke={C.red} strokeWidth={2.4} fill="none" strokeLinecap="round" />

        {/* Arbeitsplatte aus Holz, Fronten in Salbeigrün mit Messingknöpfen */}
        <Rect x="8" y="113" width="224" height="40" fill={SAGE} />
        <Rect x="5" y="110" width="230" height="4" rx="1" fill={WOOD} />
        <Path d="M5 114 L235 114" stroke={WOOD_DARK} strokeWidth={0.8} />
        <Path d="M64 116 L64 152 M120 116 L120 152 M176 116 L176 152" stroke={SAGE_DARK} strokeWidth={1} />
        {[12, 66, 122, 178].map((x) => (
          <Rect key={'f' + x} x={x} y={117} width={50} height={33} rx={1.5} fill="none" stroke={SAGE_DARK} strokeWidth={0.7} />
        ))}
        {[56, 72, 168, 184].map((x) => (
          <Rect key={'k' + x} x={x - 1} y={120} width={2} height={9} rx={1} fill={BRASS} />
        ))}
        <Path d="M8 153 L232 153" stroke={SAGE_DARK} strokeWidth={1.4} />
      </Layer>

      {/* Pendelleuchte, schwingt ganz leicht */}
      <Animated.View style={[full, { transformOrigin: px(76, 0), transform: [{ rotate: lampRot }] }]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          <Ellipse cx="76" cy="34" rx="16" ry="10" fill="#FFE7A8" opacity={0.28} />
          <Path d="M76 0 L76 15" stroke={C.ink} strokeWidth={0.8} />
          <Path d="M67 26 Q67 15 76 15 Q85 15 85 26 Z" fill={BRASS} />
          <Path d="M67 26 L85 26" stroke="#A9812F" strokeWidth={1} />
          <Ellipse cx="76" cy="26.6" rx="3" ry="1.6" fill="#FFF2C4" />
        </Layer>
      </Animated.View>

            </>
      )}
      {/* Haarknoten hinten (bewegt sich mit dem Kopf) */}
      <Animated.View style={[full, headTf]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          {/* weicher, voller Dutt auf dem Oberkopf */}
          <Path d="M100.8 31 Q99.6 25.6 103 22.2 Q106.4 19.2 110.8 20 Q115.8 21.2 116.2 26 Q116.4 29.6 114.6 31 Z" fill={HAIR} />
          <Path d="M103.4 25.6 Q106.4 21.6 111.8 22.4 Q114.6 23.2 115.2 25.6 Q112.6 24 108.8 24.2 Q105.6 24.6 103.4 25.6 Z" fill={HAIR_DARK} opacity={0.5} />
          <Path d="M104.2 23 Q107 20.6 110.4 20.8 Q107.4 21.6 105.2 23.6 Z" fill={HAIR_LIGHT} opacity={0.55} />
          {/* eine lose Schlaufe */}
          <Path d="M111.4 20.2 Q114.8 17.6 117.4 19 Q114.8 19 112.6 21.2 Z" fill={HAIR} />
        </Layer>
      </Animated.View>

      {/* Körper: weiße Bluse mit Kragen, dunkelgrüner Strickpullunder, feine Goldkette */}
      <Layer w={w} h={h} vb={vb}>
        {/* schmale Figur: Schultern fallen weich ab, Taille leicht eingezogen */}
        <Path d="M103 64.4 L113 64.4 L119.4 67.4 Q122.8 68.8 122.8 72.4 L121.2 80 L120.2 96 Q119.6 104 120.6 112 L95.4 112 Q96.4 104 95.8 96 L94.8 80 L93.2 72.4 Q93.2 68.8 96.6 67.4 Z" fill={SHIRT} />
        {/* Hals: oben schmal, läuft weich in die Schultern aus; offener Kragen zeigt etwas Dekolleté */}
        <Path d="M104.6 52 L111.4 52 L111.4 59.6 Q111.6 62.8 114 64.5 L111.2 65.2 L108 72.4 L104.8 65.2 L102 64.5 Q104.4 62.8 104.6 59.6 Z" fill={SKIN} />
        <Path d="M104.6 56.4 Q108 60.6 111.4 56.4 L111.4 54 L104.6 54 Z" fill={SKIN_SHADE} opacity={0.32} />
        {/* Pullunder: Träger über der Schulter, Armausschnitt, liegt an den Seiten an */}
        <Path d="M97.8 66.9 L103.4 64.6 L108 82 L112.6 64.6 L118.2 66.9 Q116.2 72.4 118 77.4 Q119.6 79.4 121.2 80.4 L120.2 96 Q119.6 104 120.6 112 L95.4 112 Q96.4 104 95.8 96 L94.8 80.4 Q96.4 79.4 98 77.4 Q99.8 72.4 97.8 66.9 Z" fill={VEST} />
        <Path d="M103.4 64.6 L108 82 L112.6 64.6" stroke={VEST_RIB} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
        <Path d="M96.2 106 L119.8 106" stroke={VEST_RIB} strokeWidth={1.8} />
        {[100.6, 103.4, 112.6, 115.4].map((x) => (
          <Path key={'v' + x} d={`M${x} 88 L${x} 104`} stroke={VEST_RIB} strokeWidth={0.5} opacity={0.6} />
        ))}
        <Path d="M108 73.4 L108 82" stroke="#E2DDD2" strokeWidth={0.5} />
        {/* Blusenkragen */}
        <Path d="M103 62.8 L100.6 68.4 L106.9 70.6 L104.9 64.4 Z" fill={SHIRT} stroke="#D8D2C4" strokeWidth={0.5} strokeLinejoin="round" />
        <Path d="M113 62.8 L115.4 68.4 L109.1 70.6 L111.1 64.4 Z" fill={SHIRT} stroke="#D8D2C4" strokeWidth={0.5} strokeLinejoin="round" />
        {/* zarte Goldkette */}
        <Path d="M105.2 63.6 Q108 72.6 110.8 63.6" stroke={GOLD} strokeWidth={0.45} fill="none" />
        <Circle cx="108" cy="68.3" r="0.7" fill={GOLD} />
        {/* linker Arm: weißer Blusenärmel mit Manschette, Silberarmband */}
        {!mini && (
          <>
<Arm shoulder={SHOULDER_L} elbow={[97.4, 88]} wrist={[111.6, 96]} />
          </>
        )}
      </Layer>

      {/* Vordergrund: Brett, Möhre, Schüssel */}
      <Layer w={w} h={h} vb={vb}>
        {mini && <Path d="M16 112.6 L176 112.6" stroke={C.line} strokeWidth={0.8} />}
        {/* Schüssel mit Tomaten links */}
        <Ellipse cx="36" cy="112" rx="18" ry="2" fill={C.pink} />
        <Circle cx="30" cy="98" r="5.5" fill={C.red} />
        <Circle cx="30" cy="98" r="5.5" {...line} />
        <Circle cx="40" cy="97" r="5" fill={C.red} />
        <Circle cx="40" cy="97" r="5" {...line} />
        <Path d="M30 93 l-2 -2 M30 93 l2 -2 M40 92 l2 -2" stroke={GREEN} strokeWidth={1.3} strokeLinecap="round" />
        <Path d="M20 100 Q22 112 35 112 Q48 112 50 100 Z" {...line} fill={CREAM} />
        <Path d="M24 104 L46 104" stroke={SAGE_DARK} strokeWidth={1.2} />
        {/* Basilikum im Topf */}
        <Path d="M53 112 L52 103 L64 103 L63 112 Z" fill={TERRA} />
        <Path d="M51.5 103 L64.5 103" stroke="#B4563A" strokeWidth={1.4} />
        <Ellipse cx="55" cy="99" rx="3" ry="2" fill={GREEN} />
        <Ellipse cx="61" cy="98.6" rx="3" ry="2" fill={GREEN} />
        <Ellipse cx="58" cy="96" rx="2.6" ry="2.2" fill="#8DB06A" />
        <Path d="M58 103 L58 97" stroke="#5E7F44" strokeWidth={0.8} />
        {/* Brett mit Möhre */}
        <Ellipse cx="119" cy="111" rx="54" ry="3" fill={C.pink} />
        <Path d="M66 104 L172 104 Q174 104 174 106 L174 108 Q174 110 172 110 L66 110 Q64 110 64 108 L64 106 Q64 104 66 104 Z" {...line} fill="#E9C99A" />
        <Path d="M70 107 L90 107 M100 107 L130 107" stroke="#C9A06A" strokeWidth={0.8} />
      </Layer>

      {mini && (
        <Layer w={w} h={h} vb={vb}>
          {/* Lesepause: Teetasse mit Herzchen und Teebeutel, daneben das aufgeschlagene Kochbuch */}
          {/* Abdruck der Tasse auf dem Brett (bleibt, wenn sie trinkt) */}
          <Path d="M88.6 103.2 L97.4 103.2" stroke={C.ink} strokeWidth={0.8} opacity={0.4} />
          <Book />
        </Layer>
      )}
      {!mini && (
      <>
      {/* die Möhre: wird Scheibe für Scheibe unter das Messer geschoben und dabei kürzer */}
      <Animated.View style={[full, { opacity: fresh, transform: [{ translateX: shiftX }] }]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          <Path d={carrotPath(carrotEnd)} {...line} fill={CARROT} />
          <Path d={`M${CARROT_TOP} ${CARROT_Y} L${CARROT_TOP - 5} ${CARROT_Y - 4} M${CARROT_TOP} ${CARROT_Y} L${CARROT_TOP - 6} ${CARROT_Y + 1} M${CARROT_TOP} ${CARROT_Y} L${CARROT_TOP - 5} ${CARROT_Y - 1.5}`} stroke={GREEN} strokeWidth={2} strokeLinecap="round" />
          {[121, 128].filter((u) => u < carrotEnd - 3).map((u) => (
            <Path key={u} d={`M${u} ${CARROT_Y - carrotR(u) + 1.2} l1.6 0.4`} stroke="#C96A24" strokeWidth={0.9} strokeLinecap="round" />
          ))}
          <Ellipse cx={carrotEnd} cy={CARROT_Y} rx={0.9} ry={carrotR(carrotEnd) - 0.6} fill="#F6B57A" />
        </Layer>
      </Animated.View>
      </>
      )}
      {/* linke Hand hält die Möhre */}
      {!mini && (
        <Layer w={w} h={h} vb={vb}>
          {/* Hand liegt locker gewölbt auf der Möhre */}
          <Hand x={111.6} y={96} angle={18} />
        </Layer>
      )}


      {!mini && (
        <>
      {/* Dampf und Herzchen aus dem Topf */}
      <Animated.View style={[full, { opacity: steamO, transform: [{ translateY: steamY }] }]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          <Path d="M190 74 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" stroke={C.red} strokeWidth={1.8} strokeLinecap="round" fill="none" />
          <Path d="M202 72 c-4 -4 4 -8 0 -12 c-3 -3 2 -6 1 -8" {...line} strokeWidth={1.3} />
          <Path d="M214 74 c-4 -4 4 -8 0 -12" {...line} strokeWidth={1.3} />
        </Layer>
      </Animated.View>
      <Animated.View
        style={[full, { opacity: heartO, transformOrigin: px(207, 66), transform: [{ translateY: heartY }, { translateX: heartX }, { scale: heartS }] }]}
        pointerEvents="none"
      >
        <Layer w={w} h={h} vb={vb}>
          <Path d="M207 70 C200 64 201 58 205 58 Q207 58 207 61 Q207 58 209 58 C213 58 214 64 207 70 Z" fill={C.red} />
        </Layer>
      </Animated.View>
      {/* Deckel */}
      <Animated.View style={full} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          <Path d="M175 84 Q200 72 225 84 Z" fill="#C93F30" />
          <Path d="M184 80 Q200 75 216 80" stroke="#FFFFFF" strokeWidth={0.9} fill="none" opacity={0.35} />
          <Circle cx="200" cy="75" r="2.6" fill={BRASS} />
        </Layer>
      </Animated.View>

            </>
      )}
      {/* abgeschnittene Scheiben auf dem Häufchen; die neueste rutscht gerade unter dem Messer hervor */}
      {!mini && <Animated.View style={[full, { opacity: fresh }]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          {PILE.slice(0, Math.max(0, cuts - 1)).map((p, i) => (
            <Slice key={i} x={p.x} y={p.y} r={carrotR(CUT_X - i * SLICE)} />
          ))}
        </Layer>
      </Animated.View>}
      {cuts > 0 && !mini && (
        <Animated.View
          key={'s' + cuts}
          style={[
            full,
            {
              opacity: fresh,
              transform: [
                { translateX: fly.interpolate({ inputRange: [0, 1], outputRange: [(CUT_X + 3 - PILE[cuts - 1].x) * k, 0] }) },
                { translateY: fly.interpolate({ inputRange: [0, 0.45, 1], outputRange: [(CARROT_Y - PILE[cuts - 1].y) * k, -5 * k, 0] }) },
              ],
            },
          ]}
          pointerEvents="none"
        >
          <Layer w={w} h={h} vb={vb}>
            <Slice x={PILE[cuts - 1].x} y={PILE[cuts - 1].y} r={carrotR(CUT_X - (cuts - 1) * SLICE)} />
          </Layer>
        </Animated.View>
      )}

      {/* Kopf ohne Gesicht: Haare locker nach hinten zum Knoten, lose Strähnen vorn, kleine Silberohrringe */}
      <Animated.View style={[full, headTf]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
          <Ellipse cx="108" cy="44" rx="10" ry="12.5" fill={SKIN} />
          <Path d="M101 54 Q108 59 115 54" stroke={SKIN_SHADE} strokeWidth={1} fill="none" opacity={0.6} />
          <Path d="M97.6 50 q-0.8 2.6 1 3.4 q1.8 -0.8 1 -3.4" stroke={SILVER} strokeWidth={0.7} fill="none" />
          <Path d="M118.4 50 q0.8 2.6 -1 3.4 q-1.8 -0.8 -1 -3.4" stroke={SILVER} strokeWidth={0.7} fill="none" />
          {/* Haare weich nach hinten genommen, mit leichtem Glanz */}
          <Path d="M97 47 Q95.4 36 100 31.4 Q104 28 108 28 Q112 28 116 31.4 Q120.6 36 119 47 Q118 41 114.6 37.6 Q111 36 108 36.6 Q104.6 36 101.4 37.6 Q98 41 97 47 Z" fill={HAIR} />
          <Path d="M101 33.6 Q105 30.2 110.4 30.4 Q106.2 31.6 102.8 34.6 Z" fill={HAIR_LIGHT} opacity={0.55} />
          {/* zwei sanfte Strähnen, die das Gesicht umrahmen */}
          <Path d="M99.6 37.6 Q95.4 40.2 97.6 43.2 Q99.8 46 96.8 48.6 Q94.2 51 96.9 53.4 Q98.6 55 96.6 56.8" stroke={HAIR} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M100.4 39 Q98.4 41.2 99.6 43.6 Q100.6 45.6 99 47.4" stroke={HAIR} strokeWidth={1.1} fill="none" strokeLinecap="round" />
          <Path d="M116.4 37.6 Q120.6 40.2 118.4 43.2 Q116.2 46 119.2 48.6 Q121.8 51 119.1 53.4 Q117.4 55 119.4 56.8" stroke={HAIR} strokeWidth={2} fill="none" strokeLinecap="round" />
          <Path d="M115.6 39 Q117.6 41.2 116.4 43.6 Q115.4 45.6 117 47.4" stroke={HAIR} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        </Layer>
      </Animated.View>

      {mini && (
        <>
          {/* Seite, die gerade umgeblättert wird */}
          <Animated.View
            style={[
              full,
              {
                opacity: page.interpolate({ inputRange: [0, 0.02, 0.98, 1], outputRange: [0, 1, 1, 0] }),
                transformOrigin: px(150, 96),
                transform: [{ scaleX: page.interpolate({ inputRange: [0, 1], outputRange: [1, -1] }) }],
              },
            ]}
            pointerEvents="none"
          >
            <Layer w={w} h={h} vb={vb}>
              <Path d="M150 88.6 Q160 85.4 171 86.6 L172.6 102.4 Q161 101.4 150 104 Z" fill="#FFFDF5" stroke={C.ink} strokeWidth={0.9} strokeLinejoin="round" />
              <Path d="M155 92 L167 91 M155 95 L168 94.4 M155 98 L164 97.6" stroke="#CFC6B4" strokeWidth={0.8} />
            </Layer>
          </Animated.View>
          {/* linker Arm: Ellbogen locker angewinkelt, Hand hält den Henkel der Teetasse */}
          <DrinkArm sip={sip} w={w} h={h} vb={vb} />
          {/* Dampf aus der Tasse */}
          <Animated.View style={[full, { opacity: Animated.multiply(sway.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.35, 0.9, 0.35] }), sip.interpolate({ inputRange: [0, 0.15], outputRange: [1, 0], extrapolate: 'clamp' })) }]} pointerEvents="none">
            <Layer w={w} h={h} vb={vb}>
              <Path d="M91 86 c-1.6 -1.8 1.6 -3.4 0 -5.4 c-1.2 -1.4 0.8 -2.6 0.4 -3.6" stroke={C.mut} strokeWidth={0.8} fill="none" strokeLinecap="round" />
              <Path d="M95.4 86 c-1.6 -1.8 1.6 -3.4 0 -5.4" stroke={C.mut} strokeWidth={0.8} fill="none" strokeLinecap="round" />
            </Layer>
          </Animated.View>
          {/* rechter Arm: Ellbogen angewinkelt, Hand liegt locker auf der Buchseite */}
          <Animated.View style={[full, { transformOrigin: px(119.5, 71.2), transform: [{ rotate: sway.interpolate({ inputRange: [0, 1], outputRange: ['-1deg', '1deg'] }) }] }]} pointerEvents="none">
            <Layer w={w} h={h} vb={vb}>
<Arm shoulder={SHOULDER_R} elbow={[123.8, 87.4]} wrist={[132, 94.4]} />
              <Hand x={132} y={94.4} angle={30} flat />
            </Layer>
          </Animated.View>
          {/* Herzchen in einer Gedankenwolke: blendet neben dem Kopf ein und schwebt gleich danach langsam verblassend nach oben */}
          <Animated.View
            style={[
              full,
              {
                opacity: Animated.multiply(
                  heart.interpolate({ inputRange: [0, 0.8, 1, 2], outputRange: [0, 1, 1, 0], extrapolate: 'clamp' }),
                  look.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' }),
                ),
                transformOrigin: px(HEART_SPOTS[heartAt][0], HEART_SPOTS[heartAt][1]),
                transform: [
                  { translateY: heart.interpolate({ inputRange: [0, 1, 2], outputRange: [2 * k, 0, -8 * k], extrapolate: 'clamp' }) },
                  { scale: heart.interpolate({ inputRange: [0, 1, 2], outputRange: [0.7, 1, 0.92], extrapolate: 'clamp' }) },
                ],
              },
            ]}
            pointerEvents="none"
          >
            <Layer w={w} h={h} vb={vb}>
              <ThoughtCloud x={HEART_SPOTS[heartAt][0]} y={HEART_SPOTS[heartAt][1]} />
            </Layer>
          </Animated.View>
        </>
      )}
      {!mini && (
      <>
      {/* rechter Arm mit Messer: schneidet ruhig */}
      <Animated.View style={[full, { transformOrigin: px(119.5, 71.2), transform: [{ rotate: armRot }] }]} pointerEvents="none">
        <Layer w={w} h={h} vb={vb}>
<Arm shoulder={SHOULDER_R} elbow={[123.4, 87.6]} wrist={[128.4, 93.6]} />
          <Path d="M127 96 L136 96" {...line} strokeWidth={3.6} stroke={WOOD_DARK} />
          <Path d="M135 93.5 L153 93.5 Q154 103 147 103 L135 103 Z" {...line} fill="#F4F4F2" strokeWidth={1.3} />
          <Path d="M139 96 L150 96" stroke="#C8C8C4" strokeWidth={0.8} />
          <Hand x={128.4} y={93.6} angle={52} fist />
        </Layer>
      </Animated.View>
      </>
      )}
    </View>
  );
}

/** eine Möhrenscheibe von oben: orange mit hellem Kern */
function Slice({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <Ellipse cx={x} cy={y} rx={r * 0.95} ry={r * 0.72} fill={CARROT} />
      <Ellipse cx={x} cy={y} rx={r * 0.95} ry={r * 0.72} {...line} strokeWidth={1} />
      <Ellipse cx={x} cy={y} rx={r * 0.35} ry={r * 0.26} fill="#F6B57A" />
    </>
  );
}

/** aufgeschlagenes Kochbuch auf einem kleinen Buchständer (Startseite) */
function Book() {
  return (
    <>
      <Path d="M140 104 L134 110 M160 104 L166 110" stroke={WOOD_DARK} strokeWidth={1.6} strokeLinecap="round" />
      <Path d="M126.6 85 Q138 83 150 86.4 Q162 83 173.6 85 L175 104.4 Q162 103 150 105.6 Q138 103 125.4 104.4 Z" fill={C.red} />
      <Path d="M129 86.6 Q140 85.4 150 88.6 L150 104 Q139 101.4 127.6 102.4 Z" fill="#FFFDF5" stroke={C.ink} strokeWidth={0.9} strokeLinejoin="round" />
      <Path d="M150 88.6 Q160 85.4 171 86.6 L172.6 102.4 Q161 101.4 150 104 Z" fill="#FFFDF5" stroke={C.ink} strokeWidth={0.9} strokeLinejoin="round" />
      <Path d="M150 88.6 L150 104" stroke={C.ink} strokeWidth={0.9} />
      {/* links ein kleines Bild vom Gericht, rechts Zeilen und ein Herzchen am Rand */}
      <Circle cx="139" cy="93.6" r="4" fill="#F4D6C8" />
      <Path d="M135.6 94.4 Q139 98.6 142.4 94.4 Z" fill={C.red} opacity={0.85} />
      <Path d="M133 99.6 L145 99.2" stroke="#CFC6B4" strokeWidth={0.8} />
      <Path d="M155 92 L167 91 M155 95 L168 94.4 M155 98 L164 97.6" stroke="#CFC6B4" strokeWidth={0.8} />
      <Path d="M168.4 99.6 C166.6 98.2 166.8 96.8 167.8 96.8 Q168.4 96.8 168.4 97.5 Q168.4 96.8 169 96.8 C170 96.8 170.2 98.2 168.4 99.6 Z" fill={C.red} />
      <Path d="M150 104 L150.6 108" stroke={C.red} strokeWidth={1.2} />
    </>
  );
}

const SHOULDER_L = [96.5, 71.2];
const SHOULDER_R = [119.5, 71.2];
// Trinkbewegung in vier Stationen (gleichmäßig über t von 0 bis 1 verteilt), dazwischen weich als Kurve:
// Tassenmitte x/y, Kippwinkel der Tasse, Knick im Handgelenk, Ellbogen x/y.
// Vorbild ist die echte Bewegung von vorn gesehen: Der Ellbogen bleibt erst seitlich am Körper, der Unterarm
// zeigt nach vorn (im Bild verkürzt), schwenkt dann hoch; am Ende hebt sich der Ellbogen seitlich an.
// Ober- und Unterarm werden dabei nie länger als in Wirklichkeit.
const SIP_KEYS = [
  [93, 96, 0, -18, 87.6, 83.6],
  [94.3, 84, -4, -6, 88.2, 84.6],
  [100.5, 71, 2, 8, 86.8, 80.8],
  [105.5, 62, 8, 12, 87.4, 75.4],
];
const spline = (pts: number[][], t: number) => {
  const n = pts.length - 1;
  const x = Math.min(n - 1e-6, Math.max(0, t) * n);
  const i = Math.floor(x);
  const u = x - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n, i + 2)];
  return p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * u * u * u));
};

/** Linker Arm mit Teetasse. sip 0: Tasse steht auf dem Brett, 1: an den Lippen, leicht gekippt. */
function DrinkArm({ sip, w, h, vb }: { sip: Animated.Value; w: number; h: number; vb: string }) {
  const [s, setS] = useState(0);
  useEffect(() => {
    const id = sip.addListener(({ value }) => setS(value));
    return () => sip.removeListener(id);
  }, [sip]);
  const [cx, cy, th, handDeg, ex, ey] = spline(SIP_KEYS, s);
  const r = (th * Math.PI) / 180;
  // Henkel zeigt nach außen (links): die Faust sitzt am Henkel, das Handgelenk kurz dahinter
  const gx = cx - 9 * Math.cos(r) + 1.5 * Math.sin(r);
  const gy = cy - 9 * Math.sin(r) - 1.5 * Math.cos(r);
  // Die Faust setzt den Unterarm fort und ist nur leicht abgewinkelt (handDeg = Knick im Handgelenk)
  let ha = Math.atan2(gy - ey, gx - ex) + (handDeg * Math.PI) / 180;
  let hx = gx, hy = gy;
  for (let i = 0; i < 3; i++) {
    hx = gx - 2.6 * Math.cos(ha);
    hy = gy - 2.6 * Math.sin(ha);
    if (Math.hypot(hx - ex, hy - ey) > 1.5) ha = Math.atan2(hy - ey, hx - ex) + (handDeg * Math.PI) / 180;
  }
  return (
    <Layer w={w} h={h} vb={vb}>
      {/* Arm liegt hinter der Tasse, die Hand davor */}
      <Arm shoulder={SHOULDER_L} elbow={[ex, ey]} wrist={[hx, hy]} />
      <G transform={`translate(${cx} ${cy}) rotate(${th}) scale(-1 1) translate(-82 -97)`}>
        <Path d="M76.4 89.6 L87.6 89.6 L87 100.6 Q86.6 104 83 104 L81 104 Q77.4 104 77 100.6 Z" fill={C.pink} stroke={C.ink} strokeWidth={1.3} strokeLinejoin="round" />
        <Path d="M87.4 92.4 Q91.8 92.4 91.6 96 Q91.4 99.4 86.8 99" stroke={C.ink} strokeWidth={1.3} fill="none" strokeLinecap="round" />
        <Path d="M82 99.6 C79.4 97.6 79.8 95.2 81.2 95.2 Q82 95.2 82 96.2 Q82 95.2 82.8 95.2 C84.2 95.2 84.6 97.6 82 99.6 Z" fill={C.red} />
        <Path d="M78.4 89.8 Q77 92 75.6 94.6" stroke={C.ink} strokeWidth={0.6} fill="none" />
        <Rect x={73.8} y={94.4} width={3.6} height={4} rx={0.5} fill={BRASS} />
      </G>
      {/* Faust umschließt den Henkel, Daumen oben */}
      <Hand x={hx} y={hy} angle={(ha * 180) / Math.PI} fist />
    </Layer>
  );
}

/** Gerades Stück mit unterschiedlicher Breite an beiden Enden (für sich verjüngende Ärmel). */
const taper = (ax: number, ay: number, bx: number, by: number, wa: number, wb: number) => {
  const l = Math.hypot(bx - ax, by - ay) || 1;
  const nx = -(by - ay) / l, ny = (bx - ax) / l;
  return `M${ax + (nx * wa) / 2} ${ay + (ny * wa) / 2} L${bx + (nx * wb) / 2} ${by + (ny * wb) / 2} L${bx - (nx * wb) / 2} ${by - (ny * wb) / 2} L${ax - (nx * wa) / 2} ${ay - (ny * wa) / 2} Z`;
};

/**
 * Arm als Blusenärmel: runde Schulter, Oberarm kräftiger, Unterarm verjüngt sich zum Handgelenk,
 * weicher Ellbogen, Manschette. Der Träger des Pullunders liegt oben über dem Ärmelansatz.
 */
function Arm({ shoulder, elbow, wrist }: { shoulder: number[]; elbow: number[]; wrist: number[] }) {
  const [sx, sy] = shoulder;
  const [ex, ey] = elbow;
  const [wx, wy] = wrist;
  const l = Math.hypot(wx - ex, wy - ey) || 1;
  const ux = (wx - ex) / l, uy = (wy - ey) / l;
  const cuff = Math.min(2, l * 0.5);
  const cx = wx - ux * cuff, cy = wy - uy * cuff; // Beginn der Manschette
  const left = sx < 108;
  return (
    <>
      <Circle cx={sx} cy={sy} r={3.35} fill={SHIRT} />
      <Path d={taper(sx, sy, ex, ey, 6.7, 4.9)} fill={SHIRT} />
      <Circle cx={ex} cy={ey} r={2.45} fill={SHIRT} />
      <Path d={taper(ex, ey, cx, cy, 4.9, 3.5)} fill={SHIRT} />
      {/* Manschette, etwas weiter als das Handgelenk */}
      <Path d={taper(cx, cy, wx, wy, 4, 3.9)} fill={SHIRT} />
      <Path d={`M${cx + uy * 2} ${cy - ux * 2} L${cx - uy * 2} ${cy + ux * 2}`} stroke="#D5CFC0" strokeWidth={0.6} />
      {/* Träger des Pullunders über dem Ärmelansatz */}
      <Path d={left ? 'M97.8 66.9 Q99.8 72.4 98 77.4 Q100.6 76.8 102 74.4 L102 65.2 Z' : 'M118.2 66.9 Q116.2 72.4 118 77.4 Q115.4 76.8 114 74.4 L114 65.2 Z'} fill={VEST} />
    </>
  );
}

/**
 * Hand im flachen Illustrationsstil, aber mit erkennbarer Form: Handrücken, aneinanderliegende Finger
 * mit feinen Trennlinien und ein abgesetzter Daumen. flat = liegt locker auf, fist = umschließt einen Griff,
 * sonst greift sie etwas (Finger nach unten gekrümmt).
 */
function Hand({ x, y, angle, flat, fist }: { x: number; y: number; angle: number; flat?: boolean; fist?: boolean }) {
  const body = fist
    ? 'M-0.9 -0.95 C0 -1 0.6 -1.9 1.9 -2.2 C2.7 -2.35 3.2 -2.1 3.6 -1.8 Q4.5 -1.2 4.5 0.1 Q4.5 1.7 3.2 2.2 C2.2 2.5 1.2 2.1 0.5 1.4 C0.2 1.1 -0.3 0.95 -0.9 0.95 Z'
    : flat
      ? 'M-0.9 -0.95 C0.2 -1 0.9 -1.75 2.2 -1.8 C2.9 -1.8 3.3 -1.65 3.6 -1.55 L5.6 -0.95 Q6.4 -0.6 6.25 0.2 Q6 0.95 5.1 1.05 L3.3 1.5 C2.3 1.8 1.4 1.7 0.7 1.3 C0.2 1.05 -0.3 0.95 -0.9 0.95 Z'
      : 'M-0.9 -0.95 C0.2 -1 0.9 -1.8 2.3 -1.95 C3 -2 3.5 -1.75 3.9 -1.5 Q5.1 -0.9 5.1 0.5 Q5 1.9 4 2.3 Q3.1 2.5 2.9 1.7 C2 1.85 1.2 1.6 0.6 1.25 C0.2 1.05 -0.3 0.95 -0.9 0.95 Z';
  const thumb = fist
    ? 'M1.1 -1.9 Q2.3 -3 3.9 -2.5 Q4.5 -2.2 4.1 -1.7 Q3 -1.9 2.3 -1.4 Z'
    : flat
      ? 'M1.3 1.5 Q2.2 2.9 3.6 2.75 Q4.3 2.6 4 2.05 Q3.1 2.1 2.7 1.45 Z'
      : 'M1.2 -1.6 Q2 -2.95 3.5 -2.85 Q4.2 -2.7 3.9 -2.15 Q3 -2.15 2.6 -1.6 Z';
  const lines = fist
    ? 'M3 -0.9 Q3.6 -0.2 3.3 0.5 M2.8 0.7 Q3.3 1.2 2.9 1.8'
    : flat
      ? 'M3.6 -0.75 L5.9 -0.25 M3.6 0.1 L6 0.35'
      : 'M3.9 -0.6 Q4.5 0.2 4.3 1.3 M3.2 -0.3 Q3.7 0.4 3.5 1.4';
  return (
    <G transform={`translate(${x} ${y}) rotate(${angle}) scale(1.4)`}>
      <Path d={body} fill={SKIN} />
      <Path d={thumb} fill={SKIN} stroke={SKIN_SHADE} strokeWidth={0.22} strokeOpacity={0.55} strokeLinejoin="round" />
      <Path d={lines} stroke={SKIN_SHADE} strokeWidth={0.28} fill="none" opacity={0.65} strokeLinecap="round" />
    </G>
  );
}
