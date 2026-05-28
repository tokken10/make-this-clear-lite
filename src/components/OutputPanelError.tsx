import type { FC } from 'react';

interface OutputPanelErrorProps {
  error: string;
  errorCode?: string | null;
  requestId?: string | null;
  errorHeading: string;
  onRetry?: () => void;
}

const OutputPanelError: FC<OutputPanelErrorProps> = ({
  error,
  errorCode,
  requestId,
  errorHeading,
  onRetry,
}) => {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-6">
      <div className="flex items-start space-x-3">
        <div className="flex-shrink-0">
          <svg
            className="h-5 w-5 text-red-400"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
              clipRule="evenodd"
            />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="mb-2 text-sm font-medium text-red-800">
            {errorHeading}
          </h3>
          <p className="mb-3 text-sm text-red-700">{error}</p>
          {(errorCode || requestId) && (
            <p className="mb-3 text-xs text-red-600">
              {errorCode ? `Code: ${errorCode}` : null}
              {errorCode && requestId ? ' · ' : null}
              {requestId ? `Request ID: ${requestId}` : null}
            </p>
          )}
          {onRetry && (
            <button onClick={onRetry} className="btn-primary px-3 py-1 text-sm">
              Try Again
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OutputPanelError;
