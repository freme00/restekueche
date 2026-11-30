import type { JSX } from 'react';
import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { DishKind } from './recipes';
import { C } from './theme';

// Eigene Strichzeichnungen im Kochbuch-Stil: lockere Tuschelinie, leicht versetzte rosa Fläche,
// rote Akzente, ein paar Schraffuren. viewBox 160 x 120.
// Die Strichstärke wird pro Zeichnung so gesetzt, dass Linien in jeder Größe gleich dick wirken.
let K = 1;
const CREAM = '#FFFDF5';
const SHADE = '#EDA08F';
export const L = (w = 1.6) => ({ stroke: C.ink, strokeWidth: w * K, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });
export const R = (w = 2.2) => ({ stroke: C.red, strokeWidth: w * K, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

// ---------- kleine Bausteine ----------

export function Tomato(x: number, y: number, r = 7) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={C.red} />
      <Circle cx={x} cy={y} r={r} {...L()} />
      <Path d={`M${x - r * 0.45} ${y - r * 0.3} q${r * 0.2} ${-r * 0.35} ${r * 0.55} ${-r * 0.35}`} stroke={CREAM} strokeWidth={1.3 * K} strokeLinecap="round" fill="none" />
      <Path d={`M${x - 3} ${y - r - 1} l3 2.5 l3 -2.5 M${x} ${y - r + 1.5} l0 -4`} {...L(1.3)} />
    </G>
  );
}

/** Halbe Tomate von oben mit Kernen. */
export function TomatoHalf(x: number, y: number, r = 7) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={C.red} />
      <Circle cx={x} cy={y} r={r} {...L()} />
      <Circle cx={x} cy={y} r={r * 0.55} stroke={CREAM} strokeWidth={1.1 * K} fill="none" />
      <Circle cx={x - r * 0.25} cy={y} r={0.9 * K} fill={CREAM} />
      <Circle cx={x + r * 0.25} cy={y + r * 0.1} r={0.9 * K} fill={CREAM} />
    </G>
  );
}

/** Blatt mit Mittelrippe. */
export function Leaf(x: number, y: number, rot = 0, s = 1, fill = 'none') {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <Path d="M0 0 Q6 -7 14 -1 Q7 5 0 0 Z" {...L(1.4 / s)} fill={fill} />
      <Path d="M1 0 L11 -1" {...L(1 / s)} />
    </G>
  );
}

/** Kräuterzweig mit drei Blättern. */
export function Sprig(x: number, y: number, rot = 0, s = 1) {
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <Path d="M0 0 Q8 -4 18 -4" {...L(1.3 / s)} />
      {Leaf(6, -2, -40, 0.6)}
      {Leaf(10, -3, 30, 0.6)}
      {Leaf(16, -4, -10, 0.7)}
    </G>
  );
}

/** Dampfschwade. */
export function Steam(x: number, y: number, h = 14, red = false) {
  const st = red ? R(1.6) : L(1.3);
  return <Path d={`M${x} ${y} c-4 ${-h * 0.25} 4 ${-h * 0.45} 0 ${-h * 0.7} c-3 ${-h * 0.15} 2 ${-h * 0.25} 1 ${-h * 0.3}`} {...st} />;
}

/** Kurze parallele Schraffur. */
export function Hatch(x: number, y: number, n = 4, len = 6, gap = 3.2, ang = -50) {
  const lines = [];
  for (let i = 0; i < n; i++) lines.push(<Line key={i} x1={x + i * gap} y1={y} x2={x + i * gap + len * Math.cos((ang * Math.PI) / 180)} y2={y + len * Math.sin((ang * Math.PI) / 180)} {...L(1)} />);
  return <G>{lines}</G>;
}

/** Pfeffer- oder Gewürzpunkte. */
export function Specks(pts: [number, number][], color: string = C.ink) {
  return (
    <G>
      {pts.map(([x, y], i) => (
        <Circle key={i} cx={x} cy={y} r={0.9 * K} fill={color} />
      ))}
    </G>
  );
}

/** Zucchini- oder Gurkenscheibe. */
function Slice(x: number, y: number, r = 5.5) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill="#E9F0D8" />
      <Circle cx={x} cy={y} r={r} {...L(1.3)} />
      <Circle cx={x} cy={y} r={r * 0.62} {...L(0.8)} />
      {Specks([[x - 1.2, y], [x + 1.2, y + 0.5], [x, y - 1.3]])}
    </G>
  );
}

// ---------- Gerichte ----------

