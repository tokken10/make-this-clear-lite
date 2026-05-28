import type { FC } from 'react';
import type { ResponseHistoryEntry } from '../lib/responseHistory';
import BeforeAfterComparison from './BeforeAfterComparison';
import OutputPanelActions from './OutputPanelActions';
import OutputPanelError from './OutputPanelError';
import OutputPanelHeader from './OutputPanelHeader';
import OutputResponseDisplay from './OutputResponseDisplay';
import { useOutputPanelState } from '../hooks/useOutputPanelState';

interface OutputPanelProps {
  outputText: string;
  originalText: string;
  error?: string | null;
  errorCode?: string | null;
  requestId?: string | null;
  isLoading: boolean;
  responseHistory?: ResponseHistoryEntry[];
  outputTitle?: string;
  errorHeading?: string;
  onDismiss?: () => void;
  isVisible?: boolean;
  onRetry?: () => void;
  onRegenerate?: (count: number) => void;
}

const OutputPanel: FC<OutputPanelProps> = ({
  outputText,
  originalText,
  error,
  errorCode,
  requestId,
  isLoading,
  responseHistory = [],
  outputTitle,
  errorHeading,
  onDismiss,
  isVisible = true,
  onRetry,
  onRegenerate,
}) => {
  const {
    copied,
    customText,
    isEditing,
    showComparison,
    showRegenerateOptions,
    currentResponseIndex,
    newResponseIds,
    editTextareaRef,
    hasOutput,
    setCustomText,
    handleCopy,
    handleSelectResponse,
    toggleEditing,
    toggleComparison,
    toggleRegenerateOptions,
    closeRegenerateOptions,
  } = useOutputPanelState({
    outputText,
    responseHistory,
  });
  const resolvedOutputTitle = outputTitle ?? 'Clarified Text';
  const resolvedErrorHeading =
    errorHeading ?? 'Error occurred while processing text';

  if (!isVisible) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-1/4 rounded bg-gray-200"></div>
          <div className="space-y-2">
            <div className="h-4 rounded bg-gray-200"></div>
            <div className="h-4 w-5/6 rounded bg-gray-200"></div>
            <div className="h-4 w-4/6 rounded bg-gray-200"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <OutputPanelError
        error={error}
        errorCode={errorCode}
        requestId={requestId}
        errorHeading={resolvedErrorHeading}
        onRetry={onRetry}
      />
    );
  }

  if (!hasOutput) {
    return null;
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-6">
      <OutputPanelHeader
        title={resolvedOutputTitle}
        hasEditableOutput={hasOutput || isEditing}
        isEditing={isEditing}
        onToggleEditing={toggleEditing}
        onDismiss={onDismiss}
      />

      <OutputResponseDisplay
        isEditing={isEditing}
        customText={customText}
        onCustomTextChange={setCustomText}
        editTextareaRef={editTextareaRef}
        responseHistory={responseHistory}
        currentResponseIndex={currentResponseIndex}
        newResponseIds={newResponseIds}
        onSelectResponse={handleSelectResponse}
      />

      {isEditing && (
        <p className="mt-2 text-xs text-gray-500">
          Make any tweaks you need, then tap the checkmark to keep your edits.
        </p>
      )}

      <OutputPanelActions
        originalText={originalText}
        customText={customText}
        showComparison={showComparison}
        onToggleComparison={toggleComparison}
        onRegenerate={onRegenerate}
        showRegenerateOptions={showRegenerateOptions}
        onToggleRegenerateOptions={toggleRegenerateOptions}
        onCloseRegenerateOptions={closeRegenerateOptions}
        copied={copied}
        onCopy={handleCopy}
      />

      {showComparison && originalText && (
        <div className="mt-6">
          <BeforeAfterComparison
            originalText={originalText}
            modifiedText={customText}
          />
        </div>
      )}
    </div>
  );
};

export default OutputPanel;
