import type { FC } from 'react';
import { IconLoader2, IconX } from '@tabler/icons-react';

interface InputFormActionsProps {
  isLoading: boolean;
  isSubmitDisabled: boolean;
  buttonText: string;
  loadingText?: string;
  showClearButton: boolean;
  onClear: () => void;
}

const InputFormActions: FC<InputFormActionsProps> = ({
  isLoading,
  isSubmitDisabled,
  buttonText,
  loadingText,
  showClearButton,
  onClear,
}) => {
  return (
    <>
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={isSubmitDisabled}
          className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isLoading ? (
            <div className="flex items-center justify-center">
              <IconLoader2 className="mr-2 h-4 w-4 animate-spin rounded-full" />
              {loadingText ?? 'Processing...'}
            </div>
          ) : (
            buttonText
          )}
        </button>
        {showClearButton && (
          <button
            type="button"
            onClick={onClear}
            disabled={isLoading}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-100 hover:text-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <IconX className="h-4 w-4" />
            Clear All
          </button>
        )}
      </div>

      <div className="text-center text-xs text-gray-500">
        <kbd className="rounded bg-gray-100 px-1 py-0.5 text-xs">⌘</kbd> +{' '}
        <kbd className="rounded bg-gray-100 px-1 py-0.5 text-xs">Enter</kbd> to
        submit
      </div>
    </>
  );
};

export default InputFormActions;
