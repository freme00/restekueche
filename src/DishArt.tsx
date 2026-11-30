import Svg, { Circle, Ellipse, G, Line, Path, Rect } from 'react-native-svg';
import type { DishKind } from './recipes';
import { C } from './theme';

// Eigene Strichzeichnungen im Stil "lockere schwarze Linie + versetzte rosa Fläche + rote Akzente".
// viewBox 160 x 120, die rosa Fläche liegt leicht nach rechts unten versetzt.
const ln = { stroke: C.ink, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
const red = { stroke: C.red, strokeWidth: 2.4, strokeLinecap: 'round' as const, fill: 'none' };

function Tomato({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={C.red} />
      <Circle cx={x} cy={y} r={r} {...ln} />
      <Path d={`M${x - 3} ${y - r + 1} L${x} ${y - r + 3} L${x + 3} ${y - r + 1}`} {...ln} />
    </G>
  );
}

function Herb({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) {
  return <Path d={`M${x} ${y} q6 -6 12 -2 q-6 6 -12 2 z`} {...ln} transform={`rotate(${rot} ${x} ${y})`} />;
}

function Pan() {
  return (
    <>
      <Ellipse cx="74" cy="70" rx="56" ry="32" fill={C.pink} />
      <Ellipse cx="68" cy="64" rx="56" ry="32" {...ln} fill={C.bg} />
      <Ellipse cx="68" cy="64" rx="46" ry="25" {...ln} />
      <Path d="M122 54 L152 40 Q156 39 157 43 Q157 46 153 48 L124 62" {...ln} fill={C.bg} />
      <Path d="M44 60 Q40 48 54 48 Q62 40 72 48 Q86 46 84 58 Q90 68 78 72 Q68 80 58 74 Q42 74 44 60 Z" {...ln} fill="#FFFDF5" />
      <Circle cx="64" cy="60" r="8" fill={C.red} />
      <Circle cx="64" cy="60" r="8" {...ln} />
      <Herb x={88} y={70} rot={-20} />
      <Herb x={36} y={72} rot={20} />
    </>
  );
}

function Noodles() {
  return (
    <>
      <Path d="M24 50 Q80 34 140 50 Q142 96 86 104 Q30 100 24 50 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M24 50 Q80 34 140 50 Q142 96 86 104 Q30 100 24 50 Z" {...ln} fill={C.bg} />
      <Path d="M34 56 Q56 48 78 56 Q100 64 128 54" {...ln} />
      <Path d="M32 66 Q58 58 80 66 Q104 74 132 64" {...ln} />
      <Path d="M38 76 Q60 70 82 78 Q106 84 126 76" {...ln} />
      <Path d="M50 88 Q70 82 90 90 Q104 94 116 88" {...ln} />
      <Path d="M70 46 Q76 38 84 44" {...red} />
      <Path d="M100 50 Q106 42 112 48" {...red} />
      {/* Stäbchen */}
      <Line x1="96" y1="30" x2="150" y2="8" {...ln} />
      <Line x1="102" y1="36" x2="154" y2="18" {...ln} />
    </>
  );
}

function RiceBowl() {
  return (
    <>
      <Path d="M22 56 Q80 50 138 56 Q132 104 80 106 Q28 104 22 56 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M22 56 Q80 50 138 56 Q132 104 80 106 Q28 104 22 56 Z" {...ln} fill={C.bg} />
      <Path d="M26 56 Q40 32 64 38 Q80 26 98 36 Q122 30 134 56" {...ln} fill="#FFFDF5" />
      {[38, 50, 62, 74, 86, 98, 110, 122].map((x, i) => (
        <Path key={x} d={`M${x} ${48 - (i % 3) * 4} q3 -2 6 0`} {...ln} />
      ))}
      <Ellipse cx="80" cy="44" rx="9" ry="6" fill={C.red} />
      <Ellipse cx="80" cy="44" rx="9" ry="6" {...ln} />
      <Herb x={100} y={40} rot={-30} />
      <Line x1="64" y1="80" x2="96" y2="80" stroke={C.ink} strokeWidth={1} strokeDasharray="3 4" />
    </>
  );
}

function Pot() {
  return (
    <>
      <Path d="M30 46 L36 98 Q38 106 46 106 L114 106 Q122 106 124 98 L130 46 Z" fill={C.pink} transform="translate(7 5)" />
      <Path d="M30 46 L36 98 Q38 106 46 106 L114 106 Q122 106 124 98 L130 46" {...ln} fill={C.bg} />
      <Ellipse cx="80" cy="46" rx="50" ry="9" {...ln} fill={C.red} />
      <Ellipse cx="80" cy="46" rx="50" ry="9" {...ln} />
      <Path d="M30 52 Q18 52 20 62" {...ln} />
      <Path d="M130 52 Q142 52 140 62" {...ln} />
      <Path d="M62 32 C56 24 68 20 62 8" {...ln} />
      <Path d="M80 30 C74 22 86 18 80 4" {...ln} />
      <Path d="M98 32 C92 24 104 20 98 8" {...ln} />
      <Line x1="104" y1="44" x2="150" y2="14" {...ln} />
      <Line x1="44" y1="78" x2="116" y2="78" stroke={C.ink} strokeWidth={1} strokeDasharray="3 4" />
    </>
  );
}

function Flatbread() {
  return (
    <>
      <Ellipse cx="86" cy="72" rx="66" ry="34" fill={C.pink} />
      <Ellipse cx="80" cy="66" rx="66" ry="34" {...ln} fill={C.bg} />
      {/* zwei Dreiecke */}
      <Path d="M36 74 L80 40 L92 82 Z" {...ln} fill="#FFFDF5" />
      <Path d="M86 84 L124 48 L134 86 Z" {...ln} fill="#FFFDF5" />
      <Path d="M48 72 Q62 66 84 76" {...red} />
      <Path d="M98 80 Q112 72 128 80" {...red} />
      <Circle cx="66" cy="62" r="2" fill={C.ink} />
      <Circle cx="112" cy="68" r="2" fill={C.ink} />
      <Herb x={30} y={58} rot={10} />
    </>
  );
}

function Salad() {
  return (
    <>
      <Path d="M20 54 Q80 48 140 54 Q136 100 80 104 Q24 100 20 54 Z" fill={C.pink} transform="translate(6 6)" />
      <Path d="M20 54 Q80 48 140 54 Q136 100 80 104 Q24 100 20 54 Z" {...ln} fill={C.bg} />
      <Path d="M30 54 Q34 36 50 42 Q54 26 70 36 Q80 22 92 34 Q108 26 112 42 Q128 38 130 54" {...ln} fill="#FFFDF5" />
      <Herb x={44} y={46} rot={-20} />
      <Herb x={96} y={40} rot={15} />
      <Tomato x={70} y={46} r={6} />
      <Tomato x={114} y={48} r={5} />
      <Path d="M56 50 a4 4 0 1 0 8 0" {...ln} />
      <Path d="M84 48 a4 4 0 1 0 8 0" {...ln} />
      <Line x1="140" y1="20" x2="104" y2="56" {...ln} />
    </>
  );
}

function Toast() {
  return (
    <>
      <Rect x="26" y="56" width="118" height="44" rx="10" fill={C.pink} />
      <Rect x="20" y="50" width="118" height="44" rx="10" {...ln} fill={C.bg} />
      <Path d="M30 72 Q34 50 56 52 Q76 50 76 70 Q74 84 54 84 Q32 84 30 72 Z" {...ln} fill="#FFFDF5" />
      <Path d="M82 72 Q86 50 108 52 Q128 50 128 70 Q126 84 106 84 Q84 84 82 72 Z" {...ln} fill="#FFFDF5" />
      <Tomato x={48} y={64} r={5} />
      <Tomato x={60} y={72} r={5} />
      <Tomato x={102} y={64} r={5} />
      <Tomato x={114} y={72} r={5} />
      <Herb x={36} y={60} rot={-10} />
      <Herb x={90} y={60} rot={-10} />
    </>
  );
}

function Bake() {
  return (
    <>
      <Rect x="22" y="44" width="124" height="60" rx="12" fill={C.pink} />
      <Rect x="16" y="38" width="124" height="60" rx="12" {...ln} fill={C.bg} />
      <Path d="M8 56 L16 56 M140 56 L148 56" {...ln} />
      <Rect x="26" y="48" width="104" height="40" rx="8" {...ln} />
      <Rect x="62" y="56" width="34" height="22" rx="3" {...ln} fill="#FFFDF5" />
      <Tomato x={42} y={64} r={7} />
      <Tomato x={112} y={70} r={7} />
      <Tomato x={48} y={80} r={5} />
      <Path d="M100 56 Q106 50 114 54" {...red} />
      <Herb x={70} y={52} rot={-15} />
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
  return (
    <Svg width={width} height={height} viewBox="0 0 160 120" accessibilityLabel={`Zeichnung: ${kind}`}>
      <Art />
    </Svg>
  );
}
