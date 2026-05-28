import { describe, expect, it } from 'vitest';
import {
  calculateMetrics,
  calculateWordDiff,
  groupDiffSegments,
  type DiffSegment,
} from './textDiff';

// ---------------------------------------------------------------------------
// calculateWordDiff
// ---------------------------------------------------------------------------

describe('calculateWordDiff', () => {
  it('returns an empty array for two empty strings', () => {
    expect(calculateWordDiff('', '')).toEqual([]);
  });

  it('marks all tokens as unchanged when both strings are identical', () => {
    const segments = calculateWordDiff('hello world', 'hello world');
    const types = segments.map((s) => s.type);
    expect(types.every((t) => t === 'unchanged')).toBe(true);
  });

  it('marks all original tokens as removed and new tokens as added when completely different', () => {
    const segments = calculateWordDiff('foo', 'bar');
    const removed = segments.filter((s) => s.type === 'removed');
    const added = segments.filter((s) => s.type === 'added');
    expect(removed.some((s) => s.value === 'foo')).toBe(true);
    expect(added.some((s) => s.value === 'bar')).toBe(true);
  });

  it('produces removed tokens for text only in the original', () => {
    const segments = calculateWordDiff('hello world', 'hello');
    const removed = segments.filter((s) => s.type === 'removed');
    expect(removed.some((s) => s.value === 'world')).toBe(true);
  });

  it('produces added tokens for text only in the modified version', () => {
    const segments = calculateWordDiff('hello', 'hello world');
    const added = segments.filter((s) => s.type === 'added');
    expect(added.some((s) => s.value === 'world')).toBe(true);
  });

  it('preserves shared words as unchanged', () => {
    const segments = calculateWordDiff('the cat sat', 'the dog sat');
    const unchanged = segments
      .filter((s) => s.type === 'unchanged')
      .map((s) => s.value);
    expect(unchanged).toContain('the');
    expect(unchanged).toContain('sat');
  });

  it('returns only added segments when the original is empty', () => {
    const segments = calculateWordDiff('', 'hello');
    const types = segments.filter((s) => s.value.trim()).map((s) => s.type);
    expect(types.every((t) => t === 'added')).toBe(true);
  });

  it('returns only removed segments when the modified is empty', () => {
    const segments = calculateWordDiff('hello', '');
    const types = segments.filter((s) => s.value.trim()).map((s) => s.type);
    expect(types.every((t) => t === 'removed')).toBe(true);
  });

  it('all segment values concatenated reconstruct or relate to both input strings', () => {
    const original = 'the quick brown fox';
    const modified = 'the slow red fox';
    const segments = calculateWordDiff(original, modified);
    // Each segment should have a non-empty value
    expect(segments.every((s) => typeof s.value === 'string')).toBe(true);
    // Original words should appear as either unchanged or removed
    const originalWords = ['the', 'quick', 'brown', 'fox'];
    for (const word of originalWords) {
      const match = segments.find(
        (s) =>
          s.value === word && (s.type === 'unchanged' || s.type === 'removed'),
      );
      expect(match).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// groupDiffSegments
// ---------------------------------------------------------------------------

describe('groupDiffSegments', () => {
  it('returns an empty array for empty input', () => {
    expect(groupDiffSegments([])).toEqual([]);
  });

  it('returns a single-element array unchanged', () => {
    const input: DiffSegment[] = [{ value: 'hello', type: 'added' }];
    expect(groupDiffSegments(input)).toEqual(input);
  });

  it('merges consecutive segments of the same type', () => {
    const input: DiffSegment[] = [
      { value: 'hello', type: 'added' },
      { value: ' ', type: 'added' },
      { value: 'world', type: 'added' },
    ];
    const result = groupDiffSegments(input);
    expect(result).toHaveLength(1);
    expect(result[0].value).toBe('hello world');
    expect(result[0].type).toBe('added');
  });

  it('does not merge segments of different types', () => {
    const input: DiffSegment[] = [
      { value: 'hello', type: 'added' },
      { value: ' ', type: 'unchanged' },
      { value: 'world', type: 'removed' },
    ];
    const result = groupDiffSegments(input);
    expect(result).toHaveLength(3);
  });

  it('merges only runs of matching types, not non-adjacent ones', () => {
    const input: DiffSegment[] = [
      { value: 'a', type: 'added' },
      { value: 'b', type: 'removed' },
      { value: 'c', type: 'added' },
    ];
    const result = groupDiffSegments(input);
    expect(result).toHaveLength(3);
  });
});

// ---------------------------------------------------------------------------
// calculateMetrics
// ---------------------------------------------------------------------------

describe('calculateMetrics', () => {
  it('returns zero deltas for identical texts', () => {
    const metrics = calculateMetrics('Hello world.', 'Hello world.');
    expect(metrics.lengthChange).toBe(0);
    expect(metrics.wordCountChange).toBe(0);
    expect(metrics.readabilityImprovement).toBe(0);
  });

  it('returns a positive lengthChange when the modified text is longer', () => {
    const metrics = calculateMetrics('Hi.', 'Hello world.');
    expect(metrics.lengthChange).toBeGreaterThan(0);
  });

  it('returns a negative lengthChange when the modified text is shorter', () => {
    const metrics = calculateMetrics('Hello world.', 'Hi.');
    expect(metrics.lengthChange).toBeLessThan(0);
  });

  it('returns a positive wordCountChange when words are added', () => {
    const metrics = calculateMetrics('one word', 'one word and more');
    expect(metrics.wordCountChange).toBe(2);
  });

  it('returns a negative wordCountChange when words are removed', () => {
    const metrics = calculateMetrics('one two three', 'one');
    expect(metrics.wordCountChange).toBe(-2);
  });

  it('clarityScore is always in the range 0–100', () => {
    const cases = [
      ['', ''],
      ['short', 'short'],
      ['a b c d e f g h i j k l', 'x y z'],
      ['supercalifragilisticexpialidocious words', 'ok'],
    ] as const;
    for (const [original, modified] of cases) {
      const { clarityScore } = calculateMetrics(original, modified);
      expect(clarityScore).toBeGreaterThanOrEqual(0);
      expect(clarityScore).toBeLessThanOrEqual(100);
    }
  });

  it('readabilityImprovement is clamped between -100 and 100', () => {
    const { readabilityImprovement } = calculateMetrics(
      'aaa bbb ccc',
      'the cat sat on the mat near the wall in the hall',
    );
    expect(readabilityImprovement).toBeGreaterThanOrEqual(-100);
    expect(readabilityImprovement).toBeLessThanOrEqual(100);
  });

  it('returns zero lengthChange when original is empty', () => {
    const { lengthChange } = calculateMetrics('', 'some text');
    expect(lengthChange).toBe(0);
  });
});
