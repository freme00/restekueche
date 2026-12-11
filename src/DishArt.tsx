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
      {/* drei Kammern mit Kernen, wie eine aufgeschnittene Tomate (kein Gesicht) */}
      <Path
        d={`M${x} ${y} L${x} ${y - r * 0.62} M${x} ${y} L${x - r * 0.54} ${y + r * 0.31} M${x} ${y} L${x + r * 0.54} ${y + r * 0.31}`}
        stroke={CREAM}
        strokeWidth={0.9 * K}
        strokeLinecap="round"
      />
      {[-150, -30, 90].map((a) => {
        const rad = (a * Math.PI) / 180;
        return <Ellipse key={a} cx={x + Math.cos(rad) * r * 0.42} cy={y + Math.sin(rad) * r * 0.42} rx={0.9 * K} ry={0.6 * K} fill="#F6D98A" />;
      })}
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

function Pancakes() {
  return (
    <>
      <Ellipse cx="84" cy="100" rx="62" ry="12" fill={C.pink} />
      <Ellipse cx="80" cy="96" rx="62" ry="12" {...L()} fill={C.bg} />
      {/* Stapel */}
      {[86, 78, 70, 62, 54].map((y, i) => (
        <G key={i}>
          <Path d={`M34 ${y} Q34 ${y + 8} 80 ${y + 8} Q126 ${y + 8} 126 ${y} L126 ${y - 4} Q80 ${y + 2} 34 ${y - 4} Z`} {...L(1.3)} fill="#F2D49B" />
        </G>
      ))}
      <Ellipse cx="80" cy="50" rx="46" ry="8" {...L()} fill="#F6E7C8" />
      {/* Sirup läuft herunter */}
      <Path d="M52 50 Q60 44 80 46 Q102 44 110 50 Q112 58 106 60 Q104 70 100 66 Q98 58 92 56 Q86 56 84 64 Q82 72 78 66 Q76 56 66 56 Q60 60 56 58 Q50 56 52 50 Z" fill={C.red} opacity={0.85} />
      {/* Butterstück und Beeren */}
      <Rect x="72" y="38" width="14" height="9" rx="2" transform="rotate(-6 79 42)" {...L(1.3)} fill="#F7E08A" />
      <Circle cx="98" cy="42" r="4" fill={C.red} />
      <Circle cx="98" cy="42" r="4" {...L(1.2)} />
      <Circle cx="106" cy="45" r="3.4" fill="#5B5FA8" />
      <Circle cx="106" cy="45" r="3.4" {...L(1.1)} />
      {Leaf(58, 44, -20, 0.8, '#E9F0D8')}
      {Steam(64, 28, 16)}
      {Steam(92, 26, 16, true)}
      {/* Gabel */}
      <Path d="M136 92 L152 60" {...L(1.6)} />
      <Path d="M150 64 l4 -10 M152 65 l4 -10 M148 63 l4 -10" {...L(1)} />
    </>
  );
}

function Soup() {
  return (
    <>
      <Ellipse cx="84" cy="96" rx="64" ry="16" fill={C.pink} />
      <Ellipse cx="80" cy="92" rx="64" ry="16" {...L()} fill={C.bg} />
      <Path d="M30 70 Q30 100 80 100 Q130 100 130 70" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="70" rx="50" ry="13" {...L()} fill="#E8A33D" />
      <Ellipse cx="80" cy="70" rx="50" ry="13" fill="#F2B45A" />
      <Ellipse cx="80" cy="70" rx="50" ry="13" {...L()} />
      {/* Sahneschleife und Kerne */}
      <Path d="M60 70 Q70 62 82 68 Q94 74 102 66" stroke="#FFFDF5" strokeWidth={2.4 * K} strokeLinecap="round" fill="none" />
      {Specks([[70, 74], [76, 64], [92, 74], [96, 64], [64, 66]])}
      {Leaf(84, 66, -30, 0.9, '#DCE8C6')}
      {Hatch(108, 92, 4, 6, 3.2, -60)}
      {/* Löffel */}
      <Path d="M110 66 L148 30" {...L(1.8)} />
      <Ellipse cx="106" cy="70" rx="7" ry="4" transform="rotate(-40 106 70)" {...L(1.3)} fill={C.bg} />
      {/* Brotscheibe daneben */}
      <Path d="M8 70 Q6 58 16 56 Q22 50 28 56 Q34 60 30 70 L28 88 L10 88 Z" {...L(1.3)} fill="#F6E7C8" />
      {Steam(66, 52, 22)}
      {Steam(82, 50, 26, true)}
      {Steam(98, 52, 20)}
    </>
  );
}

