import Svg, { Ellipse, Line, Path } from 'react-native-svg';
import { C } from './theme';

/** Kleine einfarbige Strichzeichnung: Topf mit Dampf und Kochlöffel. */
export function Illustration({ width = 132, height = 96 }: { width?: number; height?: number }) {
  const stroke = { stroke: C.red, strokeWidth: 2.2, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <Svg width={width} height={height} viewBox="0 0 132 96" accessibilityLabel="Topf mit Dampf">
      {/* Dampf */}
      <Path d="M48 30 C42 22 54 18 48 8" {...stroke} />
      <Path d="M62 28 C56 20 68 16 62 4" {...stroke} />
      <Path d="M76 30 C70 22 82 18 76 8" {...stroke} />
      {/* Topf */}
      <Ellipse cx="62" cy="40" rx="36" ry="6" {...stroke} />
      <Path d="M26 40 L30 78 Q31 84 38 84 L86 84 Q93 84 94 78 L98 40" {...stroke} fill={C.paper} />
      <Path d="M26 46 Q16 46 18 54" {...stroke} />
      <Path d="M98 46 Q108 46 106 54" {...stroke} />
      <Line x1="34" y1="62" x2="90" y2="62" stroke={C.red} strokeWidth={1.2} strokeDasharray="3 4" />
      {/* Kochlöffel */}
      <Line x1="80" y1="38" x2="118" y2="6" {...stroke} />
      <Ellipse cx="122" cy="3" rx="5" ry="3" transform="rotate(-40 122 3)" {...stroke} fill={C.red} />
      {/* Tischkante */}
      <Line x1="4" y1="90" x2="128" y2="90" stroke={C.red} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}
