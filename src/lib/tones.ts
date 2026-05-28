export type ToneCategory = 'email' | 'content' | 'situations' | 'basic';

export interface ToneOption {
  value: string;
  label: string;
  description: string;
}

export interface ToneCategoryConfig {
  key: ToneCategory;
  label: string;
  description: string;
  options: ToneOption[];
}

const emailTones: ToneOption[] = [
  {
    value: 'cold-outreach',
    label: 'Cold Outreach',
    description: 'Professional first contact that builds rapport',
  },
  {
    value: 'follow-up',
    label: 'Follow-up',
    description: 'Polite reminder that maintains relationship',
  },
  {
    value: 'complaint-response',
    label: 'Complaint Response',
    description: 'Empathetic resolution-focused response',
  },
  {
    value: 'thank-you',
    label: 'Thank You',
    description: 'Genuine appreciation that feels personal',
  },
  {
    value: 'general-professional',
    label: 'General Professional',
    description: 'Standard professional business email',
  },
];

const contentTones: ToneOption[] = [
  {
    value: 'linkedin-post',
    label: 'LinkedIn Post',
    description: 'Professional thought leadership content',
  },
  {
    value: 'twitter-thread',
    label: 'Twitter Thread',
    description: 'Engaging thread with clear structure',
  },
  {
    value: 'blog-intro',
    label: 'Blog Introduction',
    description: 'Compelling opening that hooks readers',
  },
  {
    value: 'product-description',
    label: 'Product Description',
    description: 'Benefit-focused sales copy',
  },
  {
    value: 'general-content',
    label: 'General Content',
    description: 'Clear, engaging content writing',
  },
];

const situationTones: ToneOption[] = [
  {
    value: 'break-bad-news',
    label: 'Break Bad News Gently',
    description: 'Compassionate delivery of difficult information',
  },
  {
    value: 'sound-confident',
    label: 'Sound More Confident',
    description: 'Assertive without being aggressive',
  },
  {
    value: 'simplify-jargon',
    label: 'Simplify Jargon',
    description: 'Technical content made accessible',
  },
  {
    value: 'more-approachable',
    label: 'Make More Approachable',
    description: 'Friendly, conversational tone',
  },
  {
    value: 'general-clarity',
    label: 'General Clarity',
    description: 'Clear communication for any situation',
  },
];

const basicTones: ToneOption[] = [
  {
    value: 'neutral',
    label: 'Neutral',
    description: 'Balanced, objective tone',
  },
  {
    value: 'professional',
    label: 'Professional',
    description: 'Formal business communication',
  },
  {
    value: 'friendly',
    label: 'Friendly',
    description: 'Warm, personable tone',
  },
  {
    value: 'concise',
    label: 'Concise',
    description: 'Brief and to the point',
  },
];

export const TONE_CATEGORIES: Record<ToneCategory, ToneCategoryConfig> = {
  email: {
    key: 'email',
    label: 'Email Types',
    description: 'Craft effective emails for different purposes',
    options: emailTones,
  },
  content: {
    key: 'content',
    label: 'Content Types',
    description: 'Create engaging content for various platforms',
    options: contentTones,
  },
  situations: {
    key: 'situations',
    label: 'Situations',
    description: 'Handle specific communication scenarios',
    options: situationTones,
  },
  basic: {
    key: 'basic',
    label: 'Basic Tones',
    description: 'Simple tone adjustments',
    options: basicTones,
  },
};

export function getAllToneOptions(): ToneOption[] {
  return Object.values(TONE_CATEGORIES).flatMap((category) => category.options);
}

export function getToneOption(value: string): ToneOption | undefined {
  return getAllToneOptions().find((option) => option.value === value);
}

export function getCategoryForTone(value: string): ToneCategory | undefined {
  for (const [categoryKey, category] of Object.entries(TONE_CATEGORIES)) {
    if (category.options.some((option) => option.value === value)) {
      return categoryKey as ToneCategory;
    }
  }
  return undefined;
}

export const DEFAULT_CATEGORY: ToneCategory = 'basic';
export const DEFAULT_TONE = 'neutral';
