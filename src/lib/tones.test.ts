import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CATEGORY,
  DEFAULT_TONE,
  getAllToneOptions,
  getCategoryForTone,
  getToneOption,
  TONE_CATEGORIES,
  type ToneCategory,
} from './tones';

// ---------------------------------------------------------------------------
// TONE_CATEGORIES shape
// ---------------------------------------------------------------------------

describe('TONE_CATEGORIES', () => {
  it('has all four expected category keys', () => {
    const keys = Object.keys(TONE_CATEGORIES);
    expect(keys).toContain('email');
    expect(keys).toContain('content');
    expect(keys).toContain('situations');
    expect(keys).toContain('basic');
  });

  it('each category has a non-empty label, description, and options array', () => {
    for (const category of Object.values(TONE_CATEGORIES)) {
      expect(category.label).toBeTruthy();
      expect(category.description).toBeTruthy();
      expect(Array.isArray(category.options)).toBe(true);
      expect(category.options.length).toBeGreaterThan(0);
    }
  });

  it('each tone option has a non-empty value, label, and description', () => {
    for (const category of Object.values(TONE_CATEGORIES)) {
      for (const option of category.options) {
        expect(option.value).toBeTruthy();
        expect(option.label).toBeTruthy();
        expect(option.description).toBeTruthy();
      }
    }
  });

  it('the key field on each category config matches its map key', () => {
    for (const [key, config] of Object.entries(TONE_CATEGORIES)) {
      expect(config.key).toBe(key);
    }
  });
});

// ---------------------------------------------------------------------------
// DEFAULT constants
// ---------------------------------------------------------------------------

describe('DEFAULT_TONE', () => {
  it('is a non-empty string', () => {
    expect(typeof DEFAULT_TONE).toBe('string');
    expect(DEFAULT_TONE.length).toBeGreaterThan(0);
  });

  it('exists as a tone option in the registry', () => {
    expect(getToneOption(DEFAULT_TONE)).toBeDefined();
  });
});

describe('DEFAULT_CATEGORY', () => {
  it('is a key that exists in TONE_CATEGORIES', () => {
    expect(TONE_CATEGORIES[DEFAULT_CATEGORY]).toBeDefined();
  });
});

// ---------------------------------------------------------------------------
// getAllToneOptions
// ---------------------------------------------------------------------------

describe('getAllToneOptions', () => {
  it('returns an array with at least one option', () => {
    const options = getAllToneOptions();
    expect(Array.isArray(options)).toBe(true);
    expect(options.length).toBeGreaterThan(0);
  });

  it('includes options from every category', () => {
    const allValues = getAllToneOptions().map((o) => o.value);
    for (const category of Object.values(TONE_CATEGORIES)) {
      for (const option of category.options) {
        expect(allValues).toContain(option.value);
      }
    }
  });

  it('has no duplicate tone values', () => {
    const values = getAllToneOptions().map((o) => o.value);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });

  it('includes the neutral basic tone', () => {
    const values = getAllToneOptions().map((o) => o.value);
    expect(values).toContain('neutral');
  });

  it('includes the friendly basic tone', () => {
    const values = getAllToneOptions().map((o) => o.value);
    expect(values).toContain('friendly');
  });
});

// ---------------------------------------------------------------------------
// getToneOption
// ---------------------------------------------------------------------------

describe('getToneOption', () => {
  it('returns the matching ToneOption for a known value', () => {
    const option = getToneOption('neutral');
    expect(option).toBeDefined();
    expect(option?.value).toBe('neutral');
    expect(option?.label).toBeTruthy();
  });

  it('returns undefined for an unknown value', () => {
    expect(getToneOption('nonexistent-tone')).toBeUndefined();
  });

  it('returns undefined for an empty string', () => {
    expect(getToneOption('')).toBeUndefined();
  });

  it('finds every tone that exists in the registry', () => {
    for (const option of getAllToneOptions()) {
      expect(getToneOption(option.value)).toBeDefined();
    }
  });
});

// ---------------------------------------------------------------------------
// getCategoryForTone
// ---------------------------------------------------------------------------

describe('getCategoryForTone', () => {
  it('returns the correct category for a known email tone', () => {
    expect(getCategoryForTone('cold-outreach')).toBe('email');
  });

  it('returns the correct category for a known content tone', () => {
    expect(getCategoryForTone('linkedin-post')).toBe('content');
  });

  it('returns the correct category for a known situation tone', () => {
    expect(getCategoryForTone('simplify-jargon')).toBe('situations');
  });

  it('returns the correct category for a basic tone', () => {
    expect(getCategoryForTone('neutral')).toBe('basic');
    expect(getCategoryForTone('professional')).toBe('basic');
    expect(getCategoryForTone('friendly')).toBe('basic');
  });

  it('returns undefined for an unknown tone', () => {
    expect(getCategoryForTone('not-a-tone')).toBeUndefined();
  });

  it('returns a valid ToneCategory for every registered tone', () => {
    const validCategories: ToneCategory[] = [
      'email',
      'content',
      'situations',
      'basic',
    ];
    for (const option of getAllToneOptions()) {
      const category = getCategoryForTone(option.value);
      expect(validCategories).toContain(category);
    }
  });
});