function Curry() {
  return (
    <>
      <Ellipse cx="84" cy="80" rx="68" ry="28" fill={C.pink} />
      <Ellipse cx="80" cy="76" rx="68" ry="28" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="76" rx="56" ry="21" {...L(1)} />
      {/* Reis links */}
      <Path d="M30 78 Q30 60 52 60 Q70 60 72 76 Q66 90 50 90 Q32 90 30 78 Z" {...L()} fill={CREAM} />
      {[[40, 70], [48, 66], [56, 70], [62, 76], [44, 80], [54, 82]].map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={2.4} ry={1.2} transform={`rotate(${(i * 41) % 60 - 30} ${x} ${y})`} {...L(0.9)} />
      ))}
      {/* Curry rechts */}
      <Path d="M70 76 Q72 58 100 58 Q130 60 130 78 Q126 94 100 94 Q74 92 70 76 Z" fill="#E8A33D" />
      <Path d="M70 76 Q72 58 100 58 Q130 60 130 78 Q126 94 100 94 Q74 92 70 76 Z" {...L()} />
      <Circle cx="92" cy="70" r="5" {...L(1.2)} fill="#F2D49B" />
      <Circle cx="110" cy="76" r="5" {...L(1.2)} fill="#F2D49B" />
      <Circle cx="98" cy="84" r="4" {...L(1.2)} fill="#F2D49B" />
      <Path d="M82 80 q6 -4 12 0 M104 66 q5 -3 10 0" stroke="#FFFDF5" strokeWidth={1.6 * K} strokeLinecap="round" fill="none" />
      {Leaf(116, 64, -40, 0.9, '#DCE8C6')}
      {Leaf(86, 62, 20, 0.8, '#DCE8C6')}
      {/* Chili und Naan */}
      <Path d="M126 40 Q142 36 148 48 Q140 44 128 46 Z" {...L(1.2)} fill={C.red} />
      <Path d="M126 40 q-3 -3 -3 -7" {...L(1.2)} />
      <Path d="M14 44 Q12 32 26 30 Q42 28 46 38 Q48 48 34 50 Q18 52 14 44 Z" {...L(1.3)} fill="#F6E7C8" />
      <Circle cx="24" cy="38" r="2" fill={SHADE} />
      <Circle cx="34" cy="42" r="2.4" fill={SHADE} />
      {Steam(92, 46, 18, true)}
      {Steam(108, 46, 16)}
    </>
  );
}

