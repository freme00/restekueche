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
export const BTN = {
  box: { backgroundColor: C.red, borderRadius: 2, minHeight: 54, paddingHorizontal: 30, alignItems: 'center' as const, justifyContent: 'center' as const, shadowColor: '#EDA08F', shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0 },
  hover: { backgroundColor: '#B82E22', transform: [{ translateX: -1 }, { translateY: -1 }], shadowOffset: { width: 6, height: 6 } },
  off: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.red, shadowOpacity: 0 },
  frame: { position: 'absolute' as const, left: 4, top: 4, right: 4, bottom: 4, borderWidth: 1, borderColor: 'rgba(255,253,245,0.6)', borderRadius: 1 },
  text: { fontFamily: F.display, color: C.paper, fontSize: 22, lineHeight: 26, letterSpacing: 1.6, textTransform: 'uppercase' as const, paddingTop: 2 },
};
