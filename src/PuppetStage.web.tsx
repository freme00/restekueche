import { type MutableRefObject, type ReactNode, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { reduceMotion } from './motion';
import { Mesh, type Puppet } from './puppet';
import { loadAtlas, painter, type Painter, type Picture } from './puppetGL';

const FILL = { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', userSelect: 'none', WebkitTouchCallout: 'none' } as const;

/**
 * Bühne für eine bewegte Zeichnung: Unten liegt das Grundbild, darüber malt puppetGL die Figur.
 * make baut die Figur (die Regie steht in ihrer Klasse), puppet zeigt nach außen auf sie, children liegen dazwischen.
 */
export function PuppetStage<T extends Puppet>({ picture, make, puppet, width, label, children }: { picture: Picture; make: () => T; puppet?: MutableRefObject<T | null>; width: number; label: string; children?: ReactNode }) {
  const height = (width * picture.box.h) / picture.box.w;
  const root = useRef<any>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const redraw = useRef(true);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    redraw.current = true;
  }, [width]);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    let alive = true, raf = 0, last = 0, drawn = 0, seen = true, p: Painter | null = null, v = make();
    const tell = (x: T | null) => { if (puppet) puppet.current = x; };
    tell(v);
    const m = new Mesh(picture.art);
    // nur zeichnen, solange das Bild zu sehen ist (spart Akku, während unten getippt wird)
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((e) => { seen = e[e.length - 1]?.isIntersecting ?? true; });
    if (io && root.current instanceof Element) io.observe(root.current);
    const frame = (now: number) => {
      if (!alive || !p) return;
      raf = requestAnimationFrame(frame);
      if (!seen || document.hidden) { last = now; return; }
      // „Bewegung reduzieren“: Standbild, kann auch später ein- oder ausgeschaltet werden
      const still = reduceMotion();
      if (still !== v.still) { v = make(); v.still = still; tell(v); redraw.current = true; }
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
    loadAtlas(picture.atlas).then((im) => {
      if (!alive) return;
      p = painter(c, im, picture, () => { redraw.current = true; });
      raf = requestAnimationFrame(frame);
    }, () => alive && setShown(true));
    return () => { alive = false; cancelAnimationFrame(raf); io?.disconnect(); p?.free(); tell(null); };
  }, []);

  return (
    <View ref={root} style={[{ width, height }, { opacity: shown ? 1 : 0, transitionProperty: 'opacity', transitionDuration: '260ms' } as any]} accessibilityLabel={label}>
      <img src={picture.plate} alt="" draggable={false} style={FILL} />
      {children}
      <canvas ref={cv} aria-hidden style={FILL} />
    </View>
  );
}
