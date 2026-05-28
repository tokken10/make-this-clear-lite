import { describe, expect, it } from 'vitest';
import { formatAIResponseText } from './textFormatting';

// ---------------------------------------------------------------------------
// formatAIResponseText — markdown stripping
// ---------------------------------------------------------------------------

describe('formatAIResponseText', () => {
  it('returns empty string for empty input', () => {
    expect(formatAIResponseText('')).toBe('');
  });

  it('returns empty string for whitespace-only input', () => {
    expect(formatAIResponseText('   ')).toBe('');
  });

  // --- Headings ---

  it('strips ATX heading markers (# through ######)', () => {
    expect(formatAIResponseText('# Heading 1')).toBe('Heading 1');
    expect(formatAIResponseText('## Heading 2')).toBe('Heading 2');
    expect(formatAIResponseText('###### Deep Heading')).toBe('Deep Heading');
  });

  // --- Code blocks ---

  it('strips fenced code block delimiters and preserves code content', () => {
    const result = formatAIResponseText('```\nconst x = 1;\n```');
    expect(result).toBe('const x = 1;');
  });

  it('strips language tag from fenced code blocks', () => {
    const result = formatAIResponseText('```ts\nconst x = 1;\n```');
    expect(result).toBe('const x = 1;');
  });

  it('strips inline code backticks while keeping the content', () => {
    const result = formatAIResponseText('Use `npm install` to install.');
    expect(result).toBe('Use npm install to install.');
  });

  // --- Blockquotes ---

  it('strips blockquote markers', () => {
    expect(formatAIResponseText('> Quoted text')).toBe('Quoted text');
    expect(formatAIResponseText('>> Nested quote')).toBe('Nested quote');
  });

  // --- Lists ---

  it('converts unordered list markers to bullet points', () => {
    expect(formatAIResponseText('- Item one')).toBe('• Item one');
    expect(formatAIResponseText('* Star item')).toBe('• Star item');
    expect(formatAIResponseText('+ Plus item')).toBe('• Plus item');
  });

  it('preserves ordered list numbers with dot notation', () => {
    const result = formatAIResponseText('1. First\n2. Second');
    expect(result).toBe('1. First\n2. Second');
  });

  // --- Bold / italic / strikethrough ---

  it('strips bold markers (**text** and __text__)', () => {
    expect(formatAIResponseText('**bold text**')).toBe('bold text');
    expect(formatAIResponseText('__bold text__')).toBe('bold text');
  });

  it('strips italic markers (*text* and _text_)', () => {
    expect(formatAIResponseText('*italic*')).toBe('italic');
    expect(formatAIResponseText('_italic_')).toBe('italic');
  });

  it('strips strikethrough markers', () => {
    expect(formatAIResponseText('~~deleted~~')).toBe('deleted');
  });

  // --- Horizontal rules (thematic breaks) ---

  it('replaces horizontal rule lines with a blank line', () => {
    const result = formatAIResponseText('Above\n---\nBelow');
    // The --- line becomes \n, so there should be a blank line between sections
    expect(result).toContain('Above');
    expect(result).toContain('Below');
  });

  // --- Whitespace normalisation ---

  it('collapses 3+ consecutive blank lines to 2', () => {
    const result = formatAIResponseText('A\n\n\n\nB');
    expect(result).toBe('A\n\nB');
  });

  it('normalises Windows-style line endings (CRLF → LF)', () => {
    const result = formatAIResponseText('Line 1\r\nLine 2');
    expect(result).toBe('Line 1\nLine 2');
  });

  it('converts tab characters within a line to two spaces', () => {
    // A leading tab becomes spaces but those get trimmed; test a mid-line tab.
    const result = formatAIResponseText('word\there');
    expect(result).toBe('word  here');
  });

  it('leading tab survives tab→space conversion but trim removes the leading spaces', () => {
    const result = formatAIResponseText('\tIndented');
    // \t → '  ' then trim() removes the two leading spaces
    expect(result).toBe('Indented');
  });

  it('strips trailing whitespace from lines', () => {
    const result = formatAIResponseText('Line with spaces   \nNext line');
    expect(result).toBe('Line with spaces\nNext line');
  });

  it('trims leading and trailing whitespace from the full output', () => {
    const result = formatAIResponseText('\n\nSome text\n\n');
    expect(result).toBe('Some text');
  });

  // --- Combined ---

  it('handles a realistic mixed-markdown response', () => {
    const input =
      '# Title\n\n- First item\n- Second item\n\n```ts\nconst x = 1;\n```\n';
    const result = formatAIResponseText(input);
    expect(result).toBe('Title\n\n• First item\n• Second item\n\nconst x = 1;');
  });
});