function Breakfast() {
  return (
    <>
      <Path d="M28 50 Q80 44 132 50 Q128 92 94 100 L66 100 Q32 92 28 50 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M62 100 L64 106 L96 106 L98 100" {...L()} fill={C.bg} />
      <Path d="M28 50 Q80 44 132 50 Q128 92 94 100 L66 100 Q32 92 28 50 Z" {...L()} fill={C.bg} />
      <Path d="M34 70 q6 -5 12 0 t12 0 t12 0 t12 0 t12 0 t12 0 t12 0" {...L(1)} />
      <Ellipse cx="80" cy="50" rx="50" ry="8" {...L()} fill="#F6E7C8" />
      {/* Haferflocken-Textur */}
      {[[50, 50], [60, 47], [70, 52], [86, 48], [96, 52], [108, 48], [116, 51]].map(([x, y], i) => (
        <Ellipse key={i} cx={x} cy={y} rx={2.2} ry={1.4} {...L(0.8)} />
      ))}
      {/* Apfelscheiben, Beeren, Nüsse */}
      <Path d="M54 46 Q60 36 70 44 Z" {...L(1.2)} fill="#F7E08A" />
      <Path d="M54 46 Q60 36 70 44" {...R(1.8)} />
      <Path d="M64 48 Q72 38 80 46 Z" {...L(1.2)} fill="#F7E08A" />
      <Path d="M64 48 Q72 38 80 46" {...R(1.8)} />
      <Circle cx="92" cy="45" r="3.6" fill={C.red} />
      <Circle cx="92" cy="45" r="3.6" {...L(1.1)} />
      <Circle cx="99" cy="47" r="3.2" fill="#5B5FA8" />
      <Circle cx="99" cy="47" r="3.2" {...L(1.1)} />
      <Path d="M106 46 q3 -5 7 -1 q-1 5 -7 1 Z" {...L(1.1)} fill="#D9A066" />
      {Specks([[84, 52], [76, 50], [110, 52]], '#8A5A2B')}
      {/* Löffel und Kaffeetasse */}
      <Path d="M112 44 L144 16" {...L(1.8)} />
      <Ellipse cx="146" cy="13" rx="5" ry="3" transform="rotate(-40 146 13)" {...L(1.3)} fill={C.bg} />
      <Path d="M10 78 L12 100 Q13 104 18 104 L34 104 Q39 104 40 100 L42 78 Z" {...L()} fill={C.bg} />
      <Path d="M42 84 Q50 84 48 92 Q46 96 40 96" {...L(1.3)} />
      <Ellipse cx="26" cy="78" rx="16" ry="3" fill="#8A5A2B" />
      <Ellipse cx="26" cy="78" rx="16" ry="3" {...L(1.2)} />
      {Steam(22, 70, 14)}
      {Steam(30, 70, 12, true)}
    </>
  );
}

function Fish() {
  return (
    <>
      <Ellipse cx="84" cy="78" rx="70" ry="30" fill={C.pink} />
      <Ellipse cx="80" cy="74" rx="70" ry="30" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="74" rx="58" ry="22" {...L(1)} />
      {/* Lachsfilet mit Streifen */}
      <Path d="M40 70 Q44 56 74 56 Q104 56 110 66 Q106 82 74 84 Q46 84 40 70 Z" fill="#F2A07B" />
      <Path d="M40 70 Q44 56 74 56 Q104 56 110 66 Q106 82 74 84 Q46 84 40 70 Z" {...L()} />
      <Path d="M54 60 Q50 70 56 82 M66 57 Q62 70 68 84 M78 56 Q74 70 80 84 M90 57 Q86 70 92 83" stroke="#FFFDF5" strokeWidth={1.4 * K} strokeLinecap="round" fill="none" />
      <Path d="M44 64 Q60 58 76 58" {...L(1)} />
      {/* Zitronenscheiben */}
      <Circle cx="118" cy="78" r="9" fill="#F7E08A" />
      <Circle cx="118" cy="78" r="9" {...L()} />
      <Circle cx="118" cy="78" r="6" {...L(0.9)} />
      <Path d="M118 72 L118 84 M112 78 L124 78 M114 74 L122 82 M122 74 L114 82" {...L(0.7)} />
      <Path d="M122 62 A9 9 0 0 1 132 70" {...L(1.4)} fill="#F7E08A" />
      {/* Dill und Kapern */}
      {Sprig(60, 52, -10, 1)}
      {Specks([[52, 74], [70, 72], [96, 70], [84, 78]])}
      <Circle cx="104" cy="88" r="2.4" {...L(1)} fill="#8FB36B" />
      <Circle cx="110" cy="92" r="2.2" {...L(1)} fill="#8FB36B" />
      {/* Besteck */}
      <Path d="M8 40 L8 96 M4 40 L4 52 Q4 56 8 56 Q12 56 12 52 L12 40" {...L(1.4)} />
      <Path d="M152 40 Q158 52 152 64 L152 100" {...L(1.4)} />
    </>
  );
}

