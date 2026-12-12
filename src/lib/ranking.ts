// Ranks candidate words by how useful they are as the next guess.
//
// For small candidate lists, each word is scored by the number of candidates
// expected to remain after guessing it (computed by simulating Wordle's
// feedback against every candidate). Lower is better.
//
// For large lists, scoring every word that way is too slow, so words are first
// ordered by how common their letters are among the candidates (anywhere in
// the word and in each position), and only the best SHORTLIST_SIZE of those
// get the exact score.

const FULL_SCORING_LIMIT = 400;
const SHORTLIST_SIZE = 150;

// Wordle feedback for `guess` against `answer`, encoded as a string of
// 0 (gray), 1 (yellow), 2 (green). Handles repeated letters the way Wordle does.
export function feedback(guess: string, answer: string): string {
  const result = [0, 0, 0, 0, 0];
  const remaining: (string | null)[] = answer.split("");

  for (let i = 0; i < 5; i++) {
    if (guess[i] === answer[i]) {
      result[i] = 2;
      remaining[i] = null;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] === 2) continue;
    const j = remaining.indexOf(guess[i]);
    if (j !== -1) {
      result[i] = 1;
      remaining[j] = null;
    }
  }
  return result.join("");
}

export interface ScoredGuess {
  word: string; // lowercase guess
  pattern: string; // feedback string, as produced by `feedback`
}

// Keeps only the candidates that would have produced exactly the colors
// shown for every submitted guess. The API's filters can't express everything
// (e.g. a gray letter that is green elsewhere, or letter counts), so this is
// the final, exact check.
export function filterConsistent(
  candidates: string[],
  guesses: ScoredGuess[]
): string[] {
  return candidates.filter((c) =>
    guesses.every((g) => feedback(g.word, c) === g.pattern)
  );
}

function expectedRemaining(guess: string, candidates: string[]): number {
  const buckets = new Map<string, number>();
  for (const answer of candidates) {
    const key = feedback(guess, answer);
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }
  let sumSquares = 0;
  for (const size of buckets.values()) sumSquares += size * size;
  return sumSquares / candidates.length;
}

function letterFrequencyScores(candidates: string[]): Map<string, number> {
  const anywhere = new Map<string, number>();
  const positional = Array.from({ length: 5 }, () => new Map<string, number>());

  for (const word of candidates) {
    for (const letter of new Set(word)) {
      anywhere.set(letter, (anywhere.get(letter) ?? 0) + 1);
    }
    for (let i = 0; i < 5; i++) {
      positional[i].set(word[i], (positional[i].get(word[i]) ?? 0) + 1);
    }
  }

  const scores = new Map<string, number>();
  for (const word of candidates) {
    let score = 0;
    for (const letter of new Set(word)) score += anywhere.get(letter) ?? 0;
    for (let i = 0; i < 5; i++) score += positional[i].get(word[i]) ?? 0;
    scores.set(word, score);
  }
  return scores;
}

// Returns the candidates sorted best guess first, ties broken alphabetically.
export function rankWords(candidates: string[]): string[] {
  if (candidates.length <= 2) return [...candidates].sort();

  if (candidates.length <= FULL_SCORING_LIMIT) {
    const scores = new Map(
      candidates.map((w) => [w, expectedRemaining(w, candidates)])
    );
    return [...candidates].sort(
      (a, b) => scores.get(a)! - scores.get(b)! || a.localeCompare(b)
    );
  }

  // Large list: shortlist by letter frequency, then score the shortlist exactly
  // against every candidate so the top of the list is still the best guess.
  const freq = letterFrequencyScores(candidates);
  const byFrequency = [...candidates].sort(
    (a, b) => freq.get(b)! - freq.get(a)! || a.localeCompare(b)
  );
  const shortlist = byFrequency.slice(0, SHORTLIST_SIZE);
  const exact = new Map(
    shortlist.map((w) => [w, expectedRemaining(w, candidates)])
  );
  shortlist.sort(
    (a, b) => exact.get(a)! - exact.get(b)! || a.localeCompare(b)
  );
  return [...shortlist, ...byFrequency.slice(SHORTLIST_SIZE)];
}
