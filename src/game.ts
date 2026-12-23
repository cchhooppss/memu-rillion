import { gift, questions, type Answer } from './content';

// Separate from the old rarity game so existing saves cannot skip trivia.
export const SAVE_KEY = 'christmas-trivia:v3';
export type Result = { raw: string; answer: Answer; metres: number };
export type Game = {
  phase: 'intro' | 'answering' | 'diving' | 'feedback' | 'complete';
  results: Result[];
  deadline: number | null;
  attempt: number;
};
export const freshGame = (): Game => ({ phase: 'intro', results: [], deadline: null, attempt: 1 });
export const nextDeadline = () => Date.now() + gift.secondsPerQuestion * 1000;
export const restartGame = (game: Game): Game => ({
  ...freshGame(), phase: 'answering', deadline: nextDeadline(), attempt: game.attempt + 1,
});

function normalize(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'")
    .replace(/\s*&\s*/g, ' and ').trim().replace(/\s+/g, ' ');
}

function acceptedForms(answer: Answer) {
  return [answer.text, ...(answer.aliases ?? [])].map(normalize);
}

export function matchAnswer(questionIndex: number, value: string): Answer | null {
  const answer = questions[questionIndex]?.answer;
  if (!answer) return null;
  const escaped = acceptedForms(answer).map(text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^(?:${escaped.join('|')})$`, 'iu').test(normalize(value)) ? answer : null;
}

// Includes adjacent transpositions (e.g. "Chpipy") as one spelling mistake.
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1,
        rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
      }
    }
  }
  return rows[a.length][b.length];
}

export function suggestAnswer(questionIndex: number, value: string): Answer | null {
  const answer = questions[questionIndex]?.answer;
  const typed = normalize(value);
  if (!answer || !typed || typed.length > 150) return null;
  const words = typed.split(' ');
  const close = acceptedForms(answer).some(form => {
    const expected = form.split(' ');
    if (words.length !== expected.length) return false;
    let edits = 0;
    for (let i = 0; i < words.length; i++) {
      // Both names must be present: a missing or unrelated name is not a typo.
      const allowance = expected[i].length >= 7 ? 2 : expected[i].length >= 4 ? 1 : 0;
      if (Math.abs(words[i].length - expected[i].length) > allowance) return false;
      const distance = editDistance(words[i], expected[i]);
      if (distance > allowance) return false;
      edits += distance;
    }
    return edits > 0 && edits <= (form.length >= 14 ? 3 : form.length >= 7 ? 2 : 1);
  });
  return close ? answer : null;
}

export function makeResult(index: number, raw: string): Result | null {
  const answer = matchAnswer(index, raw);
  return answer ? { raw, answer, metres: gift.metresPerQuestion } : null;
}

export function loadGame(): Game {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY) ?? 'null');
    if (!saved || !['intro', 'answering', 'diving', 'feedback', 'complete'].includes(saved.phase)
      || !Array.isArray(saved.results) || saved.results.length > questions.length
      || !Number.isSafeInteger(saved.attempt) || saved.attempt < 1) return freshGame();
    if (!saved.results.every((r: unknown) => r && typeof r === 'object' && 'raw' in r
      && typeof r.raw === 'string' && r.raw.length <= 150)) return freshGame();
    const parsed = saved.results.map((r: { raw: string }, i: number) => makeResult(i, r.raw));
    if (parsed.some((r: Result | null) => !r)) return freshGame();
    const results: Result[] = parsed;
    if (saved.phase === 'intro' && results.length !== 0) return freshGame();
    if (['diving', 'feedback'].includes(saved.phase) && results.length === 0) return freshGame();
    if (saved.phase === 'complete' && results.length !== questions.length) return freshGame();
    if (saved.phase === 'answering' && (results.length >= questions.length
      || typeof saved.deadline !== 'number' || !Number.isFinite(saved.deadline))) return freshGame();
    const game: Game = {
      phase: saved.phase === 'diving' ? 'feedback' : saved.phase,
      results, deadline: saved.phase === 'answering' ? saved.deadline : null, attempt: saved.attempt,
    };
    if (game.phase === 'answering' && Date.now() >= game.deadline!) return restartGame(game);
    return game;
  } catch {
    return freshGame();
  }
}
