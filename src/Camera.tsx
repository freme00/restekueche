import { createElement, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Modal, Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { canSeePhotos, readFridgePhoto } from './claude';
import { FadeIn, Hov, PopIn } from './motion';
import { normalize } from './recipes';
import { BTN, C, F, HAIRLINE } from './theme';

// Kühlschrank-Foto: Vicky fotografiert den Kühlschrank (oder wählt ein Bild),
// Claude erkennt die Lebensmittel, sie hakt ab, was stimmt, und alles landet im Körbchen.

export function CameraIcon({ size = 22, color = C.red }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3 8.5 Q3 7 4.5 7 L7.5 7 L9 4.8 L15 4.8 L16.5 7 L19.5 7 Q21 7 21 8.5 L21 17.5 Q21 19 19.5 19 L4.5 19 Q3 19 3 17.5 Z" fill="none" stroke={color} strokeWidth={1.7} strokeLinejoin="round" />
      <Circle cx="12" cy="12.8" r="3.6" fill="none" stroke={color} strokeWidth={1.7} />
      <Rect x="17" y="9" width="1.6" height="1.4" rx="0.5" fill={color} />
    </Svg>
  );
}

/** Bild verkleinern (lange Seite höchstens 1280 px), damit es schnell hochgeht. */
async function shrink(file: Blob): Promise<{ blob: Blob; url: string }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => {
      const i = new window.Image();
      i.onload = () => ok(i);
      i.onerror = no;
      i.src = url;
    });
    const k = Math.min(1, 1280 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
    return { blob: blob ?? file, url };
  } catch {
    return { blob: file, url };
  }
}

type Phase = { kind: 'idle' } | { kind: 'busy'; url: string } | { kind: 'done'; url: string; items: string[] } | { kind: 'error'; url?: string; text: string };

/**
 * Kamera-Knopf neben dem „+“ und das Blatt mit dem, was erkannt wurde.
 * Erscheint nur, wo die Ansicht Fotos an Claude schicken darf (im Artefakt).
 */
