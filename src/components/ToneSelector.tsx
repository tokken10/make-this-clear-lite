import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  IconAdjustments,
  IconCheck,
  IconChevronDown,
  IconChevronUp,
  IconEdit,
  IconLayoutGrid,
} from '@tabler/icons-react';
import {
  DEFAULT_CATEGORY,
  DEFAULT_TONE,
  TONE_CATEGORIES,
  getCategoryForTone,
  getToneOption,
} from '../lib/tones';
import type { ToneCategory } from '../lib/tones';

export type ToneMode = 'preset' | 'custom' | 'adjuster';

type ToneAdjusterKey = 'formality' | 'length' | 'emotion' | 'confidence';

interface ToneAdjusterConfig {
  label: string;
  leftLabel: string;
  rightLabel: string;
}

const TONE_ADJUSTER_CONFIG: Record<ToneAdjusterKey, ToneAdjusterConfig> = {
  formality: {
    label: 'Formality',
    leftLabel: 'Casual',
    rightLabel: 'Professional',
  },
  length: {
    label: 'Length',
    leftLabel: 'Concise',
    rightLabel: 'Detailed',
  },
  emotion: {
    label: 'Emotion',
    leftLabel: 'Neutral',
    rightLabel: 'Warm',
  },
  confidence: {
    label: 'Confidence',
    leftLabel: 'Humble',
    rightLabel: 'Assertive',
  },
};

const TONE_ADJUSTER_KEYS: ToneAdjusterKey[] = [
  'formality',
  'length',
  'emotion',
  'confidence',
];

const describeSliderValue = (
  value: number,
  leftLabel: string,
  rightLabel: string,
) => {
  if (value <= 20) return leftLabel;
  if (value < 40) return `${leftLabel} leaning`;
  if (value <= 60) return 'Balanced';
  if (value < 80) return `${rightLabel} leaning`;
  return rightLabel;
};

const buildAdjusterToneInstructions = (
  values: Record<ToneAdjusterKey, number>,
) =>
  TONE_ADJUSTER_KEYS.map((key) => {
    const config = TONE_ADJUSTER_CONFIG[key];
    return `${config.label}: ${describeSliderValue(values[key], config.leftLabel, config.rightLabel)}`;
  }).join('; ');

const buildAdjusterSummary = (values: Record<ToneAdjusterKey, number>) =>
  TONE_ADJUSTER_KEYS.map((key) => {
    const config = TONE_ADJUSTER_CONFIG[key];
    return `${config.label}: ${describeSliderValue(values[key], config.leftLabel, config.rightLabel)}`;
  }).join(' · ');

export const createToneSelectionState = (
  initialTone: string,
): ToneSelectionState => {
  const isPreset = Boolean(getToneOption(initialTone));
  return {
    tone: initialTone,
    mode: isPreset ? 'preset' : 'custom',
    customTone: isPreset ? '' : initialTone,
    isValid: true,
  };
};

export interface ToneSelectionState {
  tone: string;
  mode: ToneMode;
  customTone: string;
  isValid: boolean;
}

interface ToneSelectorProps {
  initialTone?: string;
  disabled?: boolean;
  onSelectionChange?: (selection: ToneSelectionState) => void;
  className?: string;
  collapsible?: boolean;
  defaultExpanded?: boolean;
  collapseSignal?: number;
}

