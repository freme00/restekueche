import { useEffect, useRef } from 'react';
import Svg from 'react-native-svg';
import { PuppetStage } from './PuppetStage.web';
import type { Picture } from './puppetGL';
import { ATLAS, PLATE } from './vickyArt';
import { ART, VB, Vicky } from './vickyRig';
import { type Season, SeasonDeco, seasonOf } from './Season';
import { APPROVED_ART } from './DishArt';

export const VICKY_RATIO = VB.w / VB.h;
const PICTURE: Picture = { plate: PLATE, atlas: ATLAS, art: ART, box: VB };

/**
 * Vicky am Tresen: atmet, blinzelt, schaut sich um, liest im Kochbuch, trinkt Tee, denkt an etwas Schönes
 * (Herz in der Gedankenwolke) und bewegt beim Sprechen den Mund zum Text der Sprechblase (says).
 */
export function VickyScene({ width, talking = false, says = '', season = APPROVED_ART ? seasonOf() : null }: { width: number; talking?: boolean; says?: string; season?: Season | null }) {
  const vicky = useRef<Vicky | null>(null);
  useEffect(() => {
    vicky.current?.talk(talking ? says || 'so…' : null);
  }, [talking, says]);

  return (
    <PuppetStage
      picture={PICTURE}
      make={() => new Vicky()}
      puppet={vicky}
      width={width}
      label="Zeichnung: Vicky mit Haarknoten steht am Tresen unter einem rosa Rundbogen, liest im Kochbuch, trinkt ab und zu Tee und denkt an etwas Schönes"
    >
      {!!season && (
        <Svg width={width} height={width / VICKY_RATIO} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} style={{ position: 'absolute' }} pointerEvents="none">
          <SeasonDeco season={season} />
        </Svg>
      )}
    </PuppetStage>
  );
}
