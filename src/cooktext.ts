// Reine Text-Helfer für den Kochmodus (ohne React Native, damit testbar)

const TIME = /(\d+(?:[.,]\d+)?)(?:\s*(?:-|–|bis)\s*(\d+(?:[.,]\d+)?))?\s*(Minuten|Minute|Min\.?|Stunden|Stunde|Std\.?)(?![a-zäöü])|(?:eine[rn]?\s+)?(halben?|dreiviertel|viertel)\s?stunde|eine[rn]?\s+stunde/gi;

/** Alle Zeitangaben eines Texts in Minuten, mit ihrer Stelle im Text. */
function times(t: string): { mins: number; index: number; length: number }[] {
  const out: { mins: number; index: number; length: number }[] = [];
  for (const m of t.matchAll(TIME)) {
    let mins: number;
    if (m[1]) {
      const n = Number((m[2] ?? m[1]).replace(',', '.'));
      mins = /^(st)/i.test(m[3]) ? n * 60 : n;
    } else if (m[4]) mins = /^halb/i.test(m[4]) ? 30 : /^drei/i.test(m[4]) ? 45 : 15;
    else mins = 60;
    mins = Math.ceil(mins);
    if (mins > 0 && mins <= 180) out.push({ mins, index: m.index ?? 0, length: m[0].length });
  }
  return out;
}

/** Die Zeit, für die sich ein Wecker lohnt: bei mehreren Angaben in einem Schritt die längste. */
function mainTime(t: string) {
  return times(t).reduce<{ mins: number; index: number; length: number } | null>((best, x) => (!best || x.mins > best.mins ? x : best), null);
}

export function minutesIn(t: string): number {
  return mainTime(t)?.mins ?? 0;
}

// Wörter, in denen eine Zutat nur steckt, ohne gemeint zu sein
const NOT_MEANT = /^(?:kokos|butter|kondens)milch|^erdnussbutter|pulver$|mark$|wasser$/;
const EGG = /^(?:ei|eier|eiern|eigelb|eiweiß)$|(?:spiegel|rühr)ei(?:er|ern)?$/;

export function mentions(step: string, ingredient: string): boolean {
  const words = ingredient
    .toLowerCase()
    .replace(/^(\d+[.,]?\d*\s*(g|kg|ml|l|el|tl|stück|stk\.?)?\s*)|^(eine?|halbe?|ein paar|etwas)\s+/g, '')
    .split(/[\s,/-]+/)
    .filter((w) => w.length >= 2);
  const tokens = step.toLowerCase().split(/[^a-zäöüß]+/).filter(Boolean);
  return words.some((w) => {
    if (EGG.test(w)) return tokens.some((x) => EGG.test(x));
    if (w.length <= 3) return tokens.some((x) => x.startsWith(w));
    // „Hackfleisch“ steht im Schritt oft nur als „Hack“
    if (w === 'hackfleisch' && tokens.includes('hack')) return true;
    const stem = w.slice(0, Math.max(4, w.length - 2));
    return tokens.some((x) => x.includes(stem) && !(NOT_MEANT.test(x) && !NOT_MEANT.test(w)));
  });
}

// Koch-Verben, an denen man erkennt, wofür ein Wecker läuft
const VERBS = [
  'kochen', 'köcheln', 'garen', 'braten', 'backen', 'rösten', 'dünsten', 'schmoren', 'dämpfen', 'blanchieren', 'frittieren',
  'grillen', 'simmern', 'reduzieren', 'marinieren', 'quellen', 'ziehen', 'ruhen', 'stocken', 'abkühlen', 'gehen', 'karamellisieren',
  'brutzeln', 'schwitzen', 'erhitzen', 'schmelzen', 'auftauen', 'einweichen', 'abtropfen', 'rühren', 'pochieren', 'glasieren',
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
  const main = mainTime(step);
  if (!main) return fallback;
  // der Satz, in dem die Zeit steht
  const sentences = step.split(/(?<=[.!?;])\s+/);
  let offset = 0;
  let si = 0;
  for (let i = 0; i < sentences.length; i++) {
    const at = step.indexOf(sentences[i], offset);
    if (main.index >= at && main.index < at + sentences[i].length) {
      si = i;
      offset = at;
      break;
    }
    offset = at + sentences[i].length;
  }
  const sentence = sentences[si] ?? step;
  const m = { index: main.index - offset, 0: step.slice(main.index, main.index + main.length) };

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
  // kurz halten: Zutat nur mit dem Hauptwort ("Kartoffeln" statt "festkochende Kartoffeln")
  const name = ing ? cleanIngredient(ing).split(/\s+/).slice(-1)[0] : '';
  const inVerb = name && verb.toLowerCase().includes(name.toLowerCase());
  const label = (name && !inVerb ? `${name} ${verb}` : verb).trim();
  const out = label.charAt(0).toUpperCase() + label.slice(1);
  if (out.length <= 26) return out;
  // zu lang: nur erstes und letztes Wort ("Kartoffeln … garen"), nie mitten im Wort kürzen
  const ws = out.split(' ');
  const short = ws.length > 1 ? `${ws[0]} ${ws[ws.length - 1]}` : out.slice(0, 25) + '…';
  return short.charAt(0).toUpperCase() + short.slice(1);
}

function cleanIngredient(x: string): string {
  return x
    .replace(/^(\d+[.,]?\d*\s*(g|kg|ml|l|el|tl|stück|stk\.?|dose|dosen|bund|prise|handvoll)?\s*)/i, '')
    .replace(/^(eine?|einen|halbe?|halber|ein paar|etwas|wenig|reste?|rest)\s+/i, '')
    .replace(/\s*\(.*?\)\s*/g, ' ')
    .split(/,/)[0]
    .trim();
}
