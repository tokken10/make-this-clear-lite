import { useEffect, useMemo, useRef, useState } from 'react';
import type { ResponseHistoryEntry } from '../lib/responseHistory';
import { formatAIResponseText } from '../lib/textFormatting';

interface UseOutputPanelStateOptions {
  outputText: string;
  responseHistory: ResponseHistoryEntry[];
}

export function useOutputPanelState({
  outputText,
  responseHistory,
}: UseOutputPanelStateOptions) {
  const formattedOutputText = useMemo(
    () => formatAIResponseText(outputText),
    [outputText],
  );
  const [copied, setCopied] = useState(false);
  const [customText, setCustomText] = useState(formattedOutputText);
  const [isEditing, setIsEditing] = useState(false);
  const [showComparison, setShowComparison] = useState(false);
  const [showRegenerateOptions, setShowRegenerateOptions] = useState(false);
  const [currentResponseIndex, setCurrentResponseIndex] = useState(0);
  const [newResponseIds, setNewResponseIds] = useState<Set<string>>(new Set());
  const editTextareaRef = useRef<HTMLTextAreaElement>(null);
  const previousHistoryLengthRef = useRef(0);

  useEffect(() => {
    setCustomText(formattedOutputText);
    setIsEditing(false);
    setShowComparison(false);
    setShowRegenerateOptions(false);
    setCurrentResponseIndex(0);
  }, [formattedOutputText]);

  useEffect(() => {
    if (isEditing && editTextareaRef.current) {
      editTextareaRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    if (responseHistory.length > previousHistoryLengthRef.current) {
      const numberOfNewResponses =
        responseHistory.length - previousHistoryLengthRef.current;
      const nextIds = new Set(newResponseIds);

      responseHistory.slice(0, numberOfNewResponses).forEach((response) => {
        nextIds.add(response.id);
      });

      setNewResponseIds(nextIds);
    }

    previousHistoryLengthRef.current = responseHistory.length;
  }, [newResponseIds, responseHistory]);

  const hasOutput = Boolean(customText.trim());

  const handleCopy = async () => {
    const textToCopy =
      customText.trim().length > 0 ? customText : formattedOutputText;

    if (!textToCopy) {
      return;
    }

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch (copyError) {
      console.error('Failed to copy text:', copyError);
    }
  };

  const handleSelectResponse = (index: number) => {
    setCurrentResponseIndex(index);
    setCustomText(responseHistory[index].text);
    setShowComparison(false);
    setShowRegenerateOptions(false);
    setIsEditing(false);
  };

  const toggleEditing = () => {
    setIsEditing((previous) => !previous);

    if (isEditing) {
      setShowComparison(false);
    }
  };

  const toggleComparison = () => {
    setShowComparison((previous) => !previous);

    if (!showComparison) {
      setIsEditing(false);
    }
  };

  const toggleRegenerateOptions = () => {
    setShowRegenerateOptions((previous) => !previous);
  };

  const closeRegenerateOptions = () => {
    setShowRegenerateOptions(false);
  };

  return {
    formattedOutputText,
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
  };
}
