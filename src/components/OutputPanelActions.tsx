import type { FC } from 'react';

interface OutputPanelActionsProps {
  originalText: string;
  customText: string;
  showComparison: boolean;
  onToggleComparison: () => void;
  onRegenerate?: (count: number) => void;
  showRegenerateOptions: boolean;
  onToggleRegenerateOptions: () => void;
  onCloseRegenerateOptions: () => void;
  copied: boolean;
  onCopy: () => void;
}

const OutputPanelActions: FC<OutputPanelActionsProps> = ({
  originalText,
  customText,
  showComparison,
  onToggleComparison,
  onRegenerate,
  showRegenerateOptions,
  onToggleRegenerateOptions,
  onCloseRegenerateOptions,
  copied,
  onCopy,
}) => {
  return (
    <div className="mt-4 flex flex-col gap-2">
      <div className="flex w-full flex-row items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
        {originalText.trim() && customText.trim() && (
          <button
            type="button"
            aria-label={
              showComparison ? 'Hide comparison view' : 'Show comparison view'
            }
            onClick={onToggleComparison}
            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-sm font-medium shadow-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2 sm:flex-initial ${
              showComparison
                ? 'border-purple-300 bg-purple-50 text-purple-700 hover:bg-purple-100 focus:ring-purple-500'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-blue-500'
            }`}
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="3" y="3" width="8" height="18" rx="1" />
              <rect x="13" y="3" width="8" height="18" rx="1" />
            </svg>
            <span className="hidden sm:inline">
              {showComparison ? 'Hide Compare' : 'Compare'}
            </span>
          </button>
        )}

        {onRegenerate && (
          <div className="relative flex-1 sm:flex-initial">
            <button
              type="button"
              aria-label="Regenerate responses"
              onClick={onToggleRegenerateOptions}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M21 4v6h-6" />
                <path d="M3 20v-6h6" />
                <path d="M5.5 9.5a7 7 0 0112.5-2.5l2 3" />
                <path d="M18.5 14.5a7 7 0 01-12.5 2.5l-2-3" />
              </svg>
              <span className="hidden sm:inline">Regenerate</span>
            </button>
            {showRegenerateOptions && (
              <div className="absolute left-0 top-full z-10 mt-2 w-64 max-w-[calc(100vw-2rem)]">
                <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xl ring-1 ring-gray-100">
                  <div className="p-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRegenerate(1);
                        onCloseRegenerateOptions();
                      }}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold text-gray-800 transition hover:bg-gray-50 hover:text-blue-700 focus:bg-gray-50 focus:outline-none"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50 text-blue-600">
                        1
                      </span>
                      <span>Generate 1 response</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onRegenerate(2);
                        onCloseRegenerateOptions();
                      }}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-semibold text-gray-800 transition hover:bg-gray-50 hover:text-blue-700 focus:bg-gray-50 focus:outline-none"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-blue-100 bg-blue-50 text-blue-600">
                        2
                      </span>
                      <span>Generate 2 responses</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          aria-label={
            copied ? 'Text copied to clipboard' : 'Copy clarified text'
          }
          onClick={() => void onCopy()}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:flex-initial"
        >
          {copied ? (
            <>
              <svg
                className="h-4 w-4 text-green-500"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
              <span className="hidden sm:inline">Copied!</span>
            </>
          ) : (
            <>
              <svg
                className="h-4 w-4 text-gray-400"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
              </svg>
              <span className="hidden sm:inline">Copy</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default OutputPanelActions;