function Pan() {
  return (
    <>
      <Ellipse cx="72" cy="74" rx="56" ry="30" fill={C.pink} />
      {/* Stiel mit Loch und Nieten */}
      <Path d="M118 58 L150 44 Q156 42 157.5 47 Q158 51 153 53 L122 67" {...L()} fill={CREAM} />
      <Circle cx="150" cy="48" r="2.2" {...L(1.2)} />
      <Circle cx="121" cy="61" r="1.1" fill={C.ink} />
      {/* Pfanne */}
      <Ellipse cx="66" cy="68" rx="56" ry="30" {...L()} fill={C.bg} />
      <Ellipse cx="66" cy="66" rx="47" ry="24" {...L(1.2)} />
      {Hatch(26, 74, 5, 6, 3.4, -60)}
      {/* Spiegeleier */}
      <Path d="M30 62 Q26 52 38 52 Q44 44 54 50 Q64 50 62 60 Q66 70 54 72 Q44 78 36 72 Q26 72 30 62 Z" {...L()} fill={CREAM} />
      <Circle cx="46" cy="61" r="7" fill={C.red} />
      <Circle cx="46" cy="61" r="7" {...L()} />
      <Path d="M42.5 58 q2 -2.5 5 -2" stroke={CREAM} strokeWidth={1.4 * K} strokeLinecap="round" fill="none" />
      <Path d="M68 56 Q68 46 80 48 Q90 44 94 54 Q102 60 94 68 Q86 74 76 70 Q64 68 68 56 Z" {...L()} fill={CREAM} />
      <Circle cx="82" cy="58" r="6.5" fill={C.red} />
      <Circle cx="82" cy="58" r="6.5" {...L()} />
      {/* Zucchini und Kräuter */}
      {Slice(96, 76, 5.5)}
      {Slice(60, 82, 5)}
      {Sprig(28, 84, -20, 0.9)}
      {Specks([[52, 66], [58, 64], [74, 64], [88, 62], [70, 76], [40, 70]])}
    </>
  );
}

function Noodles() {
  const bowl = 'M20 52 Q80 44 140 52 Q138 92 98 102 L62 102 Q22 92 20 52 Z';
  return (
    <>
      <Ellipse cx="84" cy="108" rx="52" ry="8" fill={C.pink} />
      <Ellipse cx="80" cy="105" rx="46" ry="7" {...L(1.3)} fill={C.bg} />
      <Path d={bowl} fill={C.pink} transform="translate(6 5)" />
      <Path d={bowl} {...L()} fill={C.bg} />
      {/* Muster am Rand */}
      <Path d="M24 62 Q80 56 136 62" {...R(1.6)} strokeDasharray={`${4 * K} ${4 * K}`} />
      <Path d="M36 84 q4 -4 8 0 t8 0 t8 0 M100 84 q4 -4 8 0 t8 0 t8 0" {...L(1)} />
      {/* Nudelberg */}
      <Path d="M24 52 Q30 34 48 38 Q58 26 74 34 Q88 24 102 34 Q120 30 136 52" {...L()} fill={CREAM} />
      <Path d="M34 48 q10 -10 20 -2 t20 -2 t20 -2 t20 2 M40 52 q8 -8 18 -2 t18 -2 t18 0 t18 2" {...L(1.1)} />
      {/* Gabel mit Nudeln */}
      <Path d="M100 40 L134 6" {...L()} />
      <Path d="M131 9 l6 -6 M129 7 l6 -6 M133 11 l6 -6" {...L(1.1)} />
      <Path d="M92 40 Q88 30 98 28 Q110 26 108 36 Q104 44 94 42 Q90 38 96 34 Q102 32 104 36" {...L(1.3)} fill={CREAM} />
      {TomatoHalf(60, 40, 6)}
      {Leaf(70, 34, -30, 1, '#E9F0D8')}
      {Leaf(44, 42, 200, 0.9, '#E9F0D8')}
      {Specks([[52, 36], [80, 40], [88, 34], [118, 44]])}
      {Steam(60, 26, 18)}
      {Steam(76, 22, 18, true)}
    </>
  );
}