function Chicken() {
  return (
    <>
      <Ellipse cx="84" cy="80" rx="70" ry="28" fill={C.pink} />
      <Ellipse cx="80" cy="76" rx="70" ry="28" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="76" rx="58" ry="21" {...L(1)} />
      {/* Keule */}
      <Path d="M40 72 Q34 56 50 50 Q68 46 78 58 Q84 68 74 76 Q62 84 48 80 Q42 78 40 72 Z" fill="#D9A066" />
      <Path d="M40 72 Q34 56 50 50 Q68 46 78 58 Q84 68 74 76 Q62 84 48 80 Q42 78 40 72 Z" {...L()} />
      <Path d="M74 72 L92 86" {...L(3)} stroke={C.ink} />
      <Path d="M74 72 L92 86" stroke={CREAM} strokeWidth={2 * K} strokeLinecap="round" />
      <Circle cx="93" cy="85" r="3" {...L(1.2)} fill={CREAM} />
      <Circle cx="95" cy="89" r="3" {...L(1.2)} fill={CREAM} />
      <Path d="M48 58 q6 -4 12 0 M50 66 q8 -4 16 0" {...L(1)} />
      {Hatch(44, 74, 4, 5, 3, -60)}
      {/* Gemüse daneben */}
      <Path d="M98 62 Q104 52 112 60 Q120 52 126 62 Q130 70 120 72 Q110 76 102 72 Q94 70 98 62 Z" {...L(1.3)} fill="#8FB36B" />
      <Path d="M112 72 L112 82" {...L(1.3)} />
      <Path d="M106 84 L130 80" {...R(3)} />
      <Path d="M104 90 L128 88" stroke="#E8A33D" strokeWidth={3 * K} strokeLinecap="round" />
      {TomatoHalf(60, 92, 5)}
      {Sprig(28, 88, -30, 0.9)}
      {Steam(56, 40, 16)}
      {Steam(70, 38, 18, true)}
    </>
  );
}

function Wrap() {
  return (
    <>
      <Ellipse cx="84" cy="84" rx="68" ry="24" fill={C.pink} />
      <Ellipse cx="80" cy="80" rx="68" ry="24" {...L()} fill={C.bg} />
      {/* zwei Wrap-Hälften, schräg angeschnitten */}
      <G transform="rotate(-14 56 66)">
        <Path d="M28 56 L84 56 L84 80 L28 80 Q22 68 28 56 Z" {...L()} fill="#F6E7C8" />
        <Ellipse cx="84" cy="68" rx="7" ry="12" {...L()} fill="#F6E7C8" />
        <Ellipse cx="84" cy="68" rx="5" ry="9.5" fill={C.red} />
        <Path d="M81 62 Q85 66 82 72" stroke="#8FB36B" strokeWidth={2.4 * K} strokeLinecap="round" fill="none" />
        <Path d="M86 63 Q84 68 87 74" stroke="#F2C94C" strokeWidth={2 * K} strokeLinecap="round" fill="none" />
        <Path d="M36 60 L36 76 M48 58 L48 78 M60 58 L60 78" {...L(0.9)} />
      </G>
      <G transform="rotate(10 106 76)">
        <Path d="M88 66 L134 66 Q140 78 134 90 L88 90 Z" {...L()} fill="#F6E7C8" />
        <Ellipse cx="88" cy="78" rx="7" ry="12" {...L()} fill="#F6E7C8" />
        <Ellipse cx="88" cy="78" rx="5" ry="9.5" fill="#8FB36B" />
        <Path d="M85 72 Q89 76 86 82" {...R(2.4)} />
        <Path d="M104 68 L104 88 M118 68 L118 88" {...L(0.9)} />
      </G>
      {/* Schälchen Soße */}
      <Ellipse cx="132" cy="36" rx="14" ry="6" {...L()} fill={C.bg} />
      <Ellipse cx="132" cy="35" rx="10" ry="4" fill="#F7F3EA" />
      <Ellipse cx="132" cy="35" rx="10" ry="4" {...L(1)} />
      {Leaf(126, 34, -20, 0.6, '#DCE8C6')}
      {Specks([[40, 92], [70, 96], [110, 98]])}
    </>
  );
}

