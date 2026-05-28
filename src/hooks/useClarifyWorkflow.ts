import { useCallback, useReducer, useRef, type MutableRefObject } from 'react';
import { ClarifyApiError, clarifyText } from '../lib/api';
import type { ResponseHistoryEntry } from '../lib/responseHistory';
import {
  clarifyWorkflowReducer,
  createInitialClarifyWorkflowState,
} from './clarifyWorkflowReducer';

interface UseClarifyWorkflowOptions {
  defaultTone: string;
}

interface NormalizedWorkflowError {
  message: string;
  code: string | null;
  requestId: string | null;
}

function normalizeWorkflowError(
  error: unknown,
  fallbackMessage: string,
): NormalizedWorkflowError {
  if (error instanceof ClarifyApiError) {
    return {
      message: error.message,
      code: error.code ?? null,
      requestId: error.requestId ?? null,
    };
  }

  return {
    message: error instanceof Error ? error.message : fallbackMessage,
    code: 'CLIENT_ERROR',
    requestId: null,
  };
}

function buildResponseHistoryItems(
  texts: string[],
  requestCounterRef: MutableRefObject<number>,
): ResponseHistoryEntry[] {
  return texts.map((text) => {
    requestCounterRef.current += 1;

    return {
      id: `response-${requestCounterRef.current}`,
      text,
    };
  });
}

export function useClarifyWorkflow({ defaultTone }: UseClarifyWorkflowOptions) {
  const requestCounterRef = useRef(0);
  const [state, dispatch] = useReducer(
    clarifyWorkflowReducer,
    defaultTone,
    createInitialClarifyWorkflowState,
  );

  const setInputValue = useCallback((value: string) => {
    dispatch({ type: 'inputChanged', value });
  }, []);

  const dismissOutput = useCallback(() => {
    dispatch({ type: 'dismissOutput' });
  }, []);

  const clear = useCallback(() => {
    dispatch({ type: 'clear', defaultTone });
  }, [defaultTone]);

  const submit = useCallback(async (text: string, tone: string) => {
    dispatch({ type: 'submitStarted', text, tone });

    try {
      const result = await clarifyText(text, tone);
      const responseHistory = buildResponseHistoryItems(
        [result.text],
        requestCounterRef,
      );

      dispatch({
        type: 'submitSucceeded',
        outputText: result.text,
        requestId: result.requestId ?? null,
        responseHistory,
      });

      return true;
    } catch (error) {
      const normalizedError = normalizeWorkflowError(
        error,
        'Unable to clarify the provided content.',
      );

      dispatch({
        type: 'submitFailed',
        error: normalizedError.message,
        errorCode: normalizedError.code,
        requestId: normalizedError.requestId,
      });

      return false;
    }
  }, []);

  const retry = useCallback(async () => {
    if (!state.lastInput) {
      return false;
    }

    return await submit(state.lastInput, state.lastTone);
  }, [state.lastInput, state.lastTone, submit]);

  const regenerate = useCallback(
    async (count: number) => {
      if (!state.lastInput) {
        return false;
      }

      dispatch({ type: 'regenerateStarted' });

      try {
        const results = await Promise.all(
          Array.from({ length: count }, () =>
            clarifyText(state.lastInput, state.lastTone),
          ),
        );

        const successfulResults = results.filter((result) =>
          result.text.trim(),
        );

        if (successfulResults.length === 0) {
          dispatch({
            type: 'regenerateFailed',
            error: 'Failed to generate responses.',
            errorCode: 'NO_RESPONSE',
            requestId: null,
          });

          return false;
        }

        const responseHistory = buildResponseHistoryItems(
          successfulResults.map((result) => result.text),
          requestCounterRef,
        );

        dispatch({
          type: 'regenerateSucceeded',
          outputText: successfulResults[0].text,
          requestId: successfulResults[0].requestId ?? null,
          responseHistory,
        });

        return true;
      } catch (error) {
        const normalizedError = normalizeWorkflowError(
          error,
          'Unable to regenerate the response.',
        );

        dispatch({
          type: 'regenerateFailed',
          error: normalizedError.message,
          errorCode: normalizedError.code,
          requestId: normalizedError.requestId,
        });

        return false;
      }
    },
    [state.lastInput, state.lastTone],
  );

  const isLoading = state.status === 'loading';
  const hasOutputContent = Boolean(
    state.outputText || state.error || state.status === 'loading',
  );
  const shouldShowOutputPanel = hasOutputContent && !state.isOutputDismissed;

  return {
    status: state.status,
    inputValue: state.inputValue,
    outputText: state.outputText,
    error: state.error,
    errorCode: state.errorCode,
    requestId: state.requestId,
    isLoading,
    lastInput: state.lastInput,
    lastTone: state.lastTone,
    responseHistory: state.responseHistory,
    shouldShowOutputPanel,
    setInputValue,
    submit,
    retry,
    regenerate,
    clear,
    dismissOutput,
  };
}
