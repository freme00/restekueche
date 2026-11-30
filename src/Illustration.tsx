import Svg, { Circle, Ellipse, G, Line, Path } from 'react-native-svg';
import { C } from './theme';

// Eigene Strichzeichnungen im Stil "lockere schwarze Linie + versetzte rosa Fläche".
const line = { stroke: C.ink, strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

/** Große Kopf-Illustration: Pfanne mit Spiegelei, Schale mit Nudeln, Tomaten, Gabel und Brotkanten. */
export function HeroIllustration({ width = 340, height = 140 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 50 340 140" accessibilityLabel="Zeichnung: Pfanne, Nudeln und Tomaten">
      {/* rosa Schattenflächen, leicht versetzt */}
      <Ellipse cx="108" cy="122" rx="78" ry="44" fill={C.pink} />
      <Path d="M206 70 Q260 58 300 78 Q316 104 290 124 Q246 140 210 120 Q196 96 206 70 Z" fill={C.pink} />
      <Ellipse cx="236" cy="168" rx="34" ry="9" fill={C.pink} />

      {/* Pfanne mit Stiel */}
      <Ellipse cx="100" cy="112" rx="76" ry="44" {...line} fill={C.bg} />
      <Ellipse cx="100" cy="112" rx="64" ry="35" {...line} />
      <Path d="M172 98 L236 70 Q242 68 244 73 Q245 78 240 80 L176 106" {...line} fill={C.bg} />
      {/* Spiegelei */}
      <Path d="M66 108 Q60 92 80 90 Q92 80 106 90 Q124 88 122 104 Q130 118 112 124 Q98 134 84 126 Q62 126 66 108 Z" {...line} fill="#FFFDF5" />
      <Circle cx="96" cy="106" r="11" fill={C.red} />
      <Circle cx="96" cy="106" r="11" {...line} />
      <Path d="M91 101 Q94 98 98 99" stroke="#FFFDF5" strokeWidth={1.6} strokeLinecap="round" fill="none" />
      {/* Kräuter */}
      <Path d="M130 100 Q136 94 142 98 Q136 104 130 100 Z" {...line} />
      <Path d="M126 124 Q132 118 138 122 Q132 128 126 124 Z" {...line} />

      {/* Schale mit Nudeln */}
      <Path d="M202 64 Q256 54 298 74 Q314 100 288 120 Q246 136 208 116 Q194 92 202 64 Z" {...line} fill={C.bg} />
      <Path d="M212 78 Q230 70 248 78 Q266 86 284 80" {...line} />
      <Path d="M210 88 Q232 80 252 90 Q270 98 290 90" {...line} />
      <Path d="M214 98 Q234 92 254 100 Q272 108 286 100" {...line} />
      <Path d="M222 108 Q240 104 258 110 Q270 114 278 110" {...line} />
      <Path d="M238 74 Q244 66 252 72" stroke={C.red} strokeWidth={2.4} strokeLinecap="round" fill="none" />

      {/* Tomaten */}
      <G>
        <Circle cx="218" cy="156" r="14" fill={C.red} />
        <Circle cx="218" cy="156" r="14" {...line} />
        <Path d="M212 143 L218 147 L224 143 M218 147 L218 140" {...line} />
        <Circle cx="248" cy="160" r="11" fill={C.red} />
        <Circle cx="248" cy="160" r="11" {...line} />
        <Path d="M243 150 L248 153 L253 150" {...line} />
      </G>

      {/* Gabel */}
      <Line x1="20" y1="182" x2="58" y2="160" {...line} />
      <Path d="M58 160 L72 150 M56 157 L70 146 M60 163 L74 154 M54 154 L64 148" {...line} />

      {/* Brotkanten */}
      <Path d="M290 150 Q300 136 316 142 Q328 150 322 164 L300 172 Q286 166 290 150 Z" {...line} fill={C.bg} />
      <Path d="M296 152 Q304 144 314 148" {...line} />
    </Svg>
  );
}

/** Kleine Zeichnung für leere Zustände: ein leerer Teller mit Besteck. */
export function PlateIllustration({ width = 120, height = 70 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 70" accessibilityLabel="Zeichnung: leerer Teller">
      <Ellipse cx="64" cy="40" rx="38" ry="20" fill={C.pink} />
      <Ellipse cx="60" cy="36" rx="38" ry="20" {...line} fill={C.bg} />
      <Ellipse cx="60" cy="36" rx="26" ry="12" {...line} />
      <Path d="M56 34 Q60 30 64 34" stroke={C.red} strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Line x1="8" y1="58" x2="16" y2="14" {...line} />
      <Line x1="112" y1="58" x2="106" y2="14" {...line} />
      <Path d="M104 14 Q102 24 107 30" {...line} />
    </Svg>
  );
}
