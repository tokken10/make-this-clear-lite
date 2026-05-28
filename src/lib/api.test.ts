import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClarifyApiError, clarifyText } from './api';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeResponse(
  body: unknown,
  status = 200,
  ok = status >= 200 && status < 300,
): Response {
  return {
    ok,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

// ---------------------------------------------------------------------------
// ClarifyApiError
// ---------------------------------------------------------------------------

describe('ClarifyApiError', () => {
  it('is an instance of Error', () => {
    const error = new ClarifyApiError({ message: 'Oops', code: 'TEST' });
    expect(error).toBeInstanceOf(Error);
  });

  it('has name "ClarifyApiError"', () => {
    const error = new ClarifyApiError({ message: 'Oops' });
    expect(error.name).toBe('ClarifyApiError');
  });

  it('exposes code and requestId from constructor options', () => {
    const error = new ClarifyApiError({
      message: 'Error',
      code: 'MY_CODE',
      requestId: 'req-xyz',
    });
    expect(error.code).toBe('MY_CODE');
    expect(error.requestId).toBe('req-xyz');
  });

  it('leaves code and requestId undefined when not provided', () => {
    const error = new ClarifyApiError({ message: 'Error' });
    expect(error.code).toBeUndefined();
    expect(error.requestId).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// clarifyText — success paths
// ---------------------------------------------------------------------------

describe('clarifyText — success', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns formatted text and requestId on a 200 response', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse({ text: '# Heading\n\nSome text.', requestId: 'req-1' }),
    );

    const result = await clarifyText('input text', 'neutral');
    // formatAIResponseText strips the heading marker
    expect(result.text).toBe('Heading\n\nSome text.');
    expect(result.requestId).toBe('req-1');
  });

  it('returns a result without requestId when the API omits it', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse({ text: 'Clarified text' }),
    );

    const result = await clarifyText('some text', 'friendly');
    expect(result.text).toBe('Clarified text');
    expect(result.requestId).toBeUndefined();
  });

  it('sends the correct Content-Type header and JSON body', async () => {
    const mockFetch = vi.fn().mockResolvedValue(makeResponse({ text: 'ok' }));
    vi.stubGlobal('fetch', mockFetch);

    await clarifyText('my text', 'professional');

    expect(mockFetch).toHaveBeenCalledOnce();
    const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(options.method).toBe('POST');
    expect((options.headers as Record<string, string>)['Content-Type']).toBe(
      'application/json',
    );
    const body = JSON.parse(options.body as string) as {
      text: string;
      tone: string;
    };
    expect(body.text).toBe('my text');
    expect(body.tone).toBe('professional');
  });
});

// ---------------------------------------------------------------------------
// clarifyText — error paths (API-level errors)
// ---------------------------------------------------------------------------

describe('clarifyText — API error responses', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws ClarifyApiError with the server error message on a 4xx response', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse(
        {
          error: {
            message: 'Rate limit exceeded.',
            code: 'RATE_LIMIT',
            requestId: 'req-2',
          },
        },
        429,
        false,
      ),
    );

    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      message: 'Rate limit exceeded.',
      code: 'RATE_LIMIT',
      requestId: 'req-2',
    });
  });

  it('throws ClarifyApiError with a fallback message when the error payload is null', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse(null, 500, false));

    await expect(clarifyText('text', 'neutral')).rejects.toBeInstanceOf(
      ClarifyApiError,
    );
    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      code: 'API_ERROR',
    });
  });

  it('throws ClarifyApiError with code NO_RESPONSE when the API returns empty text', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse({ text: '' }));

    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      code: 'NO_RESPONSE',
    });
  });

  it('throws ClarifyApiError with code NO_RESPONSE when the API returns whitespace-only text', async () => {
    vi.mocked(fetch).mockResolvedValue(makeResponse({ text: '   ' }));

    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      code: 'NO_RESPONSE',
    });
  });
});

// ---------------------------------------------------------------------------
// clarifyText — network failure
// ---------------------------------------------------------------------------

describe('clarifyText — network failures', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws ClarifyApiError with code NETWORK_ERROR when fetch rejects with a fetch-related message', async () => {
    vi.mocked(fetch).mockRejectedValue(
      new Error('Failed to fetch — network unavailable'),
    );

    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      code: 'NETWORK_ERROR',
    });
  });

  it('throws ClarifyApiError with code CLIENT_ERROR for unexpected non-fetch errors', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Something exploded'));

    await expect(clarifyText('text', 'neutral')).rejects.toMatchObject({
      code: 'CLIENT_ERROR',
    });
  });

  it('re-throws ClarifyApiError instances without wrapping them again', async () => {
    const original = new ClarifyApiError({
      message: 'Already wrapped',
      code: 'ORIG',
    });
    vi.mocked(fetch).mockRejectedValue(original);

    const error = await clarifyText('text', 'neutral').catch((e) => e);
    expect(error).toBe(original);
    expect(error.code).toBe('ORIG');
  });
});

// ---------------------------------------------------------------------------
// clarifyText — edge cases / regression
// ---------------------------------------------------------------------------

describe('clarifyText — edge cases', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not throw when the API returns only plain text with no markdown', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse({ text: 'Plain response.' }),
    );

    const result = await clarifyText('input', 'neutral');
    expect(result.text).toBe('Plain response.');
  });

  it('returns formatted text even when the raw response has extra whitespace', async () => {
    vi.mocked(fetch).mockResolvedValue(
      makeResponse({ text: '\n\nFormatted output.\n\n' }),
    );

    const result = await clarifyText('input', 'neutral');
    expect(result.text).toBe('Formatted output.');
  });
});