function RiceBowl() {
  const bowl = 'M22 56 Q80 50 138 56 Q134 94 100 102 L60 102 Q26 94 22 56 Z';
  return (
    <>
      <Path d={bowl} fill={C.pink} transform="translate(6 6)" />
      <Path d="M62 102 L64 108 L96 108 L98 102" {...L()} fill={C.bg} />
      <Path d={bowl} {...L()} fill={C.bg} />
      {/* Wellenmuster */}
      <Path d="M34 76 q6 -6 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0" {...R(1.5)} />
      <Path d="M44 90 q6 -4 12 0 t12 0 t12 0 t12 0 t12 0" {...L(1)} />
      {/* Reis */}
      <Path d="M26 56 Q34 34 56 38 Q70 24 88 32 Q108 26 122 40 Q134 44 134 56" {...L()} fill={CREAM} />
      {[[40, 48], [50, 42], [62, 46], [74, 38], [86, 44], [98, 40], [110, 46], [120, 50], [46, 52], [104, 52], [68, 52]].map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={2.6} ry={1.3} transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`} {...L(0.9)} />
      ))}
      {/* Ei-Hälfte, Chili, Frühlingszwiebel */}
      <Path d="M74 46 Q74 34 86 34 Q98 34 98 46 Z" {...L()} fill={CREAM} />
      <Circle cx="86" cy="42" r="5" fill={C.red} />
      <Circle cx="86" cy="42" r="5" {...L(1.2)} />
      <Circle cx="58" cy="44" r="2.6" {...R(1.4)} />
      <Circle cx="64" cy="40" r="2.2" {...R(1.4)} />
      <Circle cx="110" cy="44" r="2.4" {...L(1.1)} fill="#E9F0D8" />
      <Circle cx="116" cy="40" r="2" {...L(1.1)} fill="#E9F0D8" />
      {/* Stäbchen quer über dem Rand */}
      <Path d="M14 44 L150 26 M14 49 L150 33" {...L(1.4)} />
      <Path d="M140 27 L150 26 M140 34 L150 33" {...R(2.4)} />
      {Steam(46, 28, 16)}
      {Steam(118, 24, 14)}
    </>
  );
}

function Pot() {
  return (
    <>
      <Path d="M30 48 L34 96 Q36 106 48 106 L112 106 Q124 106 126 96 L130 48 Z" fill={C.pink} transform="translate(7 5)" />
      <Path d="M30 48 L34 96 Q36 106 48 106 L112 106 Q124 106 126 96 L130 48" {...L()} fill={C.bg} />
      {/* Henkel */}
      <Path d="M30 56 Q16 54 18 64 Q20 70 32 68" {...L()} />
      <Path d="M130 56 Q144 54 142 64 Q140 70 128 68" {...L()} />
      {/* Suppe */}
      <Ellipse cx="80" cy="48" rx="50" ry="10" fill={C.red} />
      <Ellipse cx="80" cy="48" rx="50" ry="10" {...L()} />
      <Path d="M44 48 q6 -3 12 0 M92 50 q6 -3 12 0 M66 52 q5 -2 10 0" stroke={CREAM} strokeWidth={1.2 * K} strokeLinecap="round" fill="none" />
      {Leaf(58, 46, -10, 0.8, '#E9F0D8')}
      {Leaf(96, 44, 20, 0.8, '#E9F0D8')}
      {/* Kelle */}
      <Path d="M100 44 L140 8" {...L(1.8)} />
      <Path d="M136 10 q6 -4 8 2" {...L(1.3)} />
      {/* Band und Schraffur */}
      <Path d="M33 70 L127 70 M34 76 L126 76" {...L(1)} />
      <Path d="M40 73 l3 0 M52 73 l3 0 M64 73 l3 0 M76 73 l3 0 M88 73 l3 0 M100 73 l3 0 M112 73 l3 0" {...R(1.6)} />
      {Hatch(108, 98, 4, 6, 3.2, -60)}
      {Steam(56, 34, 22)}
      {Steam(74, 32, 26, true)}
      {Steam(92, 34, 20)}
    </>
  );
}

function Flatbread() {
  return (
    <>
      <Ellipse cx="82" cy="78" rx="70" ry="30" fill={C.pink} />
      <Ellipse cx="76" cy="72" rx="70" ry="30" {...L()} fill={C.bg} />
      <Ellipse cx="76" cy="72" rx="58" ry="23" {...L(1)} />
      {/* zwei gefüllte Fladen-Dreiecke */}
      <Path d="M28 78 Q48 52 80 42 Q86 66 90 86 Q58 90 28 78 Z" {...L()} fill={CREAM} />
      <Path d="M34 78 Q56 76 86 82" {...R(3)} />
      <Path d="M36 74 Q56 72 84 76" stroke="#8FB36B" strokeWidth={2.2 * K} strokeLinecap="round" fill="none" />
      <Path d="M80 86 Q96 58 126 48 Q130 70 132 92 Q104 96 80 86 Z" {...L()} fill={CREAM} />
      <Path d="M86 86 Q108 84 130 88" {...R(3)} />
      <Path d="M88 82 Q108 80 128 84" stroke="#F2C94C" strokeWidth={2.4 * K} strokeLinecap="round" fill="none" />
      {/* Röstspuren */}
      <Path d="M56 60 l6 -3 M64 66 l6 -3 M104 62 l6 -3 M112 70 l6 -3" {...L(1)} />
      {/* Dip-Schälchen und Limette */}
      <Ellipse cx="128" cy="34" rx="16" ry="7" {...L()} fill={C.bg} />
      <Ellipse cx="128" cy="33" rx="12" ry="4.5" fill={C.red} />
      <Ellipse cx="128" cy="33" rx="12" ry="4.5" {...L(1)} />
      <Path d="M140 42 Q148 48 150 38 Z" {...L(1.2)} fill="#E9F0D8" />
      <Path d="M18 52 Q26 46 34 52 Q26 58 18 52 Z" {...L(1.2)} fill="#E9F0D8" />
      <Path d="M18 52 L34 52 M26 48 L26 56" {...L(0.8)} />
      {Specks([[48, 72], [66, 78], [100, 76], [118, 80]])}
    </>
  );
}

function Salad() {
  const bowl = 'M14 58 Q80 50 146 58 Q140 98 98 106 L62 106 Q20 98 14 58 Z';
  return (
    <>
      <Path d={bowl} fill={C.pink} transform="translate(6 5)" />
      <Path d={bowl} {...L()} fill={C.bg} />
      <Path d="M30 84 Q80 92 130 84" {...L(1)} />
      {Hatch(36, 96, 4, 6, 3.2, -60)}
      {/* Blätter */}
      {Leaf(18, 58, -40, 2.2, '#E9F0D8')}
      {Leaf(40, 52, -70, 2.0, '#DCE8C6')}
      {Leaf(70, 50, -100, 2.1, '#E9F0D8')}
      {Leaf(100, 46, -120, 2.0, '#DCE8C6')}
      {Leaf(118, 58, -150, 2.2, '#E9F0D8')}
      {/* Tomate, Gurke, Feta, Olive */}
      {TomatoHalf(56, 48, 6.5)}
      {TomatoHalf(96, 50, 6)}
      {Slice(76, 44, 5.5)}
      {Slice(116, 46, 5)}
      <Rect x="36" y="42" width="8" height="8" rx="1.5" transform="rotate(-12 40 46)" {...L(1.2)} fill={CREAM} />
      <Rect x="84" y="52" width="7" height="7" rx="1.5" transform="rotate(10 87 55)" {...L(1.2)} fill={CREAM} />
      <Ellipse cx="66" cy="56" rx="3.4" ry="2.6" fill={C.ink} />
      {/* Salatbesteck */}
      <Path d="M112 40 L148 4" {...L(1.6)} />
      <Path d="M118 46 L154 14" {...L(1.6)} />
      <Ellipse cx="112" cy="40" rx="5" ry="3" transform="rotate(-45 112 40)" {...L(1.3)} fill={C.bg} />
      {Specks([[48, 40], [104, 42], [88, 42]])}
    </>
  );
}

function Toast() {
  const slice = 'M0 6 Q-2 -6 8 -10 Q14 -18 24 -14 Q34 -18 40 -10 Q48 -6 46 6 L44 40 Q44 44 40 44 L6 44 Q2 44 2 40 Z';
  return (
    <>
      {/* Brett */}
      <Path d="M8 70 L136 70 Q144 70 144 78 L144 104 Q144 110 136 110 L16 110 Q8 110 8 104 Z" fill={C.pink} transform="translate(6 4)" />
      <Path d="M8 70 L136 70 Q144 70 144 78 L144 104 Q144 110 136 110 L16 110 Q8 110 8 104 Z" {...L()} fill={C.bg} />
      <Path d="M144 84 L156 84 Q158 90 156 96 L144 96" {...L()} fill={C.bg} />
      <Circle cx="152" cy="90" r="1.6" {...L(1)} />
      <Path d="M20 100 L40 100 M100 102 L130 102" {...L(1)} />
      {/* zwei Brotscheiben */}
      <G transform="translate(22 46) rotate(-5)">
        <Path d={slice} fill={C.pink} transform="translate(4 3)" />
        <Path d={slice} {...L()} fill="#F6E7C8" />
        <Path d="M6 6 Q5 -2 12 -5 Q17 -11 24 -8 Q31 -11 35 -5 Q42 -2 40 6 L39 36 L7 36 Z" {...L(0.9)} fill={CREAM} />
        {TomatoHalf(16, 14, 6)}
        {TomatoHalf(29, 24, 6)}
        {Leaf(10, 30, -20, 0.8, '#E9F0D8')}
      </G>
      <G transform="translate(84 44) rotate(6)">
        <Path d={slice} fill={C.pink} transform="translate(4 3)" />
        <Path d={slice} {...L()} fill="#F6E7C8" />
        <Path d="M6 6 Q5 -2 12 -5 Q17 -11 24 -8 Q31 -11 35 -5 Q42 -2 40 6 L39 36 L7 36 Z" {...L(0.9)} fill={CREAM} />
        <Path d="M8 10 Q16 4 24 10 T40 10 L39 22 Q31 28 23 22 T7 22 Z" fill="#F2C94C" opacity={0.9} />
        <Path d="M8 10 Q16 4 24 10 T40 10" {...L(1)} />
        <Path d="M10 30 Q22 26 36 30" {...R(2.6)} />
      </G>
      {/* Messer */}
      <Path d="M30 92 L96 86 Q104 86 104 89 L30 96 Z" {...L(1.3)} fill={CREAM} />
      <Path d="M96 86 L122 84" {...L(3)} />
      {Specks([[48, 84], [70, 82], [112, 80]])}
    </>
  );
}

function Bake() {
  const dish = 'M18 58 Q80 48 142 58 L136 98 Q134 106 124 106 L36 106 Q26 106 24 98 Z';
  return (
    <>
      <Path d={dish} fill={C.pink} transform="translate(7 5)" />
      <Path d={dish} {...L()} fill={C.bg} />
      {/* Griffe */}
      <Path d="M18 60 Q6 60 6 68 Q8 74 22 72" {...L()} />
      <Path d="M142 60 Q154 60 154 68 Q152 74 138 72" {...L()} />
      <Path d="M24 80 L136 80" {...L(1)} />
      <Path d="M30 86 l3 0 M44 86 l3 0 M58 86 l3 0 M72 86 l3 0 M86 86 l3 0 M100 86 l3 0 M114 86 l3 0 M128 86 l3 0" {...R(1.6)} />
      {/* goldene, blubbernde Kruste */}
      <Path d="M20 58 Q30 44 42 52 Q50 40 64 48 Q76 38 88 48 Q100 40 112 48 Q126 42 140 58 Q80 66 20 58 Z" {...L()} fill="#F6E7C8" />
      <Circle cx="40" cy="56" r="3" {...L(1)} fill={SHADE} />
      <Circle cx="70" cy="52" r="2.4" {...L(1)} fill={SHADE} />
      <Circle cx="118" cy="54" r="3" {...L(1)} fill={SHADE} />
      <Circle cx="96" cy="58" r="2" {...L(1)} fill={SHADE} />
      {TomatoHalf(56, 52, 6)}
      {TomatoHalf(104, 50, 6)}
      {Sprig(72, 46, -15, 0.9)}
      {Hatch(110, 98, 5, 6, 3.4, -60)}
      {/* Hitze */}
      {Steam(52, 34, 20, true)}
      {Steam(80, 32, 24)}
      {Steam(108, 34, 20, true)}
    </>
  );
}

const KINDS: Record<DishKind, () => JSX.Element> = {
  pfanne: Pan,
  nudeln: Noodles,
  schale: RiceBowl,
  topf: Pot,
  fladen: Flatbread,
  salat: Salad,
  brot: Toast,
  ofen: Bake,
};

/** Setzt die Strichstärke für eine Zeichnung der Breite `width` (Bezug: 170 px) und rendert sie. */
export function withStroke(width: number, base: number, draw: () => JSX.Element) {
  K = Math.max(0.55, Math.min(1.3, base / width));
  const content = draw();
  K = 1;
  return content;
}

export function DishArt({ kind, width = 160, height = 120 }: { kind: DishKind; width?: number; height?: number }) {
  const Art = KINDS[kind] ?? RiceBowl;
  return (
    <Svg width={width} height={height} viewBox="0 0 160 120" accessibilityLabel={`Zeichnung: ${kind}`}>
      {withStroke(width, 170, Art)}
    </Svg>
  );
}
