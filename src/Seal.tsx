import Svg, { Circle, Path, Text as SvgText, TextPath, Defs } from 'react-native-svg';
import { C, F } from './theme';

/** Runder Stempel "Vicky's Resteküche · mit Liebe gekocht" als kleines Siegel. */
export function Seal({ size = 64, color = C.red }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" accessibilityLabel="Siegel: Vicky’s Resteküche, mit Liebe gekocht">
      <Defs>
        <Path id="sealRing" d="M100 100 m-72 0 a72 72 0 1 1 144 0 a72 72 0 1 1 -144 0" />
      </Defs>
      <Circle cx="100" cy="100" r="96" fill="none" stroke={color} strokeWidth={3} />
      <Circle cx="100" cy="100" r="88" fill="none" stroke={color} strokeWidth={1.2} />
      <Circle cx="100" cy="100" r="54" fill="none" stroke={color} strokeWidth={1.2} />
      <SvgText fontFamily={F.display} fontSize={21} letterSpacing={5.5} fill={color}>
        <TextPath href="#sealRing" startOffset="0">
          RESTEKÜCHE · MIT LIEBE GEKOCHT ·
        </TextPath>
      </SvgText>
      <Path d="M100 76 C93.5 69.5 94.5 64 98.5 64 Q100 64 100 66.6 Q100 64 101.5 64 C105.5 64 106.5 69.5 100 76 Z" fill={color} />
      <SvgText x="100" y="114" textAnchor="middle" fontFamily={F.script} fontSize={40} fill={color}>
        Vicky’s
      </SvgText>
      <Path d="M80 128 L120 128" stroke={color} strokeWidth={1.2} />
    </Svg>
  );
}
