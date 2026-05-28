import { IconPaperclip } from '@tabler/icons-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_INPUT_CHARACTERS } from '../lib/attachments';
import { ACCEPTED_FILE_TYPES } from '../lib/fileProcessing';
import { isMobileDevice } from '../lib/device';
import { DEFAULT_TONE } from '../lib/tones';
import { useSidebar } from '../contexts/SidebarContext';
import { useAttachments } from '../hooks/useAttachments';
import AttachmentTray from './AttachmentTray';
import InputFormActions from './InputFormActions';
import ToneSelector, { createToneSelectionState } from './ToneSelector';
import type { ToneSelectionState } from './ToneSelector';

interface InputFormProps {
  onSubmit: (text: string, tone: string) => void;
  isLoading: boolean;
  onClear: () => void;
  inputLabel: string;
  placeholder: string;
  buttonText: string;
  loadingText?: string;
  showToneSelector?: boolean;
  initialTone?: string;
  initialValue?: string;
  onInputChange?: (value: string) => void;
  showClearButton?: boolean;
}

const InputForm: React.FC<InputFormProps> = ({
  onSubmit,
  isLoading,
  onClear,
  inputLabel,
  placeholder,
  buttonText,
  loadingText,
  showToneSelector = true,
  initialTone = DEFAULT_TONE,
  initialValue = '',
  onInputChange,
  showClearButton = true,
}) => {
  const [inputText, setInputText] = useState(initialValue);
  const [toneSelection, setToneSelection] = useState<ToneSelectionState>(() =>
    createToneSelectionState(initialTone),
  );
  const [resetSignal, setResetSignal] = useState(0);
  const [collapseSignal, setCollapseSignal] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previousInitialValue = useRef(initialValue);
  const userIsTyping = useRef(false);
  const { dismissSidebar } = useSidebar();
  const {
    attachments,
    attachmentNotice,
    readyAttachments,
    hasProcessingAttachments,
    handleFileSelection,
    removeAttachment,
    clearAttachments,
    buildSubmissionText,
  } = useAttachments();

  const charCount = inputText.length;
  const characterCountFormatter = useMemo(() => new Intl.NumberFormat(), []);
  const formattedCharCount = characterCountFormatter.format(charCount);
  const formattedMaxChars =
    characterCountFormatter.format(MAX_INPUT_CHARACTERS);
  const charLimitMessage =
    charCount > MAX_INPUT_CHARACTERS
      ? `Character limit exceeded (${formattedCharCount}/${formattedMaxChars})`
      : charCount === MAX_INPUT_CHARACTERS
        ? `Character limit reached (${formattedCharCount}/${formattedMaxChars})`
        : '\u00A0';
  const trimmedInput = inputText.trim();
  const isSubmitDisabled =
    (!trimmedInput && readyAttachments.length === 0) ||
    !toneSelection.isValid ||
    charCount > MAX_INPUT_CHARACTERS ||
    isLoading ||
    hasProcessingAttachments;
  const textareaPaddingBottomClass = attachments.length > 0 ? 'pb-32' : 'pb-16';

  useEffect(() => {
    if (textareaRef.current && !isMobileDevice()) {
      textareaRef.current.focus();
    }
  }, []);

  useEffect(() => {
    if (
      previousInitialValue.current !== initialValue &&
      !userIsTyping.current
    ) {
      setInputText(initialValue);
    }

    previousInitialValue.current = initialValue;
  }, [initialValue]);

  useEffect(() => {
    setToneSelection((previous) => {
      if (previous.tone === initialTone) {
        return previous;
      }

      return createToneSelectionState(initialTone);
    });
  }, [initialTone]);

  useEffect(() => {
    onInputChange?.(inputText);
  }, [inputText, onInputChange]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    if (isLoading) {
      return;
    }

    const submissionText = buildSubmissionText(inputText);

    if (!submissionText) {
      return;
    }

    onSubmit(submissionText, toneSelection.tone);
    setCollapseSignal((previous) => previous + 1);
    dismissSidebar();
  };

  const handleClear = () => {
    setInputText('');
    setToneSelection(createToneSelectionState(initialTone));
    setResetSignal((previous) => previous + 1);
    clearAttachments();
    onClear();

    if (textareaRef.current) {
      textareaRef.current.focus();
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="input-text"
          className="mb-2 block text-sm font-medium text-gray-700"
        >
          {inputLabel}
        </label>
        <div className="relative">
          <textarea
            ref={textareaRef}
            id="input-text"
            value={inputText}
            onChange={(event) => {
              userIsTyping.current = true;
              setInputText(event.target.value);
              setTimeout(() => {
                userIsTyping.current = false;
              }, 100);
            }}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                handleSubmit(event);
              }
            }}
            placeholder={placeholder}
            className={`input-field min-h-[160px] ${textareaPaddingBottomClass}`}
            disabled={isLoading}
          />

          <AttachmentTray
            attachments={attachments}
            isLoading={isLoading}
            onRemove={(id) => {
              removeAttachment(id);

              if (fileInputRef.current) {
                fileInputRef.current.value = '';
              }
            }}
          />

          <div className="absolute bottom-3 left-3 z-10">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-secondary inline-flex items-center gap-1.5 text-sm"
              disabled={isLoading}
            >
              <IconPaperclip className="h-3 w-3" />
              Attach
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-col items-end text-right">
          <span
            className={`text-sm ${
              charCount > MAX_INPUT_CHARACTERS
                ? 'font-medium text-red-600'
                : charCount === MAX_INPUT_CHARACTERS
                  ? 'font-medium text-amber-600'
                  : 'text-gray-500'
            }`}
          >
            {charLimitMessage}
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_FILE_TYPES}
          className="hidden"
          onChange={(event) => {
            handleFileSelection(event.target.files);

            if (fileInputRef.current) {
              fileInputRef.current.value = '';
            }
          }}
          disabled={isLoading}
        />

        {attachmentNotice && (
          <p className="mt-2 text-sm text-red-600" role="alert">
            {attachmentNotice}
          </p>
        )}
      </div>

      {showToneSelector && (
        <ToneSelector
          key={resetSignal}
          initialTone={initialTone}
          onSelectionChange={setToneSelection}
          disabled={isLoading}
          collapseSignal={collapseSignal}
        />
      )}

      <InputFormActions
        isLoading={isLoading}
        isSubmitDisabled={isSubmitDisabled}
        buttonText={buttonText}
        loadingText={loadingText}
        showClearButton={showClearButton}
        onClear={handleClear}
      />
    </form>
  );
};

export default InputForm;
