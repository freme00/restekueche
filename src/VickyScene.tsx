import { Image, View } from 'react-native';
import Svg from 'react-native-svg';
import { VB } from './vickyRig';
import { STILL } from './vickyStill';
import { type Season, SeasonDeco, seasonOf } from './Season';
import { APPROVED_ART } from './DishArt';

export const VICKY_RATIO = VB.w / VB.h;

/** Vicky am Tresen. In der iPhone-App ohne Browser als Standbild; bewegt ist sie im Web (VickyScene.web.tsx). */
export function VickyScene({ width, season = APPROVED_ART ? seasonOf() : null }: { width: number; talking?: boolean; says?: string; season?: Season | null }) {
  const height = width / VICKY_RATIO;
  return (
    <View style={{ width, height }} accessibilityLabel="Zeichnung: Vicky mit Haarknoten steht mit einer Tasse Tee am Tresen unter einem rosa Rundbogen und denkt an etwas Schönes, vor ihr ein Kochbuch">
      <Image source={{ uri: STILL }} style={{ width, height }} />
      {!!season && (
        <Svg width={width} height={height} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} style={{ position: 'absolute' }} pointerEvents="none">
          <SeasonDeco season={season} />
        </Svg>
      )}
    </View>
  );
}
