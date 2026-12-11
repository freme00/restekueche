import { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Defs, Ellipse, G, Image as SvgImage, Path, RadialGradient, Stop } from 'react-native-svg';
import { reduceMotion } from './motion';
import { CLOUD, HANDMUG, HEAD, PLATE } from './vickyArt';
import { type Season, SeasonDeco, seasonOf } from './Season';
import { APPROVED_ART } from './DishArt';

// Startseite: Vicky am Tresen (nach ihrem Bild). Das Bild ist in Ebenen zerlegt:
// Grundbild, Kopf, Gedankenwolke, Hand mit Becher. Die Ärmel des Trinkarms sind gezeichnet,
// damit sich der Arm beim Trinken beugen kann. Alle Koordinaten in Pixeln des Originalbilds.
const VB = { x: 25, y: 165, w: 1155, h: 707 };
export const VICKY_RATIO = VB.w / VB.h;

const INK = '#2a211c';
const SLEEVE = '#f6f3ec';
const SLEEVE_SHADE = '#dcdcd4';
const LID = '#cd9d7c';
const SHOULDER: Pt = [598, 570];
const WRIST0: Pt = [517, 695]; // Handgelenk der Hand mit Becher im Bild
const RIM: Pt = [55, -15]; // Becherrand relativ zum Handgelenk
const HEAD_PIVOT: Pt = [672, 500];
type Pt = [number, number];

// Trinkbewegung: Schlüsselposen (Anteil, Ellbogen x/y, Handgelenk x/y, Kippwinkel).
// Am Ende liegt der Becherrand an den Lippen; das Handgelenk wird daraus berechnet.
const LIPS: Pt = [636, 452]; // Becher seitlich am Mund, wie im Referenz-GIF
const SIP_KEYS: number[][] = [
  [0, 553, 630, 517, 695, 0],
  [0.45, 546, 636, 545, 585, 5],
  [1, 548, 640, NaN, NaN, 12],
];
{
  const last = SIP_KEYS[2];
  const r = (last[5] * Math.PI) / 180;
  last[3] = LIPS[0] - (RIM[0] * Math.cos(r) - RIM[1] * Math.sin(r));
  last[4] = LIPS[1] - (RIM[0] * Math.sin(r) + RIM[1] * Math.cos(r));
}
function sipPose(s: number) {
  const K = SIP_KEYS;
  let i = 0;
  while (i < K.length - 2 && s > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], a0 = K[Math.max(0, i - 1)], b1 = K[Math.min(K.length - 1, i + 2)];
  const t = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0])));
  const cr = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
  const v = [1, 2, 3, 4, 5].map((j) => cr(a0[j], a[j], b[j], b1[j]));
  return { E: [v[0], v[1]] as Pt, W: [v[2], v[3]] as Pt, th: v[4] };
}