function Dip() {
  return (
    <>
      <Ellipse cx="84" cy="82" rx="70" ry="28" fill={C.pink} />
      <Ellipse cx="80" cy="78" rx="70" ry="28" {...L()} fill={C.bg} />
      {/* Schälchen mit Dip in der Mitte */}
      <Path d="M54 64 Q80 58 106 64 Q104 86 80 88 Q56 86 54 64 Z" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="64" rx="26" ry="7" fill="#F7F3EA" />
      <Ellipse cx="80" cy="64" rx="26" ry="7" {...L()} />
      <Path d="M66 64 Q74 58 82 64 Q90 70 96 62" {...L(1)} />
      <Path d="M70 62 Q80 66 90 62" stroke="#8FB36B" strokeWidth={1.4 * K} strokeLinecap="round" fill="none" />
      <Circle cx="80" cy="63" r="2" fill={C.red} />
      {Specks([[72, 66], [88, 66], [84, 60]], C.red)}
      {/* Gemüsesticks und Brot rundherum */}
      <Path d="M20 70 L46 60" stroke="#E8A33D" strokeWidth={5 * K} strokeLinecap="round" />
      <Path d="M20 70 L46 60" {...L(1)} />
      <Path d="M24 82 L50 74" stroke="#8FB36B" strokeWidth={5 * K} strokeLinecap="round" />
      <Path d="M24 82 L50 74" {...L(1)} />
      <Path d="M114 58 L142 66" stroke={C.red} strokeWidth={5 * K} strokeLinecap="round" />
      <Path d="M114 58 L142 66" {...L(1)} />
      <Path d="M110 80 Q118 70 132 74 Q142 78 138 88 Q128 94 116 90 Q108 86 110 80 Z" {...L(1.3)} fill="#F6E7C8" />
      <Circle cx="120" cy="80" r="1.6" fill={SHADE} />
      <Circle cx="128" cy="84" r="1.6" fill={SHADE} />
      {Slice(40, 94, 5)}
      {Slice(54, 98, 4.6)}
      {Leaf(98, 50, -30, 1, '#DCE8C6')}
      {Leaf(60, 50, 200, 0.9, '#DCE8C6')}
    </>
  );
}

function Potatoes() {
  return (
    <>
      <Ellipse cx="74" cy="76" rx="58" ry="30" fill={C.pink} />
      <Path d="M120 60 L152 46 Q158 44 159 49 Q159 53 154 55 L124 68" {...L()} fill={CREAM} />
      <Ellipse cx="68" cy="70" rx="58" ry="30" {...L()} fill={C.bg} />
      <Ellipse cx="68" cy="68" rx="48" ry="23" {...L(1.2)} />
      {/* Bratkartoffelscheiben */}
      {[[40, 66, -10], [56, 60, 15], [74, 62, -5], [92, 66, 20], [48, 78, 5], [66, 76, -15], [84, 78, 10], [100, 74, -20]].map(([x, y, rot], i) => (
        <G key={i} transform={`rotate(${rot} ${x} ${y})`}>
          <Ellipse cx={x} cy={y} rx={9} ry={6} fill="#F2C94C" />
          <Ellipse cx={x} cy={y} rx={9} ry={6} {...L(1.2)} />
          <Path d={`M${x - 5} ${y + 2} q5 3 10 0`} stroke="#C98B3A" strokeWidth={1.4 * K} strokeLinecap="round" fill="none" />
        </G>
      ))}
      {/* Zwiebelringe, Speck, Kräuter */}
      <Path d="M60 68 a4 3 0 1 0 8 0 a4 3 0 1 0 -8 0" {...L(1)} />
      <Path d="M84 70 a4 3 0 1 0 8 0" {...L(1)} />
      <Rect x="70" y="84" width="10" height="4" rx="1" fill={C.red} />
      <Rect x="44" y="70" width="9" height="4" rx="1" fill={C.red} transform="rotate(20 48 72)" />
      {Sprig(28, 88, -20, 0.9)}
      {Specks([[52, 64], [62, 72], [78, 68], [90, 76], [70, 58]])}
      {Steam(54, 40, 18)}
      {Steam(74, 38, 20, true)}
    </>
  );
}

