export interface DiffSegment {
  value: string;
  type: 'added' | 'removed' | 'unchanged';
}

export interface ImprovementMetrics {
  lengthChange: number;
  wordCountChange: number;
  clarityScore: number;
  readabilityImprovement: number;
}

const MIN_SCORE = 0;
const MAX_SCORE = 100;
const MIN_READABILITY_IMPROVEMENT = -100;
const IDEAL_WORD_LENGTH = 5;
const IDEAL_SENTENCE_LENGTH = 17;
const WORD_LENGTH_SCORE_PENALTY = 20;
const SENTENCE_LENGTH_SCORE_PENALTY = 3;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

// This is a lightweight readability heuristic, not a formal linguistic score.
function calculateClarityScore(words: string[], text: string) {
  const averageWordLength =
    words.reduce((sum, word) => sum + word.length, 0) / (words.length || 1);
  const sentenceCount = (text.match(/[.!?]+/g) || []).length || 1;
  const averageSentenceLength = words.length / sentenceCount;

  const wordLengthScore = Math.max(
    MIN_SCORE,
    MAX_SCORE -
      Math.abs(averageWordLength - IDEAL_WORD_LENGTH) *
        WORD_LENGTH_SCORE_PENALTY,
  );
  const sentenceLengthScore = Math.max(
    MIN_SCORE,
    MAX_SCORE -
      Math.abs(averageSentenceLength - IDEAL_SENTENCE_LENGTH) *
        SENTENCE_LENGTH_SCORE_PENALTY,
  );

  return Math.round((wordLengthScore + sentenceLengthScore) / 2);
}

export function calculateWordDiff(
  originalText: string,
  modifiedText: string,
): DiffSegment[] {
  const originalWords = tokenize(originalText);
  const modifiedWords = tokenize(modifiedText);
  return computeLCS(originalWords, modifiedWords);
}

function tokenize(text: string): string[] {
  const tokens: string[] = [];
  let current = '';

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const isWhitespace = /\s/.test(char);
    const isPunctuation = /[.,!?;:\-—()[\]{}'""]/.test(char);

    if (isWhitespace || isPunctuation) {
      if (current) {
        tokens.push(current);
        current = '';
      }
      tokens.push(char);
    } else {
      current += char;
    }
  }

  if (current) {
    tokens.push(current);
  }

  return tokens;
}

function computeLCS(arr1: string[], arr2: string[]): DiffSegment[] {
  const m = arr1.length;
  const n = arr2.length;
  const lcs: number[][] = Array(m + 1)
    .fill(0)
    .map(() => Array(n + 1).fill(0));

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      if (arr1[i - 1] === arr2[j - 1]) {
        lcs[i][j] = lcs[i - 1][j - 1] + 1;
      } else {
        lcs[i][j] = Math.max(lcs[i - 1][j], lcs[i][j - 1]);
      }
    }
  }

  const result: DiffSegment[] = [];
  let i = m;
  let j = n;

  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && arr1[i - 1] === arr2[j - 1]) {
      result.unshift({ value: arr1[i - 1], type: 'unchanged' });
      i -= 1;
      j -= 1;
    } else if (j > 0 && (i === 0 || lcs[i][j - 1] >= lcs[i - 1][j])) {
      result.unshift({ value: arr2[j - 1], type: 'added' });
      j -= 1;
    } else if (i > 0) {
      result.unshift({ value: arr1[i - 1], type: 'removed' });
      i -= 1;
    }
  }

  return result;
}

export function calculateMetrics(
  originalText: string,
  modifiedText: string,
): ImprovementMetrics {
  const originalLength = originalText.length;
  const modifiedLength = modifiedText.length;
  const lengthChange =
    originalLength > 0
      ? Math.round(((modifiedLength - originalLength) / originalLength) * 100)
      : 0;

  const originalWords = originalText
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  const modifiedWords = modifiedText
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  const wordCountChange = modifiedWords.length - originalWords.length;

  const clarityScore = calculateClarityScore(modifiedWords, modifiedText);
  const originalClarityScore = calculateClarityScore(
    originalWords,
    originalText,
  );

  const readabilityImprovement =
    originalClarityScore > 0
      ? Math.round(
          ((clarityScore - originalClarityScore) / originalClarityScore) * 100,
        )
      : 0;

  return {
    lengthChange,
    wordCountChange,
    clarityScore: clamp(clarityScore, MIN_SCORE, MAX_SCORE),
    readabilityImprovement: clamp(
      readabilityImprovement,
      MIN_READABILITY_IMPROVEMENT,
      MAX_SCORE,
    ),
  };
}

export function groupDiffSegments(segments: DiffSegment[]): DiffSegment[] {
  if (segments.length === 0) {
    return [];
  }

  const grouped: DiffSegment[] = [];
  let current = segments[0];

  for (let i = 1; i < segments.length; i += 1) {
    const segment = segments[i];
    if (segment.type === current.type) {
      current = { ...current, value: current.value + segment.value };
    } else {
      grouped.push(current);
      current = segment;
    }
  }

  grouped.push(current);
  return grouped;
}
