import { ATLAS, PLATE } from './cuttingArt';
import { ART, Cutting, VB } from './cuttingRig';
import { STILL } from './cuttingStill';
import { PuppetStage } from './PuppetStage.web';
import type { Picture } from './puppetGL';

export const CUTTING_RATIO = VB.w / VB.h;
const PICTURE: Picture = { plate: PLATE, atlas: ATLAS, art: ART, box: VB, still: STILL };

/** Ladebildschirm: Vicky schneidet Möhren, solange die Rezepte gesucht werden; der Haufen Scheiben wächst mit der Zeit. */
export function CuttingScene({ width }: { width: number }) {
  return <PuppetStage picture={PICTURE} make={() => new Cutting()} width={width} label="Zeichnung: Vicky steht am Tresen und schneidet Möhren in Scheiben" />;
}
