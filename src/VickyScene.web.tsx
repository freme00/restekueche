import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Svg from 'react-native-svg';
import { reduceMotion } from './motion';
import { PLATE } from './vickyArt';
import { loadAtlas, painter, type Painter } from './vickyGL';
import { Mesh, VB, Vicky } from './vickyRig';
import { type Season, SeasonDeco, seasonOf } from './Season';
import { APPROVED_ART } from './DishArt';

export const VICKY_RATIO = VB.w / VB.h;
const FILL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as const;

/**
 * Vicky am Tresen: atmet, blinzelt, schaut sich um, liest im Kochbuch, trinkt Tee, denkt an etwas Schönes
 * (Herz in der Gedankenwolke) und bewegt beim Sprechen den Mund zum Text der Sprechblase (says).
 * Unten liegt das Grundbild, darüber malt vickyGL die bewegliche Figur (vickyRig).
 */
export function VickyScene({ width, talking = false, says = '', season = APPROVED_ART ? seasonOf() : null }: { width: number; talking?: boolean; says?: string; season?: Season | null }) {
  const height = width / VICKY_RATIO;
  const root = useRef<any>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const vicky = useRef<Vicky | null>(null);
  const redraw = useRef(true);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    vicky.current?.talk(talking ? says || 'so…' : null);
  }, [talking, says]);
  useEffect(() => {
    redraw.current = true;
  }, [width]);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let alive = true, raf = 0, last = 0, drawn = 0, seen = true, p: Painter | null = null;
    let v = (vicky.current = new Vicky());
    const m = new Mesh();
    // nur zeichnen, solange das Bild zu sehen ist (spart Akku, während unten getippt wird)
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((e) => { seen = e[e.length - 1]?.isIntersecting ?? true; });
    if (io && root.current instanceof Element) io.observe(root.current);
    const frame = (now: number) => {
      if (!alive || !p) return;
      raf = requestAnimationFrame(frame);
      if (!seen || document.hidden) { last = now; return; }
      // „Bewegung reduzieren“: Standbild, kann auch später ein- oder ausgeschaltet werden
      const still = reduceMotion();
      if (still !== v.still) { v = vicky.current = new Vicky(); v.still = still; redraw.current = true; }
      if (still && !redraw.current) { last = now; return; }
      // in Ruhe reichen 30 Bilder pro Sekunde, bei Bewegung bis zu 60
      if (!redraw.current && now - drawn < (v.busy ? 15 : 31)) return;
      v.tick(last ? (now - last) / 1000 : 0);
      last = drawn = now; redraw.current = false;
      const k = Math.min(3, window.devicePixelRatio || 1), w = Math.round(c.clientWidth * k), h = Math.round(c.clientHeight * k);
      if (w && h && (c.width !== w || c.height !== h)) { c.width = w; c.height = h; }
      v.draw(m); p.paint(m);
      setShown(true);
    };
    loadAtlas().then((im) => {
      if (!alive) return;
      p = painter(c, im, () => { redraw.current = true; });
      raf = requestAnimationFrame(frame);
    }, () => alive && setShown(true));
    return () => { alive = false; cancelAnimationFrame(raf); io?.disconnect(); p?.free(); vicky.current = null; };
  }, []);

  return (
    <View
      ref={root}
      style={[{ width, height }, { opacity: shown ? 1 : 0, transitionProperty: 'opacity', transitionDuration: '260ms' } as any]}
      accessibilityLabel="Zeichnung: Vicky mit Haarknoten steht am Tresen unter einem rosa Rundbogen, liest im Kochbuch, trinkt ab und zu Tee und denkt an etwas Schönes"
    >
      <img src={PLATE} alt="" draggable={false} style={FILL} />
      {!!season && (
        <Svg width={width} height={height} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} style={{ position: 'absolute' }} pointerEvents="none">
          <SeasonDeco season={season} />
        </Svg>
      )}
      <canvas ref={cv} aria-hidden style={FILL} />
    </View>
  );
}
