import { describe, expect, it } from 'vitest';
import type { ResponseHistoryEntry } from '../lib/responseHistory';
import {
  clarifyWorkflowReducer,
  createInitialClarifyWorkflowState,
} from './clarifyWorkflowReducer';

function createResponseHistoryItem(
  id: string,
  text: string,
): ResponseHistoryEntry {
  return {
    id,
    text,
  };
}

describe('clarifyWorkflowReducer', () => {
  it('starts a submit request with explicit loading state', () => {
    const initialState = createInitialClarifyWorkflowState('neutral');

    const nextState = clarifyWorkflowReducer(initialState, {
      type: 'submitStarted',
      text: 'Draft input',
      tone: 'friendly',
    });

    expect(nextState.status).toBe('loading');
    expect(nextState.lastInput).toBe('Draft input');
    expect(nextState.lastTone).toBe('friendly');
    expect(nextState.outputText).toBe('');
    expect(nextState.responseHistory).toEqual([]);
  });

  it('prepends regenerated responses while preserving prior history', () => {
    const initialState = {
      ...createInitialClarifyWorkflowState('neutral'),
      status: 'success' as const,
      outputText: 'Original response',
      responseHistory: [
        createResponseHistoryItem('response-1', 'Original response'),
      ],
    };

    const nextState = clarifyWorkflowReducer(initialState, {
      type: 'regenerateSucceeded',
      outputText: 'New response',
      requestId: 'req-2',
      responseHistory: [
        createResponseHistoryItem('response-2', 'New response'),
      ],
    });

    expect(nextState.status).toBe('success');
    expect(nextState.outputText).toBe('New response');
    expect(nextState.responseHistory.map((item) => item.id)).toEqual([
      'response-2',
      'response-1',
    ]);
  });

  it('clears back to the initial workflow state', () => {
    const state = {
      ...createInitialClarifyWorkflowState('neutral'),
      status: 'error' as const,
      inputValue: 'Draft input',
      error: 'Something failed',
      errorCode: 'CLIENT_ERROR',
      lastInput: 'Draft input',
      lastTone: 'friendly',
      isOutputDismissed: true,
      responseHistory: [
        createResponseHistoryItem('response-1', 'Old response'),
      ],
    };

    const nextState = clarifyWorkflowReducer(state, {
      type: 'clear',
      defaultTone: 'neutral',
    });

    expect(nextState).toEqual(createInitialClarifyWorkflowState('neutral'));
  });
});