function Pizza() {
  return (
    <>
      <Circle cx="84" cy="66" r="50" fill={C.pink} />
      {/* Brett mit Griff */}
      <Path d="M126 42 L154 20 Q158 18 159 22 L134 48" {...L()} fill="#F6E7C8" />
      <Circle cx="80" cy="62" r="50" {...L()} fill="#F6E7C8" />
      {/* Pizza */}
      <Circle cx="80" cy="62" r="42" {...L()} fill="#F2D49B" />
      <Circle cx="80" cy="62" r="35" fill={C.red} />
      <Circle cx="80" cy="62" r="35" {...L(1)} />
      {/* Käseflecken */}
      <Path d="M58 48 Q66 42 72 48 Q70 56 62 56 Q54 54 58 48 Z M88 70 Q96 64 102 70 Q100 78 92 78 Q84 76 88 70 Z M66 76 Q72 72 78 78 Q74 84 68 82 Z M92 42 Q98 40 102 46 Q98 52 92 50 Z" fill={CREAM} />
      {/* Stücke geschnitten */}
      <Path d="M80 20 L80 104 M38 62 L122 62 M50 32 L110 92 M110 32 L50 92" {...L(1)} />
      {/* Basilikum und Oliven */}
      {Leaf(64, 64, -30, 1.1, '#8FB36B')}
      {Leaf(96, 56, 140, 1.1, '#8FB36B')}
      {Leaf(84, 86, -80, 1, '#8FB36B')}
      <Circle cx="74" cy="40" r="3" {...L(1.2)} fill={C.ink} />
      <Circle cx="108" cy="72" r="3" {...L(1.2)} fill={C.ink} />
      <Circle cx="54" cy="70" r="3" {...L(1.2)} fill={C.ink} />
      {/* Röstblasen am Rand */}
      <Circle cx="46" cy="44" r="2.4" fill={SHADE} />
      <Circle cx="118" cy="56" r="2" fill={SHADE} />
      <Circle cx="98" cy="98" r="2.4" fill={SHADE} />
    </>
  );
}


function Fritters() {
  // Zucchini- oder Kartoffelpuffer auf dem Teller, mit Klecks Schmand und Dill
  const patty = (x: number, y: number, rx: number, ry: number, key: string) => (
    <G key={key}>
      <Path d={`M${x - rx} ${y} Q${x - rx} ${y - ry * 1.05} ${x - rx * 0.2} ${y - ry} Q${x + rx * 0.9} ${y - ry * 1.08} ${x + rx} ${y - ry * 0.1} Q${x + rx * 1.02} ${y + ry * 0.9} ${x + rx * 0.1} ${y + ry} Q${x - rx * 1.04} ${y + ry * 0.96} ${x - rx} ${y} Z`} {...L(1.4)} fill="#F2D49B" />
      {/* geraspelte Fäden */}
      <Path d={`M${x - rx * 0.6} ${y - ry * 0.2} q4 -3 8 0 M${x - rx * 0.1} ${y + ry * 0.35} q4 -3 8 0 M${x + rx * 0.3} ${y - ry * 0.45} q4 -3 8 0 M${x - rx * 0.55} ${y + ry * 0.45} q3 -2 6 1`} {...L(1)} />
      <Path d={`M${x + rx * 0.1} ${y - ry * 0.1} q3 -2.5 6 0 M${x - rx * 0.35} ${y - ry * 0.55} q3 -2 6 0`} stroke="#7E9A62" strokeWidth={1.1 * K} strokeLinecap="round" fill="none" />
      <Circle cx={x + rx * 0.62} cy={y + ry * 0.35} r={1.8} fill={SHADE} />
      <Circle cx={x - rx * 0.7} cy={y - ry * 0.4} r={1.5} fill={SHADE} />
    </G>
  );
  return (
    <>
      <Ellipse cx="82" cy="78" rx="64" ry="28" fill={C.pink} />
      <Ellipse cx="78" cy="74" rx="64" ry="28" {...L()} fill={C.bg} />
      <Ellipse cx="78" cy="73" rx="52" ry="21" {...L(1)} />
      {patty(52, 76, 22, 12, 'a')}
      {patty(102, 78, 21, 11.5, 'b')}
      {patty(78, 62, 23, 12.5, 'c')}
      {/* Schmand mit Dill */}
      <Path d="M68 56 Q66 47 76 48 Q82 42 88 49 Q96 50 92 57 Q84 61 76 60 Q68 61 68 56 Z" {...L(1.3)} fill={CREAM} />
      <Path d="M76 50 q3 -4 7 -2" stroke={C.ink} strokeWidth={0.9 * K} strokeLinecap="round" fill="none" />
      {Sprig(80, 50, -35, 0.75)}
      {/* Zitronenspalte */}
      <Path d="M118 58 Q132 56 136 66 L120 66 Z" {...L(1.3)} fill="#F7E08A" />
      <Path d="M122 64 L131 60 M124 65 L134 64" {...L(0.9)} />
      {Specks([[60, 70], [96, 72], [110, 80], [44, 80]])}
      {/* Gabel */}
      <Path d="M8 46 L34 66" {...L(1.6)} />
      <Path d="M6.2 48.4 l-7 -5.4 M8 46 l-7 -5.4 M9.8 43.6 l-7 -5.4" {...L(1)} />
    </>
  );
}

