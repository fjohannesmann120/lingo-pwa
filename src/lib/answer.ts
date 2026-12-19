// Antwortprüfung: tolerant bei Groß-/Kleinschreibung, Satzzeichen, ё/е; Akzente geben Hinweis.
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[¿¡?!.,;:"„“”«»'’()-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripAccents(s: string): string {
  // Nur lateinische Akzente entfernen – kyrillische Zeichen (й!) bleiben unangetastet
  return s.replace(/[áàâä]/g, 'a').replace(/[éèêë]/g, 'e').replace(/[íìîï]/g, 'i')
    .replace(/[óòôö]/g, 'o').replace(/[úùûü]/g, 'u').replace(/ñ/g, 'n');
}

/** Varianten bei „a / b“-Bedeutungen und ohne Artikel akzeptieren */
function variants(answer: string): string[] {
  const parts = answer.split('/').map((p) => p.replace(/\(.*?\)/g, '').trim()).filter(Boolean);
  return parts.length ? parts : [answer];
}

export type CheckResult = 'correct' | 'accent' | 'typo' | 'wrong';

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

export function checkAnswer(input: string, expected: string): CheckResult {
  const inp = normalize(input);
  if (!inp) return 'wrong';
  let best: CheckResult = 'wrong';
  for (const v of variants(expected)) {
    const exp = normalize(v);
    if (inp === exp) return 'correct';
    if (stripAccents(inp) === stripAccents(exp)) best = 'accent';
    else if (best === 'wrong' && exp.length >= 5 && levenshtein(stripAccents(inp), stripAccents(exp)) === 1) best = 'typo';
  }
  return best;
}

/** Satz in Bausteine zerlegen (Satzzeichen entfernen) */
export function tokenize(sentence: string): string[] {
  return sentence.replace(/[¿¡?!.,]/g, '').split(/\s+/).filter(Boolean);
}