export function FridgeCamera({ pantry, onAdd }: { pantry: string[]; onAdd: (items: string[]) => void }) {
  const [ok, setOk] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const input = useRef<HTMLInputElement | null>(null);
  const run = useRef(0);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    // die Artefakt-Laufzeit meldet sich erst nach dem ersten Zeichnen
    const t = setTimeout(() => canSeePhotos().then((x) => alive && setOk(x)), 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, []);
  if (!ok) return null;
  const inBasket = new Set(pantry.map(normalize));

  async function onFile(file: File | undefined) {
    if (!file) return;
    const id = ++run.current;
    const { blob, url } = await shrink(file);
    setPhase({ kind: 'busy', url });
    try {
      const items = await readFridgePhoto(blob);
      if (id !== run.current) return;
      if (!items.length) return setPhase({ kind: 'error', url, text: 'Auf dem Foto habe ich leider nichts zum Kochen entdeckt. Vielleicht etwas näher ran?' });
      setPicked(new Set(items.map((x, i) => (inBasket.has(normalize(x)) ? -1 : i)).filter((i) => i >= 0)));
      setPhase({ kind: 'done', url, items });
    } catch (e: any) {
      if (id !== run.current) return;
      setPhase({ kind: 'error', url, text: e?.kind === 'auth' ? 'Für das Foto braucht die Ideen-Fee deine Erlaubnis. Versuch es noch einmal und tipp auf „Erlauben“.' : 'Das Foto konnte gerade nicht gelesen werden. Versuch es gleich noch einmal.' });
    }
  }
  const close = () => {
    run.current++;
    if ('url' in phase && phase.url) URL.revokeObjectURL(phase.url);
    setPhase({ kind: 'idle' });
  };

  return (
    <>
      <Hov
        style={st.camBtn}
        onPress={() => input.current?.click()}
        hoverStyle={{ backgroundColor: C.pink }}
        accessibilityRole="button"
        accessibilityLabel="Kühlschrank fotografieren und Reste erkennen"
      >
        <CameraIcon />
      </Hov>
      {createElement('input', {
        ref: input,
        type: 'file',
        accept: 'image/*',
        style: { display: 'none' },
        onChange: (e: any) => {
          onFile(e.target.files?.[0]);
          e.target.value = '';
        },
      })}
      <Modal visible={phase.kind !== 'idle'} transparent animationType="fade" onRequestClose={close}>
        <View style={st.dim}>
          <FadeIn dy={16} style={st.sheet}>
            <Text style={st.kicker}>Ein Blick in den Kühlschrank</Text>
            {'url' in phase && !!phase.url && <Image source={{ uri: phase.url }} style={st.photo} resizeMode="cover" accessibilityLabel="Dein Foto" />}
            {phase.kind === 'busy' && (
              <View style={{ alignItems: 'center', gap: 10, paddingVertical: 18 }}>
                <ActivityIndicator color={C.red} />
                <Text style={st.say}>Ich schaue mal, was da so liegt …</Text>
              </View>
            )}
            {phase.kind === 'error' && <Text style={[st.say, { paddingVertical: 14 }]}>{phase.text}</Text>}
            {phase.kind === 'done' && (
              <>
                <Text style={st.title}>DAS HABE ICH ENTDECKT</Text>
                <Text style={st.hint}>Tipp an, was nicht stimmt. Mengen kannst du danach im Körbchen anpassen.</Text>
                <View style={st.chips}>
                  {phase.items.map((x, i) => {
                    const there = inBasket.has(normalize(x));
                    const on = picked.has(i);
                    return (
                      <PopIn key={x + i}>
                        <Hov
                          disabled={there}
                          onPress={() => setPicked((p) => {
                            const n = new Set(p);
                            if (n.has(i)) n.delete(i);
                            else n.add(i);
                            return n;
                          })}
                          style={[st.chip, on && st.chipOn, there && { opacity: 0.5 }]}
                          hoverStyle={{ borderColor: C.red }}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: on, disabled: there }}
                        >
                          <Text style={[st.chipText, on && { color: C.ink }]}>
                            {on ? '✓ ' : ''}
                            {x}
                            {there ? ' · schon drin' : ''}
                          </Text>
                        </Hov>
                      </PopIn>
                    );
                  })}
                </View>
              </>
            )}
            <View style={st.foot}>
              <Hov onPress={close} hitSlop={8} hoverStyle={{ opacity: 0.6 }} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={st.link}>{phase.kind === 'done' ? 'Abbrechen' : 'Schließen'}</Text>
              </Hov>
              {phase.kind === 'error' && (
                <Hov onPress={() => input.current?.click()} style={[BTN.box, st.btn]} hoverStyle={BTN.hover}>
                  <Text style={st.btnText}>Neues Foto</Text>
                </Hov>
              )}
              {phase.kind === 'done' && (
                <Hov
                  disabled={!picked.size}
                  onPress={() => {
                    onAdd(phase.items.filter((_, i) => picked.has(i)));
                    close();
                  }}
                  style={[BTN.box, st.btn, !picked.size && BTN.off]}
                  hoverStyle={picked.size ? BTN.hover : undefined}
                >
                  <Text style={[st.btnText, !picked.size && { color: C.red }]}>In mein Körbchen{picked.size ? ` (${picked.size})` : ''}</Text>
                </Hov>
              )}
            </View>
          </FadeIn>
        </View>
      </Modal>
    </>
  );
}

const st = StyleSheet.create({
  camBtn: { width: 48, height: 48, borderRadius: 999, borderWidth: 1, borderColor: C.red, alignItems: 'center', justifyContent: 'center', alignSelf: 'center' },
  dim: { flex: 1, backgroundColor: 'rgba(31,27,23,0.35)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  sheet: { width: '100%', maxWidth: 520, maxHeight: '92%', backgroundColor: C.bg, borderRadius: 4, padding: 22, borderWidth: HAIRLINE, borderColor: C.line },
  kicker: { fontFamily: F.semibold, fontSize: 11, letterSpacing: 2.5, textTransform: 'uppercase', color: C.red, textAlign: 'center' },
  photo: { width: '100%', height: 170, borderRadius: 3, marginTop: 12, backgroundColor: C.sand },
  title: { fontFamily: F.display, fontSize: 30, lineHeight: 32, color: C.red, textAlign: 'center', marginTop: 14, paddingTop: 4 },
  hint: { fontFamily: F.italic, fontSize: 14, color: C.mut, textAlign: 'center', marginTop: 4 },
  say: { fontFamily: F.italic, fontSize: 16, lineHeight: 22, color: C.ink, textAlign: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 14 },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, minHeight: 42, justifyContent: 'center' },
  chipOn: { backgroundColor: C.pink, borderColor: C.pink },
  chipText: { fontFamily: F.body, fontSize: 15, color: C.mut },
  foot: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 20, gap: 12 },
  btn: { minHeight: 48, paddingHorizontal: 20 },
  link: { fontFamily: F.italic, fontSize: 15, color: C.red, textDecorationLine: 'underline' },
  btnText: { fontFamily: F.display, fontSize: 20, letterSpacing: 1.5, color: C.paper },
});