function Omelette() {
  // zusammengeklapptes Omelett auf dem Teller, mit Schnittlauch und Tomate
  return (
    <>
      <Ellipse cx="84" cy="76" rx="64" ry="30" fill={C.pink} />
      <Ellipse cx="80" cy="72" rx="64" ry="30" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="71" rx="52" ry="22" {...L(1)} />
      {/* Omelett als Halbmond */}
      <Path d="M30 74 Q34 46 80 44 Q126 46 128 72 Q80 84 30 74 Z" {...L()} fill="#F7E3A1" />
      <Path d="M30 74 Q80 84 128 72" {...L(1.2)} />
      <Path d="M38 70 Q80 78 120 68" stroke={SHADE} strokeWidth={1.4 * K} strokeLinecap="round" fill="none" opacity={0.7} />
      {/* angebräunte Stellen */}
      <Circle cx="58" cy="56" r="2.2" fill={SHADE} />
      <Circle cx="96" cy="54" r="1.8" fill={SHADE} />
      <Circle cx="112" cy="62" r="2" fill={SHADE} />
      {/* Füllung blitzt am Rand: Feta und Zucchini */}
      <Rect x="58" y="74" width="7" height="6" rx="1.4" transform="rotate(-10 61 77)" {...L(1.1)} fill={CREAM} />
      <Circle cx="86" cy="78" r="3.6" fill="#E9F0D8" />
      <Circle cx="86" cy="78" r="3.6" {...L(1)} />
      {/* Schnittlauchröllchen */}
      {[[50, 52], [66, 50], [78, 56], [92, 48], [104, 58], [70, 62], [86, 62]].map(([x, y], i) => (
        <Path key={i} d={`M${x} ${y} l2.6 -1.6`} stroke="#6E8B4E" strokeWidth={1.8 * K} strokeLinecap="round" />
      ))}
      {TomatoHalf(118, 82, 6)}
      {TomatoHalf(104, 88, 5)}
      {Steam(70, 36, 14)}
      {Steam(92, 34, 14, true)}
      {/* Gabel */}
      <Path d="M150 98 L148 58" {...L(1.6)} />
      <Path d="M145 60 l0 -10 M148 59 l0 -10 M151 60 l0 -10" {...L(1)} />
    </>
  );
}

/** Neue Zeichnungen (Puffer, Omelett, Jahreszeiten) warten auf Frederiks Okay. */
export const APPROVED_ART = false;

const KINDS: Record<DishKind, () => JSX.Element> = {
  pfanne: Pan,
  nudeln: Noodles,
  schale: RiceBowl,
  topf: Pot,
  fladen: Flatbread,
  salat: Salad,
  brot: Toast,
  ofen: Bake,
  pfannkuchen: Pancakes,
  suppe: Soup,
  curry: Curry,
  fruehstueck: Breakfast,
  fisch: Fish,
  haehnchen: Chicken,
  wrap: Wrap,
  dip: Dip,
  kartoffel: Potatoes,
  pizza: Pizza,
  // neue Zeichnungen erst nach Freigabe zeigen (APPROVED_ART); bis dahin die verwandten alten
  puffer: APPROVED_ART ? Fritters : Potatoes,
  omelett: APPROVED_ART ? Omelette : Pan,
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
    <Svg width={width} height={height} viewBox="0 0 160 120">
      {withStroke(width, 170, Art)}
    </Svg>
  );
}
