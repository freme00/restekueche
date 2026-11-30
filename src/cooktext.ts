// Reine Text-Helfer für den Kochmodus (ohne React Native, damit testbar)

export function minutesIn(t: string): number {
  const m = t.match(/(\d+)(?:\s*(?:-|–|bis)\s*(\d+))?\s*(?:Minuten|Minute|Min\.?)(?![a-zäöü])/i);
  if (!m) return 0;
  const n = Number(m[2] ?? m[1]);
  return n > 0 && n <= 180 ? n : 0;
}

export function mentions(step: string, ingredient: string): boolean {
  const t = step.toLowerCase();
  const words = ingredient
    .toLowerCase()
    .replace(/^(\d+[.,]?\d*\s*(g|kg|ml|l|el|tl|stück|stk\.?)?\s*)|^(eine?|halbe?|ein paar|etwas)\s+/g, '')
    .split(/[\s,/-]+/)
    .filter((w) => w.length >= 2);
  const tokens = t.split(/[^a-zäöüß]+/);
  return words.some((w) => (w.length <= 3 ? tokens.some((x) => x.startsWith(w)) : t.includes(w.slice(0, Math.max(4, w.length - 2)))));
}

// Koch-Verben, an denen man erkennt, wofür ein Wecker läuft
const VERBS = [
  'kochen', 'köcheln', 'garen', 'braten', 'backen', 'rösten', 'dünsten', 'schmoren', 'dämpfen', 'blanchieren', 'frittieren',
  'grillen', 'simmern', 'reduzieren', 'marinieren', 'quellen', 'ziehen', 'ruhen', 'stocken', 'abkühlen', 'gehen', 'karamellisieren',
  'brutzeln', 'schmelzen', 'auftauen', 'einweichen', 'abtropfen', 'rühren', 'pochieren', 'glasieren',
];
const BASICS = /^(wasser|salz|pfeffer|öl|olivenöl|zucker|mehl|butter|essig|brühe)$/i;
const verbIn = (word: string) => {
  const w = word.toLowerCase().replace(/[^a-zäöüß]/g, '');
  if (VERBS.find((v) => w === v || (w.endsWith(v) && w.length - v.length <= 5))) return w;
  // Befehlsform wie „Brat die Zwiebeln …“ oder „Koche …“ -> Grundform
  return (
    VERBS.find((v) => {
      const st = v.replace(/e?n$/, '');
      return st.length >= 4 && (w === st || w === st + 'e');
    }) ?? ''
  );
};

/** Kurzer Name für einen Wecker aus dem Schritt, z. B. „Eier stocken lassen“ oder „Nudeln kochen“. */
export function timerPurpose(step: string, ingredients: string[], no = 0): string {
  const fallback = no > 0 ? `Schritt ${no}` : 'Wecker';
  const re = /(\d+)(?:\s*(?:-|–|bis)\s*\d+)?\s*(?:Minuten|Minute|Min\.?)(?![a-zäöü])/i;
  const sentences = step.split(/(?<=[.!?;])\s+/);
  const si = Math.max(0, sentences.findIndex((x) => re.test(x)));
  const sentence = sentences[si] ?? step;
  const m = sentence.match(re);
  if (!m || m.index == null) return fallback;

  // 1. Was direkt nach der Zeit steht ("8 Minuten stocken lassen")
  let words = sentence
    .slice(m.index + m[0].length)
    .split(/[,.;:!?()]|\s(?:und|bis|dabei|danach|dann|oder)\s/)[0]
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words[0] === 'lang') words = words.slice(1);
  let verb = '';
  const vi = words.findIndex((w) => verbIn(w));
  if (vi >= 0) {
    const tail = words.slice(vi);
    verb = (tail.length > 3 ? tail.slice(-2) : vi > 0 && words.length <= 3 ? words : tail).join(' ');
  } else {
    // 2. Sonst ein Koch-Verb aus dem Satz oder dem Schritt davor ("zum Kochen" -> kochen)
    const pool = [sentence, ...sentences.slice(0, si).reverse(), ...sentences.slice(si + 1)];
    for (const part of pool) {
      const hit = part.split(/\s+/).map(verbIn).find(Boolean);
      if (hit) {
        verb = hit;
        break;
      }
    }
  }
  if (!verb) return fallback;

  // Zutat: was vor der Zeit im Satz steht, sonst in den Sätzen davor; Grundzutaten wie Wasser oder Salz nur zur Not
  const lead = sentence.slice(0, m.index);
  const earlier = sentences.slice(0, si).join(' ');
  const real = (txt: string) => ingredients.find((i) => !BASICS.test(cleanIngredient(i)) && mentions(txt, i));
  const ing = real(lead) ?? real(earlier) ?? ingredients.find((i) => mentions(lead, i));
  const name = ing ? cleanIngredient(ing) : '';
  const inVerb = name && verb.toLowerCase().includes(name.toLowerCase());
  const label = (name && !inVerb ? `${name} ${verb}` : verb).trim();
  const out = label.charAt(0).toUpperCase() + label.slice(1);
  return out.length > 30 ? out.slice(0, 29).trimEnd() + '…' : out;
}

function cleanIngredient(x: string): string {
  return x
    .replace(/^(\d+[.,]?\d*\s*(g|kg|ml|l|el|tl|stück|stk\.?|dose|dosen|bund|prise|handvoll)?\s*)/i, '')
    .replace(/^(eine?|einen|halbe?|halber|ein paar|etwas|wenig|reste?|rest)\s+/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .split(/,/)[0]
    .trim();
}