const ToneSelector: React.FC<ToneSelectorProps> = ({
  initialTone = DEFAULT_TONE,
  disabled = false,
  onSelectionChange,
  className = '',
  collapsible = true,
  defaultExpanded = false,
  collapseSignal = 0,
}) => {
  const [tone, setTone] = useState(initialTone);
  const [activeCategory, setActiveCategory] = useState<ToneCategory>(
    () => getCategoryForTone(initialTone) ?? DEFAULT_CATEGORY,
  );
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [mode, setMode] = useState<ToneMode>(() => {
    const isPreset = Boolean(getToneOption(initialTone));
    return isPreset ? 'preset' : 'custom';
  });
  const [customTone, setCustomTone] = useState(() => {
    const isPreset = Boolean(getToneOption(initialTone));
    return isPreset ? '' : initialTone;
  });
  const [adjusterValues, setAdjusterValues] = useState<
    Record<ToneAdjusterKey, number>
  >({
    formality: 50,
    length: 50,
    emotion: 50,
    confidence: 50,
  });
  const isFirstRender = useRef(true);
  const currentToneValueRef = useRef(initialTone);

  useEffect(() => {
    if (initialTone === currentToneValueRef.current) {
      return;
    }

    currentToneValueRef.current = initialTone;
    const isPreset = Boolean(getToneOption(initialTone));

    if (isPreset) {
      setMode('preset');
      setTone(initialTone);
      setActiveCategory(getCategoryForTone(initialTone) ?? DEFAULT_CATEGORY);
    } else {
      setMode('custom');
      setCustomTone(initialTone);
      setTone(initialTone);
    }
  }, [initialTone]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    let finalTone = tone;
    let isValid = true;

    if (mode === 'custom') {
      finalTone = customTone.trim();
      isValid = finalTone.length > 0;
    } else if (mode === 'adjuster') {
      finalTone = buildAdjusterToneInstructions(adjusterValues);
    }

    currentToneValueRef.current = finalTone;

    onSelectionChange?.({
      tone: finalTone,
      mode,
      customTone,
      isValid,
    });
  }, [mode, tone, customTone, adjusterValues, onSelectionChange]);

  useEffect(() => {
    if (!collapsible) {
      return;
    }
    if (collapseSignal > 0) {
      setIsExpanded(false);
    }
  }, [collapseSignal, collapsible]);

  const categories = Object.values(TONE_CATEGORIES);
  const activeOptions = TONE_CATEGORIES[activeCategory]?.options || [];
  const currentToneOption = useMemo(
    () => (mode === 'preset' ? getToneOption(tone) : undefined),
    [tone, mode],
  );
  const defaultToneOption = useMemo(() => getToneOption(DEFAULT_TONE), []);
  const adjusterSummary = useMemo(
    () => buildAdjusterSummary(adjusterValues),
    [adjusterValues],
  );

  const toneSummaryLabel =
    mode === 'custom'
      ? 'Custom tone'
      : mode === 'adjuster'
        ? 'Tone adjuster'
        : (currentToneOption?.label ?? defaultToneOption?.label ?? 'Neutral');

  const toneSummaryDescription =
    mode === 'custom'
      ? customTone.trim() ||
        'Describe the voice, mood, or style you want to use.'
      : mode === 'adjuster'
        ? adjusterSummary
        : (currentToneOption?.description ?? defaultToneOption?.description);

  return (
    <div className={`space-y-4 ${className}`}>
      {collapsible && (
        <div className="flex items-start justify-between gap-4 rounded-md border border-gray-200 bg-gray-50 p-3">
          <div>
            <p className="text-sm font-medium text-gray-700">Tone & Style</p>
            <p className="text-sm text-gray-600">{toneSummaryLabel}</p>
            {toneSummaryDescription && !isExpanded && (
              <p className="mt-1 line-clamp-1 text-xs text-gray-500">
                {toneSummaryDescription}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="btn-secondary flex items-center gap-1 whitespace-nowrap text-sm"
            disabled={disabled}
          >
            {isExpanded ? (
              <>
                Hide options
                <IconChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                Change tone
                <IconChevronDown className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      )}

      {(!collapsible || isExpanded) && (
        <>
          <div className="animate-in fade-in slide-in-from-top-2 flex rounded-lg bg-gray-100 p-1 duration-200">
            <button
              type="button"
              onClick={() => setMode('preset')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-medium transition-all duration-200 ${
                mode === 'preset'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              disabled={disabled}
            >
              <IconLayoutGrid className="h-4 w-4" />
              Presets
            </button>
            <button
              type="button"
              onClick={() => setMode('adjuster')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-medium transition-all duration-200 ${
                mode === 'adjuster'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              disabled={disabled}
            >
              <IconAdjustments className="h-4 w-4" />
              Adjuster
            </button>
            <button
              type="button"
              onClick={() => setMode('custom')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-md py-1.5 text-sm font-medium transition-all duration-200 ${
                mode === 'custom'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              disabled={disabled}
            >
              <IconEdit className="h-4 w-4" />
              Custom
            </button>
          </div>

          <div className="animate-in fade-in slide-in-from-top-2 min-h-[250px] rounded-xl border border-gray-100 bg-white p-4 shadow-sm duration-200">
            {mode === 'preset' && (
              <div className="space-y-4">
                <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-2">
                  {categories.map((cat) => (
                    <button
                      type="button"
                      key={cat.key}
                      onClick={() => setActiveCategory(cat.key)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        activeCategory === cat.key
                          ? 'border border-blue-100 bg-blue-50 text-blue-700'
                          : 'border border-transparent bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                      disabled={disabled}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {activeOptions.map((opt) => {
                    const isSelected = tone === opt.value;
                    return (
                      <button
                        type="button"
                        key={opt.value}
                        onClick={() => setTone(opt.value)}
                        disabled={disabled}
                        className={`relative rounded-lg border p-3 text-left transition-all duration-200 hover:shadow-md ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/50 ring-1 ring-blue-500'
                            : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <div
                              className={`mb-1 text-sm font-semibold ${isSelected ? 'text-blue-900' : 'text-gray-900'}`}
                            >
                              {opt.label}
                            </div>
                            <div className="text-xs leading-relaxed text-gray-500">
                              {opt.description}
                            </div>
                          </div>
                          {isSelected && (
                            <IconCheck className="h-4 w-4 flex-shrink-0 text-blue-600" />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {mode === 'adjuster' && (
              <div className="space-y-6 pt-2">
                {TONE_ADJUSTER_KEYS.map((key) => {
                  const config = TONE_ADJUSTER_CONFIG[key];
                  const value = adjusterValues[key];
                  return (
                    <div key={key} className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-gray-700">
                          {config.label}
                        </span>
                        <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-600">
                          {describeSliderValue(
                            value,
                            config.leftLabel,
                            config.rightLabel,
                          )}
                        </span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="w-16 text-right text-xs font-medium text-gray-400">
                          {config.leftLabel}
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={10}
                          value={value}
                          onChange={(e) =>
                            setAdjusterValues((prev) => ({
                              ...prev,
                              [key]: Number(e.target.value),
                            }))
                          }
                          className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-gray-100 accent-blue-600 hover:accent-blue-700"
                          disabled={disabled}
                        />
                        <span className="w-16 text-xs font-medium text-gray-400">
                          {config.rightLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {mode === 'custom' && (
              <div className="space-y-4 pt-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Describe the perfect tone
                  </label>
                  <textarea
                    value={customTone}
                    onChange={(e) => setCustomTone(e.target.value)}
                    placeholder="e.g. Witty and sarcastic but still professional..."
                    className="h-32 w-full resize-none rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm transition-shadow focus:border-transparent focus:ring-2 focus:ring-blue-500"
                    disabled={disabled}
                  />
                  <p className="mt-2 flex items-center gap-1 text-xs text-gray-500">
                    <span className="inline-block h-1.5 w-1.5 rounded-full bg-blue-500"></span>
                    Be specific about the emotion, formality, and audience.
                  </p>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default ToneSelector;
