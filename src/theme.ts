// Farbwelt angelehnt an zweifarbig illustrierte Kochbücher:
// warmes Creme, ein kräftiges Tomatenrot, Rosa als versetzte "Schatten"-Fläche, feine schwarze Linien.
export const C = {
  bg: '#F7F0DC', // Creme
  paper: '#FBF6E7', // helleres Papier für Eingabefelder
  red: '#D33A2C', // Titel und Akzente
  pink: '#F2B2A3', // Farbflächen hinter den Zeichnungen
  ink: '#1F1B17', // Linien und Text
  mut: '#6F655B',
  line: '#2B2620', // feine Linien
  blush: '#F4D6C8', // helles Rosa für Auswahl und Hover
  sand: '#EFE3C8', // Vorrat und leere Fortschrittsstriche
  shadow: '#EDA08F', // versetzter Schatten unter Knöpfen und Karten
  redDark: '#B82E22', // Rot beim Überfahren und Drücken
};

export const F = {
  display: 'InstrumentSerif_400Regular', // hohe, schmale Serifenschrift für Titel (in Versalien)
  displayItalic: 'InstrumentSerif_400Regular_Italic',
  script: 'GreatVibes_400Regular', // Schreibschrift nur fürs Logo
  body: 'Lora_400Regular',
  italic: 'Lora_400Regular_Italic',
  semibold: 'Lora_600SemiBold',
  bold: 'Lora_700Bold',
};

export const HAIRLINE = 1;

// Knöpfe im Kochbuch-Stil: rote Fläche, feine helle Innenlinie wie bei einem Etikett, versetzter rosa Schatten
// Knöpfe mit Hover-Verschiebung bekommen im Browser eine feste eigene Ebene (verhindert Flackern in Safari)
const WEB_LAYER: any = typeof document !== 'undefined' ? { willChange: 'transform' } : {};

export const BTN = {
  box: { backgroundColor: C.red, borderRadius: 2, minHeight: 54, paddingHorizontal: 30, alignItems: 'center' as const, justifyContent: 'center' as const, shadowColor: C.shadow, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, ...(WEB_LAYER as object) },
  hover: { backgroundColor: C.redDark, transform: [{ translateX: -1 }, { translateY: -1 }], shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 6, height: 6 } },
  // gedrückt (Touch): Taste rutscht in den rosa Schatten
  pressed: { backgroundColor: C.redDark, transform: [{ translateX: 3 }, { translateY: 3 }], shadowColor: C.shadow, shadowOpacity: 1, shadowRadius: 0, shadowOffset: { width: 1, height: 1 } },
  off: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.red, shadowOpacity: 0 },
  frame: { position: 'absolute' as const, left: 4, top: 4, right: 4, bottom: 4, borderWidth: 1, borderColor: 'rgba(255,253,245,0.6)', borderRadius: 1 },
  // Zweit-Knopf: nur Umriss, gleiche Höhe und Schrift wie der rote Knopf
  ghost: { minHeight: 54, paddingHorizontal: 22, borderRadius: 2, borderWidth: 1, borderColor: C.red, alignItems: 'center' as const, justifyContent: 'center' as const },
  ghostText: { fontFamily: F.display, color: C.red, fontSize: 20, lineHeight: 24, letterSpacing: 1.4, textTransform: 'uppercase' as const, paddingTop: 2 },
  text: { fontFamily: F.display, color: C.paper, fontSize: 22, lineHeight: 26, letterSpacing: 1.6, textTransform: 'uppercase' as const, paddingTop: 2 },
};
