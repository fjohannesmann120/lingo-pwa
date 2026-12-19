// Deutsche Transliteration (angelehnt an Duden), z. B. „Привет“ → „Priwet“.
const VOWELS = 'аеёиоуыэюя';
const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'w', г: 'g', д: 'd', ж: 'sch', з: 's', и: 'i', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', т: 't', у: 'u', ф: 'f', х: 'ch', ц: 'z', ч: 'tsch', ш: 'sch', щ: 'schtsch',
  ъ: '', ы: 'y', ь: '', э: 'e', ю: 'ju', я: 'ja',
};

export function translitRu(text: string): string {
  let out = '';
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const lower = ch.toLowerCase();
    const isUpper = ch !== lower;
    const prev = (chars[i - 1] ?? ' ').toLowerCase();
    const next = (chars[i + 1] ?? ' ').toLowerCase();
    const prevIsLetter = /[а-яё]/.test(prev);
    let t: string;
    if (lower === 'е') {
      t = !prevIsLetter || VOWELS.includes(prev) || prev === 'ь' || prev === 'ъ' ? 'je' : 'e';
    } else if (lower === 'ё') {
      t = 'жшчщ'.includes(prev) ? 'o' : 'jo';
    } else if (lower === 'й') {
      t = VOWELS.includes(next) ? 'j' : 'i';
    } else if (lower === 'с') {
      t = VOWELS.includes(prev) && VOWELS.includes(next) ? 'ss' : 's';
    } else if (lower in MAP) {
      t = MAP[lower];
    } else {
      out += ch;
      continue;
    }
    if (isUpper && t) t = t[0].toUpperCase() + t.slice(1);
    out += t;
  }
  return out;
}

export function hasCyrillic(s: string) {
  return /[а-яё]/i.test(s);
}
