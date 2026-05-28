import type { ResponseHistoryEntry } from '../lib/responseHistory';

export type ClarifyWorkflowStatus = 'idle' | 'loading' | 'success' | 'error';

export interface ClarifyWorkflowState {
  status: ClarifyWorkflowStatus;
  inputValue: string;
  outputText: string;
  error: string | null;
  errorCode: string | null;
  requestId: string | null;
  lastInput: string;
  lastTone: string;
  isOutputDismissed: boolean;
  responseHistory: ResponseHistoryEntry[];
}

export type ClarifyWorkflowAction =
  | { type: 'inputChanged'; value: string }
  | { type: 'submitStarted'; text: string; tone: string }
  | {
      type: 'submitSucceeded';
      outputText: string;
      requestId: string | null;
      responseHistory: ResponseHistoryEntry[];
    }
  | {
      type: 'submitFailed';
      error: string;
      errorCode: string | null;
      requestId: string | null;
    }
  | { type: 'regenerateStarted' }
  | {
      type: 'regenerateSucceeded';
      outputText: string;
      requestId: string | null;
      responseHistory: ResponseHistoryEntry[];
    }
  | {
      type: 'regenerateFailed';
      error: string;
      errorCode: string | null;
      requestId: string | null;
    }
  | { type: 'dismissOutput' }
  | { type: 'clear'; defaultTone: string };

export function createInitialClarifyWorkflowState(
  defaultTone: string,
): ClarifyWorkflowState {
  return {
    status: 'idle',
    inputValue: '',
    outputText: '',
    error: null,
    errorCode: null,
    requestId: null,
    lastInput: '',
    lastTone: defaultTone,
    isOutputDismissed: false,
    responseHistory: [],
  };
}

export function clarifyWorkflowReducer(
  state: ClarifyWorkflowState,
  action: ClarifyWorkflowAction,
): ClarifyWorkflowState {
  switch (action.type) {
    case 'inputChanged':
      return {
        ...state,
        inputValue: action.value,
      };
    case 'submitStarted':
      return {
        ...state,
        status: 'loading',
        error: null,
        errorCode: null,
        requestId: null,
        outputText: '',
        responseHistory: [],
        lastInput: action.text,
        lastTone: action.tone,
        isOutputDismissed: false,
      };
    case 'submitSucceeded':
      return {
        ...state,
        status: 'success',
        outputText: action.outputText,
        requestId: action.requestId,
        responseHistory: action.responseHistory,
      };
    case 'submitFailed':
      return {
        ...state,
        status: 'error',
        error: action.error,
        errorCode: action.errorCode,
        requestId: action.requestId,
      };
    case 'regenerateStarted':
      return {
        ...state,
        status: 'loading',
        error: null,
        errorCode: null,
        requestId: null,
        isOutputDismissed: false,
      };
    case 'regenerateSucceeded':
      return {
        ...state,
        status: 'success',
        outputText: action.outputText,
        requestId: action.requestId,
        responseHistory: [...action.responseHistory, ...state.responseHistory],
      };
    case 'regenerateFailed':
      return {
        ...state,
        status: 'error',
        error: action.error,
        errorCode: action.errorCode,
        requestId: action.requestId,
      };
    case 'dismissOutput':
      return {
        ...state,
        isOutputDismissed: true,
      };
    case 'clear':
      return createInitialClarifyWorkflowState(action.defaultTone);
    default:
      return state;
  }
}
