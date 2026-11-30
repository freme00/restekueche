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

/** Kurzer Name für einen Wecker aus dem Schritt, z. B. „Eier stocken lassen“ oder „Nudeln kochen“. */
export function timerPurpose(step: string, ingredients: string[], no = 0): string {
  const fallback = no > 0 ? `Schritt ${no}` : 'Wecker';
  const re = /(\d+)(?:\s*(?:-|–|bis)\s*\d+)?\s*(?:Minuten|Minute|Min\.?)(?![a-zäöü])/i;
  const sentence = step.split(/(?<=[.!?;])\s+/).find((x) => re.test(x)) ?? step;
  const m = sentence.match(re);
  if (!m || m.index == null) return fallback;
  const before = sentence.slice(0, m.index);
  const after = sentence.slice(m.index + m[0].length);
  let words = after
    .split(/[,.;:!?()]|\s(?:und|bis|dabei|danach|dann)\s/)[0]
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words[0] === 'lang') words = words.slice(1);
  if (words.length > 3) words = words.slice(-2);
  let verb = words.join(' ');
  if (!verb) {
    // "Nach 10 Minuten ..." ohne Verb danach: was vor der Zeit steht
    verb = before.replace(/\b(für|nach|etwa|ca\.?|ungefähr|rund|in|weitere|noch)\s*$/i, '').trim().split(/\s+/).slice(-2).join(' ');
  }
  // erste passende Zutat in Rezept-Reihenfolge (eigene Reste vor Grundausstattung)
  const ing = ingredients.find((i) => mentions(sentence, i));
  const name = ing ? cleanIngredient(ing) : '';
  const inVerb = name && verb.toLowerCase().includes(name.toLowerCase());
  const label = (name && !inVerb ? `${name} ${verb}` : verb).trim();
  if (!label) return fallback;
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
