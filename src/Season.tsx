import type { JSX } from 'react';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { C } from './theme';

// Kleiner Schmuck am rosa Rundbogen der Startseite, je nach Jahreszeit.
// Gezeichnet in den Pixel-Koordinaten von Vickys Bild (siehe VickyScene), im Strich der Gerichte-Zeichnungen.

export type Season = 'winter' | 'fruehling' | 'sommer' | 'herbst';

export function seasonOf(d = new Date()): Season {
  const m = d.getMonth(); // 0 = Januar
  if (m === 11 || m <= 1) return 'winter';
  if (m <= 4) return 'fruehling';
  if (m <= 7) return 'sommer';
  return 'herbst';
}

const INK = '#2a211c';
const GREEN = '#5E7A4F';
const CREAM = '#FFFDF5';
const W = 3.4; // Strichstärke im Bild

const line = (w = W, color = INK) => ({ stroke: color, strokeWidth: w, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' });

function Berry(x: number, y: number, r = 11) {
  return (
    <G key={`b${x}-${y}`}>
      <Circle cx={x} cy={y} r={r} fill={C.red} />
      <Circle cx={x} cy={y} r={r} {...line(2.6)} />
      <Path d={`M${x - r * 0.45} ${y - r * 0.25} q${r * 0.2} ${-r * 0.35} ${r * 0.55} ${-r * 0.35}`} {...line(2.4, CREAM)} />
    </G>
  );
}

/** Tannenzweig: Stiel mit kurzen Nadeln zu beiden Seiten. */
function Fir(x: number, y: number, rot: number, len: number) {
  const needles = [];
  const n = Math.round(len / 10);
  for (let i = 1; i <= n; i++) {
    const t = (i / n) * len;
    const l = 26 * (1 - (i / n) * 0.45);
    needles.push(<Path key={`u${i}`} d={`M${t} 0 l${l * 0.55} ${-l * 0.85}`} {...line(3, GREEN)} />);
    needles.push(<Path key={`d${i}`} d={`M${t} 0 l${l * 0.55} ${l * 0.85}`} {...line(3, GREEN)} />);
  }
  return (
    <G transform={`translate(${x} ${y}) rotate(${rot})`}>
      <Path d={`M0 0 Q${len * 0.5} -6 ${len} 0`} {...line(3, INK)} />
      {needles}
    </G>
  );
}

function Winter() {
  return (
    <G>
      {/* links am Bogen: zwei Tannenzweige über Kreuz mit roten Beeren */}
      {Fir(300, 330, -58, 150)}
      {Fir(312, 318, -20, 130)}
      {Fir(318, 330, -95, 105)}
      {Berry(318, 322)}
      {Berry(338, 336, 10)}
      {Berry(330, 304, 9)}
      {/* kleiner Stern über dem Scheitel */}
      <G transform="translate(872 214) scale(0.95)">
        <Path d="M0 -22 L6 -7 L22 -7 L9 3 L14 19 L0 9 L-14 19 L-9 3 L-22 -7 L-6 -7 Z" fill={C.bg} />
        <Path d="M0 -22 L6 -7 L22 -7 L9 3 L14 19 L0 9 L-14 19 L-9 3 L-22 -7 L-6 -7 Z" {...line(3, C.red)} />
      </G>
      {/* zwei Schneeflöckchen */}
      {[[930, 330], [250, 470]].map(([x, y]) => (
        <G key={`s${x}`} transform={`translate(${x} ${y})`}>
          <Path d="M0 -12 V12 M-10.4 -6 L10.4 6 M-10.4 6 L10.4 -6" {...line(2.4, INK)} />
        </G>
      ))}
    </G>
  );
}

function Blossom(x: number, y: number, s = 1) {
  const petals = [0, 72, 144, 216, 288].map((a) => {
    const r = (a * Math.PI) / 180;
    return <Circle key={a} cx={x + Math.cos(r) * 11 * s} cy={y + Math.sin(r) * 11 * s} r={9 * s} fill={C.pink} stroke={INK} strokeWidth={2.4} />;
  });
  return (
    <G key={`f${x}-${y}`}>
      {petals}
      <Circle cx={x} cy={y} r={5 * s} fill={C.red} />
    </G>
  );
}

function Leaf(x: number, y: number, rot: number, s: number, fill: string) {
  return (
    <G key={`l${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <Path d="M0 0 Q12 -14 28 -2 Q14 10 0 0 Z" fill={fill} stroke={INK} strokeWidth={2.6 / s} strokeLinejoin="round" />
      <Path d="M2 0 L22 -2" {...line(2 / s)} />
    </G>
  );
}

function Fruehling() {
  return (
    <G>
      {/* Blütenzweig schmiegt sich an den Bogen */}
      <Path d="M262 420 Q280 330 340 280 Q380 250 420 236" {...line(3.4)} />
      <Path d="M318 296 Q300 270 306 246" {...line(2.8)} />
      {Leaf(352, 270, -30, 1.1, '#DCE8C6')}
      {Leaf(286, 360, -80, 1, '#E9F0D8')}
      {Blossom(306, 244)}
      {Blossom(424, 236, 0.9)}
      {Blossom(272, 392, 0.85)}
      {Blossom(372, 262, 0.7)}
      {/* ein Blütenblatt schwebt herab */}
      <Ellipse cx={868} cy={300} rx={8} ry={5} transform="rotate(30 868 300)" fill={C.pink} stroke={INK} strokeWidth={2.2} />
    </G>
  );
}

function Strawberry(x: number, y: number, rot: number) {
  return (
    <G key={`e${x}`} transform={`translate(${x} ${y}) rotate(${rot})`}>
      <Path d="M-16 -4 Q-18 18 0 30 Q18 18 16 -4 Q0 -10 -16 -4 Z" fill={C.red} stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
      {[[-7, 4], [3, 2], [9, 10], [-3, 14], [5, 20], [-9, 12]].map(([a, b], i) => (
        <Ellipse key={i} cx={a} cy={b} rx={1.6} ry={2.4} fill="#F6D98A" />
      ))}
      <Path d="M-14 -6 L-6 -2 L-2 -12 L3 -3 L12 -10 L10 -2 L16 -6" fill="#DCE8C6" stroke={INK} strokeWidth={2.4} strokeLinejoin="round" />
    </G>
  );
}

function Sommer() {
  return (
    <G>
      <Path d="M270 400 Q300 320 360 278" {...line(3)} />
      <Path d="M318 320 Q330 340 324 362" {...line(2.6)} />
      <Path d="M344 290 Q366 300 372 322" {...line(2.6)} />
      {Leaf(296, 346, -70, 1.1, '#DCE8C6')}
      {Leaf(360, 280, -20, 1, '#E9F0D8')}
      <G transform="translate(324 378) scale(1.45) translate(-324 -378)">{Strawberry(324, 378, 8)}</G>
      <G transform="translate(372 336) scale(1.45) translate(-372 -336)">{Strawberry(372, 336, -10)}</G>
      {/* kleine Sonne rechts oben */}
      <G transform="translate(866 250)">
        <Circle cx={0} cy={0} r={13} {...line(2.8, C.red)} fill={C.bg} />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const r = (a * Math.PI) / 180;
          return <Path key={a} d={`M${Math.cos(r) * 20} ${Math.sin(r) * 20} L${Math.cos(r) * 28} ${Math.sin(r) * 28}`} {...line(2.6, C.red)} />;
        })}
      </G>
    </G>
  );
}

function Herbst() {
  return (
    <G>
      <Path d="M266 410 Q290 330 352 282" {...line(3)} />
      {Leaf(352, 282, -40, 1.5, '#E8A96B')}
      {Leaf(300, 330, -100, 1.35, C.red)}
      {Leaf(318, 312, 10, 1.2, '#F2D49B')}
      {Leaf(276, 380, -150, 1.2, '#E8A96B')}
      {/* Eichel */}
      <G transform="translate(330 352) rotate(-15)">
        <Ellipse cx={0} cy={10} rx={10} ry={13} fill="#D9A06A" stroke={INK} strokeWidth={2.6} />
        <Path d="M-13 2 Q0 -12 13 2 Q0 6 -13 2 Z" fill="#8C6A4A" stroke={INK} strokeWidth={2.6} strokeLinejoin="round" />
        <Path d="M0 -6 L2 -14" {...line(2.6)} />
      </G>
      {/* fallendes Blatt rechts */}
      {Leaf(860, 300, 40, 1, '#E8A96B')}
    </G>
  );
}

const ART: Record<Season, () => JSX.Element> = { winter: Winter, fruehling: Fruehling, sommer: Sommer, herbst: Herbst };

/** Schmuck für die Startseite; muss innerhalb der Svg von VickyScene stehen. */
export function SeasonDeco({ season }: { season: Season }) {
  const Art = ART[season];
  return <Art />;
}
