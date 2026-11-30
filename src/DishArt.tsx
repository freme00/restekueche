import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { DishKind } from './recipes';
import { C } from './theme';

// Eigene Strichzeichnungen im Stil "lockere schwarze Linie + versetzte rosa Fläche + rote Akzente".
// viewBox 160 x 120, die rosa Fläche liegt leicht nach rechts unten versetzt.
// Strichstärke wird pro Zeichnung so gesetzt, dass die Linie unabhängig von der Größe gleich dick aussieht.
let K = 1;
const lnBase = { stroke: C.ink, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const redBase = { stroke: C.red, strokeLinecap: 'round' as const, fill: 'none' };
const L = () => ({ ...lnBase, strokeWidth: 1.6 * K });
const R = () => ({ ...redBase, strokeWidth: 2.4 * K });

function Tomato({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={C.red} />
      <Circle cx={x} cy={y} r={r} {...L()} />
      <Path d={`M${x - 3} ${y - r + 1} L${x} ${y - r + 3} L${x + 3} ${y - r + 1}`} {...L()} />
    </G>
  );
}

function Herb({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return <Path d={`M${x} ${y} q6 -6 12 -2 q-6 6 -12 2 z`} {...L()} transform={`rotate(${rot} ${x} ${y})`} />;
}

function Pan() {
  return (
    <>
      <Ellipse cx="74" cy="70" rx="56" ry="32" fill={C.pink} />
      <Ellipse cx="68" cy="64" rx="56" ry="32" {...L()} fill={C.bg} />
      <Ellipse cx="68" cy="64" rx="46" ry="25" {...L()} />
      <Path d="M122 54 L152 40 Q156 39 157 43 Q157 46 153 48 L124 62" {...L()} fill={C.bg} />
      <Path d="M44 60 Q40 48 54 48 Q62 40 72 48 Q86 46 84 58 Q90 68 78 72 Q68 80 58 74 Q42 74 44 60 Z" {...L()} fill="#FFFDF5" />
      <Circle cx="64" cy="60" r="8" fill={C.red} />
      <Circle cx="64" cy="60" r="8" {...L()} />
      {Herb({ x: 88, y: 70, rot: -20 })}
      {Herb({ x: 36, y: 72, rot: 20 })}
    </>
  );
}

function Noodles() {
  return (
    <>
      <Path d="M24 50 Q80 34 140 50 Q142 96 86 104 Q30 100 24 50 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M24 50 Q80 34 140 50 Q142 96 86 104 Q30 100 24 50 Z" {...L()} fill={C.bg} />
      <Path d="M34 56 Q56 48 78 56 Q100 64 128 54" {...L()} />
      <Path d="M32 66 Q58 58 80 66 Q104 74 132 64" {...L()} />
      <Path d="M38 76 Q60 70 82 78 Q106 84 126 76" {...L()} />
      <Path d="M50 88 Q70 82 90 90 Q104 94 116 88" {...L()} />
      <Path d="M70 46 Q76 38 84 44" {...R()} />
      <Path d="M100 50 Q106 42 112 48" {...R()} />
      {/* Gabel mit aufgewickelten Nudeln */}
      <Line x1="112" y1="40" x2="148" y2="6" {...L()} />
      <Path d="M106 34 Q100 28 108 24 Q118 22 116 32 Q112 38 104 36" {...L()} />
      {Herb({ x: 42, y: 52, rot: -25 })}
    </>
  );
}

function RiceBowl() {
  return (
    <>
      <Path d="M22 56 Q80 50 138 56 Q132 104 80 106 Q28 104 22 56 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M22 56 Q80 50 138 56 Q132 104 80 106 Q28 104 22 56 Z" {...L()} fill={C.bg} />
      <Path d="M26 56 Q40 32 64 38 Q80 26 98 36 Q122 30 134 56" {...L()} fill="#FFFDF5" />
      {[38, 50, 62, 74, 86, 98, 110, 122].map((x, i) => (
        <Path key={x} d={`M${x} ${48 - (i % 3) * 4} q3 -2 6 0`} {...L()} />
      ))}
      <Ellipse cx="80" cy="44" rx="9" ry="6" fill={C.red} />
      <Ellipse cx="80" cy="44" rx="9" ry="6" {...L()} />
      {Herb({ x: 100, y: 40, rot: -30 })}
      <Line x1="64" y1="80" x2="96" y2="80" stroke={C.ink} strokeWidth={K} strokeDasharray="3 4" />
    </>
  );
}

function Pot() {
  return (
    <>
      <Path d="M30 46 L36 98 Q38 106 46 106 L114 106 Q122 106 124 98 L130 46 Z" fill={C.pink} transform="translate(7 5)" />
      <Path d="M30 46 L36 98 Q38 106 46 106 L114 106 Q122 106 124 98 L130 46" {...L()} fill={C.bg} />
      <Ellipse cx="80" cy="46" rx="50" ry="9" {...L()} fill={C.red} />
      <Ellipse cx="80" cy="46" rx="50" ry="9" {...L()} />
      <Path d="M30 52 Q18 52 20 62" {...L()} />
      <Path d="M130 52 Q142 52 140 62" {...L()} />
      <Path d="M62 32 C56 24 68 20 62 8" {...L()} />
      <Path d="M80 30 C74 22 86 18 80 4" {...L()} />
      <Path d="M98 32 C92 24 104 20 98 8" {...L()} />
      <Line x1="104" y1="44" x2="150" y2="14" {...L()} />
      <Line x1="44" y1="78" x2="116" y2="78" stroke={C.ink} strokeWidth={K} strokeDasharray="3 4" />
    </>
  );
}

function Flatbread() {
  return (
    <>
      <Ellipse cx="86" cy="72" rx="66" ry="34" fill={C.pink} />
      <Ellipse cx="80" cy="66" rx="66" ry="34" {...L()} fill={C.bg} />
      {/* zwei Dreiecke */}
      <Path d="M36 74 L80 40 L92 82 Z" {...L()} fill="#FFFDF5" />
      <Path d="M86 84 L124 48 L134 86 Z" {...L()} fill="#FFFDF5" />
      <Path d="M50 70 L84 72 M58 62 L82 66" {...R()} />
      <Path d="M100 80 L128 80 M108 70 L126 74" {...R()} />
      <Circle cx="70" cy="76" r="1.6" fill={C.ink} />
      <Circle cx="64" cy="70" r="1.6" fill={C.ink} />
      <Circle cx="116" cy="84" r="1.6" fill={C.ink} />
      {Herb({ x: 30, y: 58, rot: 10 })}
    </>
  );
}

function Salad() {
  return (
    <>
      <Path d="M20 54 Q80 48 140 54 Q136 100 80 104 Q24 100 20 54 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M20 54 Q80 48 140 54 Q136 100 80 104 Q24 100 20 54 Z" {...L()} fill={C.bg} />
      <Path d="M30 54 Q34 36 50 42 Q54 26 70 36 Q80 22 92 34 Q108 26 112 42 Q128 38 130 54" {...L()} fill="#FFFDF5" />
      {Herb({ x: 44, y: 46, rot: -20 })}
      {Herb({ x: 96, y: 40, rot: 15 })}
      {Tomato({ x: 70, y: 46, r: 6 })}
      {Tomato({ x: 114, y: 48, r: 5 })}
      <Circle cx="58" cy="48" r="3.5" fill={C.ink} />
      <Circle cx="88" cy="46" r="3.5" fill={C.ink} />
      <Line x1="140" y1="20" x2="104" y2="56" {...L()} />
    </>
  );
}

function Toast() {
  const slice = 'M0 0 Q0 -16 14 -16 Q22 -26 34 -20 Q48 -22 48 -6 Q48 4 44 6 L44 34 Q44 38 40 38 L6 38 Q2 38 2 34 L2 6 Q0 4 0 0 Z';
  return (
    <>
      <Ellipse cx="86" cy="98" rx="66" ry="12" fill={C.pink} />
      <Ellipse cx="80" cy="94" rx="66" ry="12" {...L()} fill={C.bg} />
      <G transform="translate(26 56) rotate(-6)">
        <Path d={slice} fill={C.pink} transform="translate(5 4)" />
        <Path d={slice} {...L()} fill="#FFFDF5" />
        <Path d="M8 14 Q16 10 24 16 Q32 22 40 16 L40 26 Q32 30 24 26 Q16 22 8 26 Z" fill={C.red} opacity={0.85} />
      </G>
      <G transform="translate(86 52) rotate(5)">
        <Path d={slice} fill={C.pink} transform="translate(5 4)" />
        <Path d={slice} {...L()} fill="#FFFDF5" />
        <Path d="M8 14 Q16 10 24 16 Q32 22 40 16 L40 26 Q32 30 24 26 Q16 22 8 26 Z" fill={C.red} opacity={0.85} />
      </G>
      {Herb({ x: 34, y: 66, rot: 20 })}
      {Herb({ x: 96, y: 62, rot: 20 })}
    </>
  );
}

function Bake() {
  return (
    <>
      <Path d="M22 58 L30 98 Q32 104 40 104 L120 104 Q128 104 130 98 L138 58 Z" fill={C.pink} transform="translate(7 5)" />
      <Path d="M22 58 L30 98 Q32 104 40 104 L120 104 Q128 104 130 98 L138 58 Z" {...L()} fill={C.bg} />
      <Path d="M22 58 Q14 58 12 66 M138 58 Q146 58 148 66" {...L()} />
      {/* goldene Kruste */}
      <Path d="M24 58 Q34 46 44 54 Q54 42 66 52 Q78 40 90 52 Q102 42 112 52 Q124 44 136 58 Z" {...L()} fill="#FFFDF5" />
      <Path d="M40 64 Q46 60 52 64 M76 62 Q82 58 88 62 M108 64 Q114 60 120 64" {...L()} />
      {Tomato({ x: 60, y: 52, r: 6 })}
      {Tomato({ x: 100, y: 50, r: 6 })}
      {Herb({ x: 78, y: 46, rot: -15 })}
      {/* Hitze */}
      <Path d="M56 30 C52 24 60 20 56 12" {...R()} />
      <Path d="M80 28 C76 22 84 18 80 8" {...R()} />
      <Path d="M104 30 C100 24 108 20 104 12" {...R()} />
      <Line x1="44" y1="84" x2="116" y2="84" stroke={C.ink} strokeWidth={K} strokeDasharray="3 4" />
    </>
  );
}

const KINDS: Record<DishKind, () => React.JSX.Element> = {
  pfanne: Pan,
  nudeln: Noodles,
  schale: RiceBowl,
  topf: Pot,
  fladen: Flatbread,
  salat: Salad,
  brot: Toast,
  ofen: Bake,
};

export function DishArt({ kind, width = 160, height = 120 }: { kind: DishKind; width?: number; height?: number }) {
  const Art = KINDS[kind] ?? RiceBowl;
  // Linien sollen in jeder Größe etwa gleich dick aussehen (Bezug: Kachel mit 170 px Breite)
  K = Math.max(0.6, Math.min(1.3, 170 / width));
  const content = Art();
  K = 1;
  return (
    <Svg width={width} height={height} viewBox="0 0 160 120" accessibilityLabel={`Zeichnung: ${kind}`}>
      {content}
    </Svg>
  );
}
