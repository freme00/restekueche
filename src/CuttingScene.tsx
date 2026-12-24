import { Image } from 'react-native';
import { VB } from './cuttingRig';
import { STILL } from './cuttingStill';

export const CUTTING_RATIO = VB.w / VB.h;

/** Ladebildschirm. In der iPhone-App ohne Browser als Standbild; bewegt ist er im Web (CuttingScene.web.tsx). */
export function CuttingScene({ width }: { width: number }) {
  return <Image source={{ uri: STILL }} style={{ width, height: width / CUTTING_RATIO }} accessibilityLabel="Zeichnung: Vicky steht am Tresen und schneidet Möhren in Scheiben" />;
}