// Ärmelstück als Viereck von A nach B, Breite wa → wb
function seg(A: Pt, B: Pt, wa: number, wb: number) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return `M${A[0] + (nx * wa) / 2} ${A[1] + (ny * wa) / 2} L${B[0] + (nx * wb) / 2} ${B[1] + (ny * wb) / 2} L${B[0] - (nx * wb) / 2} ${B[1] - (ny * wb) / 2} L${A[0] - (nx * wa) / 2} ${A[1] - (ny * wa) / 2} Z`;
}
const circ = (P: Pt, r: number) => `M${P[0] - r} ${P[1]} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
// grauer Schatten an der Innenseite des Ärmels
function shade(A: Pt, B: Pt, wa: number, wb: number) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  const p = (P: Pt, w: number, f: number) => `${P[0] - (nx * w * f) / 2} ${P[1] - (ny * w * f) / 2}`;
  return `M${p(A, wa, 0.92)} L${p(B, wb, 0.92)} L${p(B, wb, 0.55)} L${p(A, wa, 0.55)} Z`;
}
// Bündchenfalte kurz vor dem Handgelenk
function cuff(A: Pt, B: Pt, wb: number) {
  const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
  const d = Math.min(14, l * 0.3), c = [B[0] - ux * d, B[1] - uy * d], w = wb * 0.36;
  return `M${c[0] + nx * w} ${c[1] + ny * w} Q${c[0] + ux * 4} ${c[1] + uy * 4} ${c[0] - nx * w} ${c[1] - ny * w}`;
}

// Stellen der Gedankenwolke: Versatz zum Bild und ob gespiegelt (rechts vom Kopf)
const CLOUD_SPOTS: [number, number, boolean][] = [
  [0, 0, false],
  [-10, -24, false],
  [4, 16, false],
  [0, -6, true],
  [-6, 18, true],
];

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

type Tween = { from: number; to: number; start: number; dur: number; fn: (t: number) => number };
type Anim = { sip: number; blink: number; cloud: number; talk: number; steam: number };

/** Vicky am Tresen: trinkt ab und zu einen Schluck, blinzelt, denkt an etwas Schönes (Herz in der Gedankenwolke). */
export function VickyScene({ width, talking = false, season = APPROVED_ART ? seasonOf() : null }: { width: number; talking?: boolean; season?: Season | null }) {
  const height = width / VICKY_RATIO;
  const [a, setA] = useState<Anim>({ sip: 0, blink: 0, cloud: 0, talk: 0, steam: 0 });
  const [spot, setSpot] = useState(0);
  const tw = useRef<Partial<Record<keyof Anim, Tween>>>({});
  const vals = useRef<Anim>({ sip: 0, blink: 0, cloud: 0, talk: 0, steam: 0 });
  const go = (k: keyof Anim, to: number, dur: number, fn = ease) => {
    tw.current[k] = { from: vals.current[k], to, start: Date.now(), dur, fn };
  };
  const goRef = useRef(go);
  goRef.current = go;
  // nur zeichnen, solange das Bild zu sehen ist (spart Akku, während unten getippt wird)
  const rootRef = useRef<any>(null);
  const visible = useRef(true);
  useEffect(() => {
    const el = rootRef.current;
    if (Platform.OS !== 'web' || typeof IntersectionObserver === 'undefined' || !el || typeof el.getBoundingClientRect !== 'function') return;
    const io = new IntersectionObserver((entries) => {
      visible.current = entries[entries.length - 1]?.isIntersecting ?? true;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    goRef.current('talk', talking ? 1 : 0, talking ? 320 : 450);
  }, [talking]);

  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later = (ms: number, f: () => void) => timers.push(setTimeout(() => alive && f(), ms));
    // Ablauf wie früher: kurze Pause, Herz in der Wolke; jede zweite bis dritte Runde ein Schluck Tee
    let sinceSip = 0;
    const cycle = () => {
      // „Bewegung reduzieren“ kann auch später eingeschaltet werden: dann ruht das Bild und schaut ab und zu wieder nach
      if (reduceMotion()) return void later(4000, cycle);
      let t = 1800 + Math.random() * 1500;
      later(t, () => {
        setSpot((i) => (i + 1 + Math.floor(Math.random() * (CLOUD_SPOTS.length - 1))) % CLOUD_SPOTS.length);
        go('cloud', 1, 750, easeOut);
      });
      later(t + 750, () => go('cloud', 2, 2400, (x) => x));
      later(t + 3150, () => { vals.current.cloud = 0; delete tw.current.cloud; });
      t += 3150;
      sinceSip += 1;
      if (sinceSip >= 2 && Math.random() < 0.55 + sinceSip * 0.1) {
        sinceSip = 0;
        t += 500 + Math.random() * 900;
        later(t, () => go('sip', 1, 1500));
        t += 1500 + 1000 + Math.random() * 600;
        later(t, () => go('sip', 0, 1600));
        t += 1600 + 400;
      }
      later(t, cycle);
    };
    const blink = () => {
      later(2200 + Math.random() * 3800, () => {
        if (reduceMotion()) return blink();
        vals.current.blink = 1;
        later(130, () => { vals.current.blink = 0; });
        if (Math.random() < 0.2) later(300, () => { vals.current.blink = 1; later(120, () => { vals.current.blink = 0; }); });
        blink();
      });
    };
    const go = (k: keyof Anim, to: number, dur: number, fn = ease) => goRef.current(k, to, dur, fn);
    cycle();
    blink();
    // Bildfolge: nur neu zeichnen, wenn sich etwas bewegt (Dampf ruhig mit ~20 Bildern pro Sekunde)
    let raf = 0;
    let lastDraw = 0;
    let shown = '';
    const tick = () => {
      if (!alive) return;
      if (!visible.current || (typeof document !== 'undefined' && document.hidden)) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const still = reduceMotion();
      const now = Date.now();
      const v = vals.current;
      let moving = false;
      for (const k of Object.keys(tw.current) as (keyof Anim)[]) {
        const x = tw.current[k]!;
        const p = Math.min(1, (now - x.start) / x.dur);
        v[k] = x.from + (x.to - x.from) * x.fn(p);
        if (p >= 1) delete tw.current[k];
        else moving = true;
      }
      v.steam = still ? 0 : (now % 4000) / 4000;
      const key = `${v.sip.toFixed(3)}|${v.blink}|${v.cloud.toFixed(3)}|${v.talk.toFixed(3)}`;
      // Dampf steigt nur, solange der Becher steht: dann reichen ~20 Bilder pro Sekunde
      if (key !== shown || moving || (!still && v.sip < 0.15 && now - lastDraw > 50)) {
        shown = key;
        lastDraw = now;
        setA({ ...v });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
    };
  }, []);

  const { E, W, th } = sipPose(a.sip);
  const headRot = -4 * Math.sin((Math.PI / 2) * a.sip) ** 2 + 2.5 * a.talk;
  const headDy = -2 * a.sip - 1.5 * a.talk;
  const eyesClosed = a.blink > 0.5 || a.sip > 0.86;
  const upper = seg(SHOULDER, E, 40, 34) + circ(E, 17);
  const cap = circ(SHOULDER, 19);
  const fore = seg(E, W, 34, 30) + circ(E, 17);
  const c = a.cloud;
  const cloudOp = (c <= 0 ? 0 : c < 1 ? Math.min(1, c / 0.6) : Math.max(0, 2 - c)) * (1 - a.talk);
  const cloudY = c < 1 ? 6 * (1 - c) : -24 * (c - 1);
  const cloudS = c < 1 ? 0.75 + 0.25 * c : 1 - 0.06 * (c - 1);
  const [cdx, cdy, mirror] = CLOUD_SPOTS[spot];
  const ccx = 600 + cdx, ccy = 432 + cdy + cloudY; // Wolke wächst aus der Ecke zum Kopf hin
  const cloudTf = `translate(${ccx} ${ccy}) scale(${cloudS}) translate(${-600} ${-432})`;
  const steamOp = Math.max(0, 1 - a.sip * 3);
  const sw = Math.sin(a.steam * Math.PI * 2) * 2.5;

  return (
    <View
      ref={rootRef}
      style={{ width, height }}
      accessibilityLabel="Zeichnung: Vicky mit Haarknoten steht am Tresen unter einem rosa Rundbogen, trinkt ab und zu aus ihrem Herzbecher und denkt an etwas Schönes"
    >
      <Svg width={width} height={height} viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`} pointerEvents="none">
        <Defs>
          <RadialGradient id="vLid" cx="50%" cy="50%" r="50%">
            <Stop offset="0.7" stopColor={LID} stopOpacity={1} />
            <Stop offset="1" stopColor={LID} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <SvgImage href={PLATE} x={VB.x} y={VB.y} width={VB.w} height={VB.h} preserveAspectRatio="none" />
        {!!season && <SeasonDeco season={season} />}
        {cloudOp > 0.01 && (
          <G opacity={cloudOp} transform={mirror ? `translate(${2 * 682} 0) scale(-1 1)` : undefined}>
            <G transform={cloudTf}>
              <SvgImage href={CLOUD} x={442} y={384} width={162} height={100} preserveAspectRatio="none" />
            </G>
          </G>
        )}
        <G transform={`translate(0 ${headDy}) rotate(${headRot} ${HEAD_PIVOT[0]} ${HEAD_PIVOT[1]})`}>
          <SvgImage href={HEAD} x={594} y={255} width={166} height={250} preserveAspectRatio="none" />
          {eyesClosed && (
            <G>
              <Ellipse cx={651} cy={402} rx={16} ry={10} fill="url(#vLid)" />
              <Ellipse cx={704.5} cy={406} rx={18} ry={10.5} fill="url(#vLid)" />
              <Path d="M638 401 Q651 410 664 403" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
              <Path d="M690 405 Q704 414 719 406" stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            </G>
          )}
        </G>
        {/* Trinkarm: erst die Umrisse, dann die Flächen darüber (so verschmelzen Ober- und Unterarm) */}
        <Path d={upper} fill={INK} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <Path d={fore} fill={INK} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <Path d={upper} fill={SLEEVE} />
        {/* Schulter: rund, nur außen mit Linie */}
        <Path d={cap} fill={SLEEVE} />
        <Path d={`M${SHOULDER[0] + 4} ${SHOULDER[1] - 19.6} A20 20 0 0 0 ${SHOULDER[0] - 20} ${SHOULDER[1] + 2}`} stroke={INK} strokeWidth={2.6} fill="none" strokeLinecap="round" />
        <Path d={fore} fill={SLEEVE} />
        <Path d={shade(SHOULDER, E, 40, 34)} fill={SLEEVE_SHADE} />
        <Path d={shade(E, W, 34, 30)} fill={SLEEVE_SHADE} />
        <Path d={cuff(E, W, 30)} stroke="#c9c8c0" strokeWidth={2.2} fill="none" strokeLinecap="round" />
        <G transform={`translate(${W[0]} ${W[1]}) rotate(${th}) translate(${-WRIST0[0]} ${-WRIST0[1]})`}>
          <SvgImage href={HANDMUG} x={489} y={678} width={123} height={100} preserveAspectRatio="none" />
          {steamOp > 0.01 && (
            <G opacity={steamOp} stroke="#b8b2aa" strokeWidth={3} fill="none" strokeLinecap="round">
              <Path d={`M562 668 c${-7 + sw} -9 ${7 + sw} -15 0 -25 c${-7 - sw} -9 ${6 - sw} -14 0 -22`} />
              <Path d={`M586 664 c${-6 - sw} -8 ${6 - sw} -13 0 -21 c${-6 + sw} -8 ${5 + sw} -12 0 -18`} />
            </G>
          )}
        </G>
      </Svg>
    </View>
  );
}
