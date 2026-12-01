import type { JSX } from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { L, Leaf, R, Steam, Tomato, TomatoHalf, withStroke } from './DishArt';
import type { CuisineKey } from './recipes';
import { C } from './theme';

/** Kleines Kochbuch-Ornament unter großen Überschriften: zwei Haarlinien mit Herz. */
export function Flourish({ color = C.red }: { color?: string }) {
  return (
    <Svg width={120} height={14} viewBox="0 0 120 14" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M8 7.5 H50 M70 7.5 H112" stroke={C.ink} strokeWidth={0.9} strokeLinecap="round" />
      <Circle cx="5" cy="7.5" r="1.1" fill={C.ink} />
      <Circle cx="115" cy="7.5" r="1.1" fill={C.ink} />
      <Path d="M60 12.4 C54.6 8.6 54.6 3.2 57.6 3.2 Q59.4 3.2 60 5.2 Q60.6 3.2 62.4 3.2 C65.4 3.2 65.4 8.6 60 12.4 Z" fill={color} />
    </Svg>
  );
}

// Kleine Vignetten (viewBox 64 x 48) für die Küchen- und Zeitauswahl, im selben Stil wie die Gerichte.
const CREAM = '#FFFDF5';

const V: Record<string, () => JSX.Element> = {
  // Überrasch mich: Teller mit Glitzer
  alle: () => (
    <>
      <Ellipse cx="34" cy="34" rx="22" ry="9" fill={C.pink} />
      <Ellipse cx="32" cy="32" rx="22" ry="9" {...L()} fill={C.bg} />
      <Ellipse cx="32" cy="31" rx="13" ry="4.5" {...L(1)} />
      <Path d="M32 6 L33.5 12 L39 13.5 L33.5 15 L32 21 L30.5 15 L25 13.5 L30.5 12 Z" fill={C.red} />
      <Path d="M48 10 L49 13 L52 14 L49 15 L48 18 L47 15 L44 14 L47 13 Z" fill={C.red} />
      <Path d="M16 14 L17 16 L19 17 L17 18 L16 20 L15 18 L13 17 L15 16 Z" {...L(1)} />
    </>
  ),
  // Asiatisch: Schale mit Stäbchen
  asiatisch: () => (
    <>
      <Path d="M12 24 Q32 21 52 24 Q50 40 32 42 Q14 40 12 24 Z" fill={C.pink} transform="translate(3 3)" />
      <Path d="M12 24 Q32 21 52 24 Q50 40 32 42 Q14 40 12 24 Z" {...L()} fill={C.bg} />
      <Path d="M14 24 Q20 14 30 17 Q40 12 50 24" {...L()} fill={CREAM} />
      <Path d="M18 32 q3 -3 6 0 t6 0 t6 0 t6 0" {...R(1.3)} />
      <Path d="M8 18 L58 8 M8 21 L58 12" {...L(1.3)} />
    </>
  ),
  // Italienisch: Tomate, Basilikum und eine Nudelgabel
  italienisch: () => (
    <>
      <Ellipse cx="34" cy="40" rx="22" ry="5" fill={C.pink} />
      {Tomato(24, 30, 9)}
      {Leaf(34, 34, -30, 1.2, '#E9F0D8')}
      <Path d="M44 40 L58 6" {...L()} />
      <Path d="M40 30 Q36 22 44 20 Q52 20 50 28 Q46 34 40 32 Q38 28 44 26" {...L(1.2)} fill={CREAM} />
    </>
  ),
  // Mediterran: Zitrone mit Olivenzweig
  mediterran: () => (
    <>
      <Ellipse cx="26" cy="30" rx="14" ry="10" fill={C.pink} transform="translate(3 3)" />
      <Ellipse cx="26" cy="30" rx="14" ry="10" {...L()} fill="#F7E08A" />
      <Path d="M12 30 Q9 30 8 28 M40 30 Q43 30 44 28" {...L(1.2)} />
      <Path d="M38 10 Q48 20 60 22" {...L(1.2)} />
      {Leaf(42, 14, 40, 0.9, '#DCE8C6')}
      {Leaf(48, 18, -20, 0.9, '#DCE8C6')}
      <Ellipse cx="54" cy="28" rx="3.5" ry="2.6" fill={C.ink} />
      <Ellipse cx="46" cy="26" rx="3" ry="2.3" {...L(1.1)} fill="#8FB36B" />
    </>
  ),
  // Mexikanisch: Taco und Chili
  mexikanisch: () => (
    <>
      <Path d="M8 38 Q10 14 32 14 Q54 14 56 38 Z" fill={C.pink} transform="translate(3 3)" />
      <Path d="M10 36 Q14 24 22 22 Q30 18 38 22 Q48 22 54 36" stroke="#8FB36B" strokeWidth={4} strokeLinecap="round" fill="none" />
      <Path d="M14 36 Q20 28 32 28 Q44 28 50 36" {...R(3)} />
      <Path d="M8 38 Q10 14 32 14 Q54 14 56 38 Z" {...L()} fill="none" />
      <Path d="M44 8 Q56 6 60 16 Q56 12 46 12 Z" {...L(1.2)} fill={C.red} />
      <Path d="M44 8 q-3 -2 -4 -5" {...L(1.2)} />
    </>
  ),
  // Indisch: Curry-Töpfchen mit Gewürzen
  indisch: () => (
    <>
      <Path d="M14 22 Q32 18 50 22 Q48 40 32 42 Q16 40 14 22 Z" fill={C.pink} transform="translate(3 3)" />
      <Path d="M14 22 Q32 18 50 22 Q48 40 32 42 Q16 40 14 22 Z" {...L()} fill={C.bg} />
      <Ellipse cx="32" cy="22" rx="18" ry="4" fill="#E8A33D" />
      <Ellipse cx="32" cy="22" rx="18" ry="4" {...L()} />
      <Path d="M14 26 Q8 26 8 30 M50 26 Q56 26 56 30" {...L(1.2)} />
      {Steam(26, 16, 12)}
      {Steam(36, 15, 12, true)}
      <Path d="M46 12 L49 8 L52 12 L49 16 Z" {...L(1)} fill={C.red} />
    </>
  ),
  // Hausmannskost: Brezel
  deutsch: () => (
    <>
      <Path d="M32 40 Q14 42 12 28 Q12 14 24 14 Q32 16 32 26 Q32 16 40 14 Q52 14 52 28 Q50 42 32 40 Z" fill={C.pink} transform="translate(3 3)" />
      <Path d="M32 26 Q32 16 24 14 Q12 14 12 28 Q14 42 30 40 M32 26 Q32 16 40 14 Q52 14 52 28 Q50 42 34 40 M24 38 Q32 26 40 38" {...L(3)} stroke="#B9783B" />
      <Path d="M32 26 Q32 16 24 14 Q12 14 12 28 Q14 42 30 40 M32 26 Q32 16 40 14 Q52 14 52 28 Q50 42 34 40 M24 38 Q32 26 40 38" {...L()} />
      <Circle cx="20" cy="24" r="1" fill={C.paper} />
      <Circle cx="44" cy="22" r="1" fill={C.paper} />
      <Circle cx="38" cy="32" r="1" fill={C.paper} />
    </>
  ),
  // Orientalisch: Tajine
  orientalisch: () => (
    <>
      <Ellipse cx="34" cy="40" rx="24" ry="5" fill={C.pink} />
      <Ellipse cx="32" cy="38" rx="24" ry="5" {...L()} fill={C.bg} />
      <Path d="M12 36 Q20 30 26 18 Q30 8 32 6 Q34 8 38 18 Q44 30 52 36 Z" {...L()} fill={C.red} />
      <Path d="M18 32 Q32 28 46 32" stroke={C.paper} strokeWidth={1.4} fill="none" />
      <Circle cx="32" cy="5" r="2.4" {...L(1.2)} fill={C.bg} />
    </>
  ),
  // Zeiten
  zeit20: () => (
    <>
      <Ellipse cx="30" cy="34" rx="18" ry="8" fill={C.pink} />
      <Ellipse cx="28" cy="32" rx="18" ry="8" {...L()} fill={C.bg} />
      <Path d="M44 30 L60 24" {...L(1.8)} />
      {TomatoHalf(28, 31, 5)}
      <Path d="M40 4 L32 18 L38 18 L30 30 L46 14 L39 14 L46 4 Z" fill={C.red} />
      <Path d="M40 4 L32 18 L38 18 L30 30 L46 14 L39 14 L46 4 Z" {...L(1)} />
    </>
  ),
  zeit40: () => (
    <>
      <Path d="M14 22 L16 40 Q17 43 21 43 L43 43 Q47 43 48 40 L50 22 Z" fill={C.pink} transform="translate(3 2)" />
      <Path d="M14 22 L16 40 Q17 43 21 43 L43 43 Q47 43 48 40 L50 22" {...L()} fill={C.bg} />
      <Ellipse cx="32" cy="22" rx="18" ry="4" fill={C.red} />
      <Ellipse cx="32" cy="22" rx="18" ry="4" {...L()} />
      {Steam(26, 16, 10)}
      <Path d="M50 4 Q42 6 42 14 Q42 22 52 22 Q46 18 46 13 Q46 7 50 4 Z" {...L(1.2)} fill="#F7E08A" />
    </>
  ),
  zeit0: () => (
    <>
      <Path d="M10 22 L12 40 Q13 44 18 44 L46 44 Q51 44 52 40 L54 22 Z" fill={C.pink} transform="translate(3 2)" />
      <Path d="M10 22 L12 40 Q13 44 18 44 L46 44 Q51 44 52 40 L54 22" {...L()} fill={C.bg} />
      <Path d="M8 20 Q32 12 56 20" {...L()} fill={C.red} />
      <Circle cx="32" cy="13" r="2.4" {...L(1.2)} fill={C.bg} />
      {Steam(18, 14, 12, true)}
      {Steam(46, 14, 12)}
      <Circle cx="52" cy="8" r="6" {...L(1.2)} fill={C.bg} />
      <Path d="M52 4.5 L52 8 L54.5 9.5" {...L(1)} />
    </>
  ),
};

export function Vignette({ id, size = 64 }: { id: CuisineKey | 'zeit20' | 'zeit40' | 'zeit0'; size?: number }) {
  const draw = V[id] ?? V.alle;
  return (
    <Svg width={size} height={(size * 48) / 64} viewBox="0 0 64 48" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G>{withStroke(size, 64, draw)}</G>
    </Svg>
  );
}

