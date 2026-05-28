import React, { useMemo } from 'react';
import {
  calculateMetrics,
  calculateWordDiff,
  groupDiffSegments,
  type DiffSegment,
} from '../lib/textDiff';

interface BeforeAfterComparisonProps {
  originalText: string;
  modifiedText: string;
}

const BeforeAfterComparison: React.FC<BeforeAfterComparisonProps> = ({
  originalText,
  modifiedText,
}) => {
  const metrics = useMemo(
    () => calculateMetrics(originalText, modifiedText),
    [originalText, modifiedText],
  );
  const diff = useMemo(
    () => groupDiffSegments(calculateWordDiff(originalText, modifiedText)),
    [originalText, modifiedText],
  );

  const renderDiffText = (segments: DiffSegment[], type: 'before' | 'after') =>
    segments.map((segment, index) => {
      if (type === 'before' && segment.type === 'added') {
        return null;
      }
      if (type === 'after' && segment.type === 'removed') {
        return null;
      }

      const isHighlighted = segment.type !== 'unchanged';
      const highlightClass =
        segment.type === 'added'
          ? 'border-b-2 border-green-400 bg-green-100 text-green-900'
          : segment.type === 'removed'
            ? 'border-b-2 border-red-400 bg-red-100 text-red-900 line-through'
            : '';

      return (
        <span
          key={`${type}-${index}`}
          className={isHighlighted ? highlightClass : ''}
        >
          {segment.value}
        </span>
      );
    });

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-indigo-100 bg-gradient-to-r from-indigo-50 to-purple-50 p-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="text-center">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Length Change
            </div>
            <div
              className={`text-2xl font-bold ${metrics.lengthChange < 0 ? 'text-green-600' : metrics.lengthChange > 0 ? 'text-orange-600' : 'text-gray-600'}`}
            >
              {metrics.lengthChange > 0 ? '+' : ''}
              {metrics.lengthChange}%
            </div>
            <div className="mt-0.5 text-xs text-gray-500">
              {metrics.wordCountChange > 0 ? '+' : ''}
              {metrics.wordCountChange} words
            </div>
          </div>
          <div className="text-center">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Clarity Score
            </div>
            <div className="text-2xl font-bold text-indigo-600">
              {metrics.clarityScore}/100
            </div>
            <div className="mt-0.5 text-xs text-gray-500">
              readability index
            </div>
          </div>
          <div className="col-span-2 text-center sm:col-span-1">
            <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-600">
              Improvement
            </div>
            <div
              className={`text-2xl font-bold ${metrics.readabilityImprovement > 0 ? 'text-green-600' : metrics.readabilityImprovement < 0 ? 'text-red-600' : 'text-gray-600'}`}
            >
              {metrics.readabilityImprovement > 0 ? '+' : ''}
              {metrics.readabilityImprovement}%
            </div>
            <div className="mt-0.5 text-xs text-gray-500">vs original</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-red-500"></div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
              Before
            </h4>
          </div>
          <div className="min-h-[200px] rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-gray-900">
              {renderDiffText(diff, 'before')}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-green-500"></div>
            <h4 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
              After
            </h4>
          </div>
          <div className="min-h-[200px] rounded-lg border border-indigo-200 bg-white p-4 shadow-sm ring-2 ring-indigo-100">
            <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-gray-900">
              {renderDiffText(diff, 'after')}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-600">
        <div className="flex items-center gap-2">
          <span className="inline-block rounded border-b-2 border-green-400 bg-green-100 px-2 py-0.5 text-green-900">
            Added
          </span>
          <span>New or improved text</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-block rounded border-b-2 border-red-400 bg-red-100 px-2 py-0.5 text-red-900 line-through">
            Removed
          </span>
          <span>Deleted or replaced text</span>
        </div>
      </div>
    </div>
  );
};

export default BeforeAfterComparison;
