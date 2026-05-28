import type { FC } from 'react';

interface OutputPanelHeaderProps {
  title: string;
  hasEditableOutput: boolean;
  isEditing: boolean;
  onToggleEditing: () => void;
  onDismiss?: () => void;
}

const OutputPanelHeader: FC<OutputPanelHeaderProps> = ({
  title,
  hasEditableOutput,
  isEditing,
  onToggleEditing,
  onDismiss,
}) => {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <h3 className="text-lg font-medium text-gray-900">{title}</h3>
      <div className="flex items-center gap-2">
        {hasEditableOutput && (
          <button
            type="button"
            onClick={onToggleEditing}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${
              isEditing
                ? 'border-indigo-200 bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                : 'border-gray-200 bg-white text-gray-500 hover:bg-gray-50 hover:text-gray-700'
            }`}
            aria-label={isEditing ? 'Finish editing text' : 'Edit text'}
          >
            {isEditing ? (
              <svg
                className="h-4 w-4"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 10.5l3 3 7-7" />
              </svg>
            ) : (
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12.1 5.1l6.8 6.8" />
                <path d="M17.4 3.4a2.4 2.4 0 013.4 3.4L7.8 19.8 3 21l1.2-4.8L17.4 3.4z" />
              </svg>
            )}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 bg-red-50 text-red-600 transition hover:bg-red-100 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
            aria-label="Dismiss output box"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

export default OutputPanelHeader;
