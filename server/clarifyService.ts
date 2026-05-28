import type { ClarifyRequest } from '../shared/clarify';
import { getTonePromptInstruction } from './tonePrompts';

interface OpenAIErrorResponse {
  error?: {
    message?: string;
    code?: string;
  };
}

interface OpenAIChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

interface ClarifyServiceErrorShape {
  message: string;
  code: string;
  status: number;
  requestId?: string;
}

export interface ClarifyServiceResult {
  text: string;
  requestId?: string;
}

export class ClarifyServiceError extends Error {
  code: string;
  status: number;
  requestId?: string;

  constructor({ message, code, status, requestId }: ClarifyServiceErrorShape) {
    super(message);
    this.name = 'ClarifyServiceError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

const DEFAULT_OPENAI_MODEL = 'gpt-4.1-mini';
const DEFAULT_OPENAI_BASE_URL = 'https://api.openai.com/v1';

function buildSystemPrompt(tone: string): string {
  const promptInstruction = getTonePromptInstruction(tone);

  if (promptInstruction) {
    return `You are a helpful assistant whose job is to clarify and improve text that users provide.

${promptInstruction}

General guidelines:
- Preserve the original meaning and intent of the text.
- Make the text clearer, more concise, and well-structured.
- Use appropriate language for the context.
- If the text is a prompt or instruction, make it actionable and easy to follow.

Respond with the improved text only. Do not include explanations, commentary, or meta-text.`;
  }

  return `You are a helpful assistant whose job is to clarify text that users provide.
The user will give you a sentence, paragraph, email, or prompt.
Your task is to rewrite the text so that it is:

- Clearer: simplify complex or confusing wording.
- Concise: remove unnecessary words and filler.
- Well-structured: organize into logical sentences or short paragraphs.
- Professional but approachable: write in plain language that anyone can understand.

Output should:
- Preserve the original meaning and intent of the text.
- Avoid jargon, unless the context specifically requires it.
- When helpful, split long sentences into shorter ones.
- Default to two or three clear sentences unless the user text requires more detail.
- If the text is a prompt or instruction, rewrite it so it is actionable and easy for a coding agent or another person to follow.

Tone: ${tone || 'neutral'}.
Respond with the clarified text only.`;
}

function mapOpenAIError(
  status: number,
  payload: OpenAIErrorResponse | null,
  requestId?: string,
): ClarifyServiceError {
  const code = payload?.error?.code;
  const rawMessage = payload?.error?.message?.trim();

  if (status === 401) {
    return new ClarifyServiceError({
      message:
        'The server OpenAI credentials are invalid. Check `OPENAI_API_KEY` and try again.',
      code: code || 'INVALID_API_KEY',
      status: 502,
      requestId,
    });
  }

  if (status === 429) {
    return new ClarifyServiceError({
      message: 'Rate limit exceeded. Wait a few seconds and try again.',
      code: code || 'RATE_LIMIT_EXCEEDED',
      status: 429,
      requestId,
    });
  }

  if (status >= 500) {
    return new ClarifyServiceError({
      message: 'OpenAI returned a server error. Please try again in a moment.',
      code: code || 'OPENAI_SERVER_ERROR',
      status: 502,
      requestId,
    });
  }

  return new ClarifyServiceError({
    message:
      rawMessage || 'An unexpected error occurred while clarifying text.',
    code: code || 'OPENAI_API_ERROR',
    status: 502,
    requestId,
  });
}

export async function clarifyText({
  text,
  tone,
}: ClarifyRequest): Promise<ClarifyServiceResult> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
  const baseUrl = (
    process.env.OPENAI_BASE_URL?.trim() || DEFAULT_OPENAI_BASE_URL
  ).replace(/\/+$/, '');

  if (!apiKey) {
    throw new ClarifyServiceError({
      message:
        'Missing `OPENAI_API_KEY`. Add it to your `.env` file before using Clarify.',
      code: 'CONFIGURATION_ERROR',
      status: 500,
    });
  }

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'developer', content: buildSystemPrompt(tone) },
          { role: 'user', content: text },
        ],
        max_completion_tokens: 600,
      }),
    });

    const requestId = response.headers.get('x-request-id') || undefined;
    const payload = (await response.json().catch(() => null)) as
      | OpenAIChatResponse
      | OpenAIErrorResponse
      | null;

    if (!response.ok) {
      throw mapOpenAIError(
        response.status,
        payload as OpenAIErrorResponse | null,
        requestId,
      );
    }

    const clarifiedText = (payload as OpenAIChatResponse | null)?.choices?.[0]
      ?.message?.content;

    if (typeof clarifiedText !== 'string' || !clarifiedText.trim()) {
      throw new ClarifyServiceError({
        message: 'No response received from OpenAI.',
        code: 'NO_RESPONSE',
        status: 502,
        requestId,
      });
    }

    return {
      text: clarifiedText.trim(),
      requestId,
    };
  } catch (error) {
    if (error instanceof ClarifyServiceError) {
      throw error;
    }

    if (
      error instanceof Error &&
      error.message.toLowerCase().includes('fetch')
    ) {
      throw new ClarifyServiceError({
        message:
          'Unable to connect to OpenAI. Check the server network connection and try again.',
        code: 'NETWORK_ERROR',
        status: 503,
      });
    }

    throw new ClarifyServiceError({
      message:
        error instanceof Error
          ? error.message
          : 'An unexpected error occurred while clarifying text.',
      code: 'CLIENT_ERROR',
      status: 500,
    });
  }
}
