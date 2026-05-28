import 'dotenv/config';
import express from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ClarifyErrorResponse,
  ClarifyRequest,
  ClarifySuccessResponse,
} from '../shared/clarify';
import { ClarifyServiceError, clarifyText } from './clarifyService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');
const clientDistPath = path.join(projectRoot, 'dist');
const clientIndexPath = path.join(clientDistPath, 'index.html');
const port = Number(process.env.PORT || 8787);

const app = express();

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_request, response) => {
  response.json({ status: 'ok' });
});

app.post('/api/clarify', async (request, response) => {
  const { text, tone } = (request.body ?? {}) as Partial<ClarifyRequest>;

  if (typeof text !== 'string' || !text.trim()) {
    const errorPayload: ClarifyErrorResponse = {
      error: {
        message: 'A non-empty `text` value is required.',
        code: 'INVALID_INPUT',
      },
    };
    response.status(400).json(errorPayload);
    return;
  }

  if (typeof tone !== 'string' || !tone.trim()) {
    const errorPayload: ClarifyErrorResponse = {
      error: {
        message: 'A non-empty `tone` value is required.',
        code: 'INVALID_INPUT',
      },
    };
    response.status(400).json(errorPayload);
    return;
  }

  try {
    const result = await clarifyText({ text, tone });
    const successPayload: ClarifySuccessResponse = {
      text: result.text,
      requestId: result.requestId,
    };
    response.json(successPayload);
  } catch (error) {
    const normalizedError =
      error instanceof ClarifyServiceError
        ? error
        : new ClarifyServiceError({
            message: 'An unexpected server error occurred.',
            code: 'SERVER_ERROR',
            status: 500,
          });

    const errorPayload: ClarifyErrorResponse = {
      error: {
        message: normalizedError.message,
        code: normalizedError.code,
        requestId: normalizedError.requestId,
      },
    };

    response.status(normalizedError.status).json(errorPayload);
  }
});

if (existsSync(clientIndexPath)) {
  app.use(express.static(clientDistPath));

  app.get(/^(?!\/api).*/, (_request, response) => {
    response.sendFile(clientIndexPath);
  });
}

app.use((_request, response) => {
  const errorPayload: ClarifyErrorResponse = {
    error: {
      message: 'Not found.',
      code: 'NOT_FOUND',
    },
  };
  response.status(404).json(errorPayload);
});

app.listen(port, () => {
  console.log(`Clarify server listening on http://localhost:${port}`);
});
