import type { FC, RefObject } from 'react';
import type { ResponseHistoryEntry } from '../lib/responseHistory';

interface OutputResponseDisplayProps {
  isEditing: boolean;
  customText: string;
  onCustomTextChange: (value: string) => void;
  editTextareaRef: RefObject<HTMLTextAreaElement | null>;
  responseHistory: ResponseHistoryEntry[];
  currentResponseIndex: number;
  newResponseIds: Set<string>;
  onSelectResponse: (index: number) => void;
}

const OutputResponseDisplay: FC<OutputResponseDisplayProps> = ({
  isEditing,
  customText,
  onCustomTextChange,
  editTextareaRef,
  responseHistory,
  currentResponseIndex,
  newResponseIds,
  onSelectResponse,
}) => {
  if (isEditing) {
    return (
      <textarea
        ref={editTextareaRef}
        value={customText}
        onChange={(event) => onCustomTextChange(event.target.value)}
        className="min-h-[180px] w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-800 shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-300"
      />
    );
  }

  if (responseHistory.length > 1) {
    return (
      <div className="space-y-4">
        {responseHistory.map((response, index) => {
          const isSelected = currentResponseIndex === index;
          const displayText = isSelected ? customText : response.text;
          const isOriginal = index === responseHistory.length - 1;
          const isNew = newResponseIds.has(response.id) && !isOriginal;

          return (
            <div
              key={response.id}
              className="response-card w-full p-0.5"
              role="button"
              tabIndex={0}
              onClick={() => onSelectResponse(index)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectResponse(index);
                }
              }}
            >
              <div
                className={`relative cursor-pointer rounded-xl p-[2px] shadow-sm transition-all ${
                  isSelected
                    ? 'bg-gradient-to-br from-indigo-100 via-white to-purple-100 ring-2 ring-indigo-400'
                    : 'bg-gradient-to-br from-gray-100 via-white to-gray-100 hover:from-indigo-50 hover:to-purple-50'
                }`}
              >
                <div className="relative min-h-[180px] overflow-hidden rounded-[0.7rem] bg-white p-5">
                  {(isNew || isOriginal) && (
                    <div
                      className={`absolute right-3 top-3 rounded px-2.5 py-1 text-xs font-semibold ${
                        isNew
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {isNew ? 'New' : 'Original'}
                    </div>
                  )}
                  {isSelected && (
                    <>
                      <div
                        className="pointer-events-none absolute -top-10 right-6 h-20 w-20 rounded-full bg-indigo-100/60 blur-lg"
                        aria-hidden="true"
                      />
                      <div
                        className="pointer-events-none absolute -bottom-12 left-4 h-24 w-24 rounded-full bg-purple-100/50 blur-xl"
                        aria-hidden="true"
                      />
                    </>
                  )}
                  <div className="relative whitespace-pre-wrap text-[15px] leading-relaxed text-black">
                    {displayText}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-indigo-100 via-white to-purple-100 p-[1px] shadow-sm">
      <div className="relative overflow-hidden rounded-[0.7rem] bg-white p-5">
        <div
          className="pointer-events-none absolute -top-10 right-6 h-20 w-20 rounded-full bg-indigo-100/60 blur-lg"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-12 left-4 h-24 w-24 rounded-full bg-purple-100/50 blur-xl"
          aria-hidden="true"
        />
        <div className="relative whitespace-pre-wrap text-[15px] leading-relaxed text-black">
          {customText}
        </div>
      </div>
    </div>
  );
};

export default OutputResponseDisplay;
