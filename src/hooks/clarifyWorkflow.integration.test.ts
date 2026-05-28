/**
 * Integration tests for the clarify workflow.
 *
 * These tests drive the reducer + normalizeWorkflowError logic through the
 * clarifyWorkflowReducer directly (no DOM, no React) and the clarifyText API
 * integration via mocked fetch, exercising submit, retry, and regenerate flows.
 *
 * Component-level interaction is covered separately in InputForm.test.tsx and
 * OutputPanel.test.tsx which run in a jsdom environment.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clarifyWorkflowReducer,
  createInitialClarifyWorkflowState,
  type ClarifyWorkflowState,
} from './clarifyWorkflowReducer';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

function idle(): ClarifyWorkflowState {
  return createInitialClarifyWorkflowState('neutral');
}

// ---------------------------------------------------------------------------
// Submit flow — reducer state transitions
// ---------------------------------------------------------------------------

describe('submit flow — reducer state transitions', () => {
  it('transitions idle → loading on submitStarted', () => {
    const next = clarifyWorkflowReducer(idle(), {
      type: 'submitStarted',
      text: 'Draft',
      tone: 'friendly',
    });
    expect(next.status).toBe('loading');
    expect(next.lastInput).toBe('Draft');
    expect(next.lastTone).toBe('friendly');
    expect(next.outputText).toBe('');
    expect(next.error).toBeNull();
    expect(next.isOutputDismissed).toBe(false);
  });

  it('transitions loading → success on submitSucceeded', () => {
    const loading = clarifyWorkflowReducer(idle(), {
      type: 'submitStarted',
      text: 'Input',
      tone: 'neutral',
    });

    const success = clarifyWorkflowReducer(loading, {
      type: 'submitSucceeded',
      outputText: 'Clarified output',
      requestId: 'req-1',
      responseHistory: [{ id: 'h-1', text: 'Clarified output' }],
    });

    expect(success.status).toBe('success');
    expect(success.outputText).toBe('Clarified output');
    expect(success.requestId).toBe('req-1');
    expect(success.responseHistory).toHaveLength(1);
    expect(success.responseHistory[0].id).toBe('h-1');
  });

  it('transitions loading → error on submitFailed', () => {
    const loading = clarifyWorkflowReducer(idle(), {
      type: 'submitStarted',
      text: 'Input',
      tone: 'neutral',
    });

    const error = clarifyWorkflowReducer(loading, {
      type: 'submitFailed',
      error: 'Network failed.',
      errorCode: 'NETWORK_ERROR',
      requestId: null,
    });

    expect(error.status).toBe('error');
    expect(error.error).toBe('Network failed.');
    expect(error.errorCode).toBe('NETWORK_ERROR');
  });

  it('clears prior error and output when a new submit starts', () => {
    const errorState: ClarifyWorkflowState = {
      ...idle(),
      status: 'error',
      error: 'Old error',
      errorCode: 'OLD_CODE',
      outputText: 'Old output',
      responseHistory: [{ id: 'r-1', text: 'Old output' }],
    };

    const next = clarifyWorkflowReducer(errorState, {
      type: 'submitStarted',
      text: 'New input',
      tone: 'neutral',
    });

    expect(next.error).toBeNull();
    expect(next.errorCode).toBeNull();
    expect(next.outputText).toBe('');
    expect(next.responseHistory).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Retry flow — re-uses lastInput and lastTone
// ---------------------------------------------------------------------------

describe('retry flow — reducer', () => {
  it('submitStarted with lastInput/lastTone represents a retry', () => {
    const priorState: ClarifyWorkflowState = {
      ...idle(),
      status: 'error',
      lastInput: 'Original text',
      lastTone: 'professional',
    };

    const retrying = clarifyWorkflowReducer(priorState, {
      type: 'submitStarted',
      text: priorState.lastInput,
      tone: priorState.lastTone,
    });

    expect(retrying.status).toBe('loading');
    expect(retrying.lastInput).toBe('Original text');
    expect(retrying.lastTone).toBe('professional');
  });
});

// ---------------------------------------------------------------------------
// Regenerate flow — prepends new history entries
// ---------------------------------------------------------------------------

describe('regenerate flow — reducer state transitions', () => {
  it('transitions success → loading on regenerateStarted', () => {
    const successState: ClarifyWorkflowState = {
      ...idle(),
      status: 'success',
      outputText: 'First response',
      responseHistory: [{ id: 'r-1', text: 'First response' }],
    };

    const next = clarifyWorkflowReducer(successState, {
      type: 'regenerateStarted',
    });

    expect(next.status).toBe('loading');
    expect(next.error).toBeNull();
    expect(next.isOutputDismissed).toBe(false);
  });

  it('prepends new history entries to existing ones on regenerateSucceeded', () => {
    const state: ClarifyWorkflowState = {
      ...idle(),
      status: 'success',
      outputText: 'Old response',
      responseHistory: [{ id: 'old-1', text: 'Old response' }],
    };

    const next = clarifyWorkflowReducer(state, {
      type: 'regenerateSucceeded',
      outputText: 'New response',
      requestId: 'req-new',
      responseHistory: [{ id: 'new-1', text: 'New response' }],
    });

    expect(next.status).toBe('success');
    expect(next.outputText).toBe('New response');
    expect(next.responseHistory).toHaveLength(2);
    // Newest first
    expect(next.responseHistory[0].id).toBe('new-1');
    expect(next.responseHistory[1].id).toBe('old-1');
  });

  it('transitions to error on regenerateFailed', () => {
    const state: ClarifyWorkflowState = {
      ...idle(),
      status: 'loading',
    };

    const next = clarifyWorkflowReducer(state, {
      type: 'regenerateFailed',
      error: 'Failed to generate responses.',
      errorCode: 'NO_RESPONSE',
      requestId: null,
    });

    expect(next.status).toBe('error');
    expect(next.error).toBe('Failed to generate responses.');
    expect(next.errorCode).toBe('NO_RESPONSE');
  });
});

// ---------------------------------------------------------------------------
// Dismiss and clear
// ---------------------------------------------------------------------------

describe('dismissOutput and clear', () => {
  it('sets isOutputDismissed = true on dismissOutput', () => {
    const state: ClarifyWorkflowState = {
      ...idle(),
      status: 'success',
      outputText: 'Some output',
    };

    const next = clarifyWorkflowReducer(state, { type: 'dismissOutput' });
    expect(next.isOutputDismissed).toBe(true);
  });

  it('resets to initial state on clear', () => {
    const state: ClarifyWorkflowState = {
      ...idle(),
      status: 'success',
      outputText: 'Output',
      lastInput: 'Input',
      lastTone: 'friendly',
      isOutputDismissed: true,
      responseHistory: [{ id: 'r-1', text: 'Output' }],
    };

    const next = clarifyWorkflowReducer(state, {
      type: 'clear',
      defaultTone: 'neutral',
    });

    expect(next).toEqual(createInitialClarifyWorkflowState('neutral'));
  });
});

// ---------------------------------------------------------------------------
// inputChanged
// ---------------------------------------------------------------------------

describe('inputChanged', () => {
  it('updates inputValue in state', () => {
    const next = clarifyWorkflowReducer(idle(), {
      type: 'inputChanged',
      value: 'New draft text',
    });
    expect(next.inputValue).toBe('New draft text');
  });
});

// ---------------------------------------------------------------------------
// shouldShowOutputPanel derived state
// ---------------------------------------------------------------------------

describe('shouldShowOutputPanel — derived logic', () => {
  it('is false in idle state', () => {
    const state = idle();
    const hasContent = Boolean(
      state.outputText || state.error || state.status === 'loading',
    );
    const show = hasContent && !state.isOutputDismissed;
    expect(show).toBe(false);
  });

  it('is true when loading', () => {
    const state = clarifyWorkflowReducer(idle(), {
      type: 'submitStarted',
      text: 'x',
      tone: 'neutral',
    });
    const hasContent = Boolean(
      state.outputText || state.error || state.status === 'loading',
    );
    const show = hasContent && !state.isOutputDismissed;
    expect(show).toBe(true);
  });

  it('is false after dismissing the output', () => {
    let state = clarifyWorkflowReducer(idle(), {
      type: 'submitStarted',
      text: 'x',
      tone: 'neutral',
    });
    state = clarifyWorkflowReducer(state, {
      type: 'submitSucceeded',
      outputText: 'Done',
      requestId: null,
      responseHistory: [],
    });
    state = clarifyWorkflowReducer(state, { type: 'dismissOutput' });

    const hasContent = Boolean(
      state.outputText || state.error || state.status === 'loading',
    );
    const show = hasContent && !state.isOutputDismissed;
    expect(show).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Integration: clarifyText API + workflow reducer (end-to-end, mocked fetch)
// ---------------------------------------------------------------------------

describe('clarifyText integration with workflow reducer', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('submit → success path dispatches correct state transitions', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse({ text: 'Clarified!', requestId: 'req-42' }),
    );

    const { clarifyText } = await import('../lib/api');
    let state = idle();

    state = clarifyWorkflowReducer(state, {
      type: 'submitStarted',
      text: 'My text',
      tone: 'neutral',
    });
    expect(state.status).toBe('loading');

    const result = await clarifyText('My text', 'neutral');

    state = clarifyWorkflowReducer(state, {
      type: 'submitSucceeded',
      outputText: result.text,
      requestId: result.requestId ?? null,
      responseHistory: [{ id: 'h-1', text: result.text }],
    });

    expect(state.status).toBe('success');
    expect(state.outputText).toBe('Clarified!');
    expect(state.requestId).toBe('req-42');
  });

  it('submit → network failure dispatches error state', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Failed to fetch'));

    const { clarifyText, ClarifyApiError } = await import('../lib/api');
    let state = idle();

    state = clarifyWorkflowReducer(state, {
      type: 'submitStarted',
      text: 'My text',
      tone: 'neutral',
    });

    try {
      await clarifyText('My text', 'neutral');
    } catch (error) {
      const isApiError = error instanceof ClarifyApiError;
      state = clarifyWorkflowReducer(state, {
        type: 'submitFailed',
        error: error instanceof Error ? error.message : 'Unknown error',
        errorCode: isApiError ? (error.code ?? null) : 'CLIENT_ERROR',
        requestId: null,
      });
    }

    expect(state.status).toBe('error');
    expect(state.errorCode).toBe('NETWORK_ERROR');
  });
});

// ---------------------------------------------------------------------------
// Attachment validation flow (regression: unsupported files / size limits)
// ---------------------------------------------------------------------------

describe('attachment validation — regression', () => {
  it('isSupportedFile returns false for unsupported types', async () => {
    const { isSupportedFile } = await import('../lib/fileProcessing');
    const csvFile = new File(['a,b,c'], 'data.csv', { type: 'text/csv' });
    expect(isSupportedFile(csvFile)).toBe(false);
  });

  it('isSupportedFile returns true for all supported types', async () => {
    const { isSupportedFile } = await import('../lib/fileProcessing');
    for (const ext of ['txt', 'pdf', 'docx', 'png', 'jpg', 'jpeg']) {
      const file = new File(['data'], `file.${ext}`);
      expect(isSupportedFile(file)).toBe(true);
    }
  });

  it('extractTextFromFile returns trimmed text for a plain .txt file', async () => {
    const { extractTextFromFile } = await import('../lib/fileProcessing');
    const file = new File(['  Hello World!  '], 'test.txt', {
      type: 'text/plain',
    });
    const result = await extractTextFromFile(file);
    expect(result).toBe('Hello World!');
  });

  it('extractTextFromFile throws for unsupported file extensions', async () => {
    const { extractTextFromFile } = await import('../lib/fileProcessing');
    const file = new File(['data'], 'report.xlsx');
    await expect(extractTextFromFile(file)).rejects.toThrow(
      /Unsupported file type/,
    );
  });
});
