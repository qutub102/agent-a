/**
 * Normalizes a string to lowercase alphanumeric only (strips spaces & punctuation).
 */
export function normalizeCompact(str: unknown): string {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Splits text on whitespace, punctuation, and camelCase/digit boundaries
 * so "PeopleHub HRMS" -> ["people", "hub", "hrms"] and "Customer360" -> ["customer", "360"].
 */
export function tokenizeAppName(str: unknown): string[] {
  const spaced = String(str || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])([0-9])/g, '$1 $2')
    .replace(/([0-9])([a-zA-Z])/g, '$1 $2');

  return spaced
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }

  return prev[n];
}

function tokenSimilarity(qTok: string, tTok: string): number {
  if (qTok === tTok) return 1;
  if (qTok.length >= 3 && tTok.startsWith(qTok)) return 0.92;
  if (tTok.length >= 3 && qTok.startsWith(tTok)) return 0.85;
  if (qTok.length >= 4 && tTok.includes(qTok)) return 0.85;

  const maxLen = Math.max(qTok.length, tTok.length);
  if (maxLen <= 2) return 0;

  const dist = levenshteinDistance(qTok, tTok);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Computes a similarity score in [0, 1] between a user's query and a candidate app name.
 */
export function scoreApplicationName(query: unknown, candidateName: unknown): number {
  const rawQ = String(query || '').trim().toLowerCase();
  const rawC = String(candidateName || '').trim().toLowerCase();
  if (!rawQ || !rawC) return 0;

  if (rawQ === rawC) return 1.0;

  const compactQ = normalizeCompact(rawQ);
  const compactC = normalizeCompact(rawC);
  if (!compactQ || !compactC) return 0;

  if (compactQ === compactC) return 0.99;

  if (compactQ.length >= 3 && compactC.includes(compactQ)) {
    const coverageBoost = Math.min(0.06, (compactQ.length / compactC.length) * 0.06);
    return Number((0.91 + coverageBoost).toFixed(4));
  }

  const qTokens = tokenizeAppName(rawQ);
  const cTokens = tokenizeAppName(rawC);
  if (qTokens.length === 0 || cTokens.length === 0) return 0;

  let tokenScoreSum = 0;
  let strongTokenHits = 0;
  for (const qt of qTokens) {
    let best = 0;
    for (const ct of cTokens) {
      const sim = tokenSimilarity(qt, ct);
      if (sim > best) best = sim;
    }
    if (best >= 0.72) strongTokenHits++;
    tokenScoreSum += best;
  }

  const avgTokenScore = tokenScoreSum / qTokens.length;

  let compactSim = 0;
  if (compactQ.length >= 4) {
    const fullDist = levenshteinDistance(compactQ, compactC);
    const fullSim = 1 - fullDist / Math.max(compactQ.length, compactC.length);

    const prefixC = compactC.slice(0, Math.min(compactC.length, compactQ.length + 2));
    const prefixDist = levenshteinDistance(compactQ, prefixC);
    const prefixSim = 1 - prefixDist / Math.max(compactQ.length, prefixC.length);

    compactSim = Math.max(fullSim, prefixSim * 0.95);
  }

  if (strongTokenHits === 0 && compactSim < 0.7) {
    return Number(Math.min(avgTokenScore, 0.5).toFixed(4));
  }

  const combined = Math.max(avgTokenScore * 0.9, compactSim * 0.92);
  return Number(Math.min(0.98, combined).toFixed(4));
}

export interface FuzzyMatchOptions<T> {
  threshold?: number;
  limit?: number;
  nameAccessor?: (item: T) => unknown;
}

export interface FuzzyMatchResult<T> {
  item: T;
  score: number;
}

/**
 * Ranks candidate records by fuzzy similarity against `query`.
 */
export function findBestApplicationMatches<T extends { application_name?: unknown }>(
  query: string,
  candidates: T[],
  {
    threshold = 0.6,
    limit = 5,
    nameAccessor = (item) => item.application_name,
  }: FuzzyMatchOptions<T> = {}
): FuzzyMatchResult<T>[] {
  if (!query || !Array.isArray(candidates)) return [];

  const scored: FuzzyMatchResult<T>[] = [];
  for (const item of candidates) {
    const name = nameAccessor(item);
    if (!name) continue;
    const score = scoreApplicationName(query, name);
    if (score >= threshold) {
      scored.push({ item, score });
    }
  }

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      String(nameAccessor(a.item)).localeCompare(String(nameAccessor(b.item)))
  );
  return scored.slice(0, limit);
}
