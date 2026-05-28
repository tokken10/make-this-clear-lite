import type {
  ClarifyErrorResponse,
  ClarifyRequest,
  ClarifySuccessResponse,
} from '../../shared/clarify';
import { formatAIResponseText } from './textFormatting';

export interface ClarifyResult {
  text: string;
  requestId?: string;
}

export interface ClarifyApiErrorShape {
  message: string;
  code?: string;
  requestId?: string;
}

export class ClarifyApiError extends Error {
  code?: string;
  requestId?: string;

  constructor({ message, code, requestId }: ClarifyApiErrorShape) {
    super(message);
    this.name = 'ClarifyApiError';
    this.code = code;
    this.requestId = requestId;
  }
}

const CLARIFY_ENDPOINT = '/api/clarify';

export async function clarifyText(
  input: string,
  tone: string,
): Promise<ClarifyResult> {
  try {
    const requestBody: ClarifyRequest = {
      text: input,
      tone,
    };

    const response = await fetch(CLARIFY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const payload = (await response.json().catch(() => null)) as
      | ClarifySuccessResponse
      | ClarifyErrorResponse
      | null;

    if (!response.ok) {
      const errorPayload = payload as ClarifyErrorResponse | null;
      throw new ClarifyApiError({
        message:
          errorPayload?.error.message ||
          'An unexpected error occurred while clarifying text.',
        code: errorPayload?.error.code || 'API_ERROR',
        requestId: errorPayload?.error.requestId,
      });
    }

    const rawText = (payload as ClarifySuccessResponse | null)?.text;
    const formattedText = formatAIResponseText(
      typeof rawText === 'string' ? rawText : '',
    );

    if (!formattedText) {
      throw new ClarifyApiError({
        message: 'No response received from the Clarify API.',
        code: 'NO_RESPONSE',
        requestId: (payload as ClarifySuccessResponse | null)?.requestId,
      });
    }

    return {
      text: formattedText,
      requestId: (payload as ClarifySuccessResponse | null)?.requestId,
    };
  } catch (error) {
    if (error instanceof ClarifyApiError) {
      throw error;
    }

    if (
      error instanceof Error &&
      error.message.toLowerCase().includes('fetch')
    ) {
      throw new ClarifyApiError({
        message:
          'Unable to connect to the Clarify API. Check that the backend server is running and try again.',
        code: 'NETWORK_ERROR',
      });
    }

    throw new ClarifyApiError({
      message:
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while clarifying text.',
      code: 'CLIENT_ERROR',
    });
  }
}
