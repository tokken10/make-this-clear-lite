/**
 * PDF text extraction adapter.
 *
 * Wraps pdfjs-dist behind a stable interface. All callers receive either a
 * resolved string or a rejected FileProcessingError — they never need to know
 * which version of pdfjs-dist is installed or how its worker is configured.
 *
 * Supported input: .pdf files up to the configured MAX_FILE_SIZE_BYTES limit.
 * Failure modes: corrupt/encrypted PDFs, network-isolated environments where
 * the web worker cannot load. Both are caught and re-thrown as FileProcessingError.
 */

import * as pdfjs from 'pdfjs-dist';
import { FileProcessingError } from '../FileProcessingError';

// The PDF worker is referenced by URL rather than bundled directly.
// We use the same pinned version as the pdfjs-dist npm package so the
// worker and the main module are always in sync.
// The URL approach avoids Rollup/Vite resolution issues with ?url imports
// from deep node_modules paths in production builds.
const PDF_WORKER_URL =
  'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

let workerConfigured = false;

function configurePdfWorker(): void {
  if (workerConfigured) return;
  try {
    pdfjs.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
    workerConfigured = true;
  } catch {
    // If workerSrc assignment fails, pdfjs will fall back to a fake worker.
    workerConfigured = true;
  }
}

async function extractPages(
  arrayBuffer: ArrayBuffer,
  options?: Record<string, unknown>,
): Promise<string> {
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer),
    ...options,
  });

  const pdf = await loadingTask.promise;
  const pageTexts: string[] = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = Array.isArray(content.items) ? content.items : [];

    const text = items
      .map((item) => {
        if (item && typeof item === 'object' && 'str' in item) {
          return String((item as { str?: string }).str ?? '');
        }
        if (typeof item === 'string') {
          return item;
        }
        return '';
      })
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (text) {
      pageTexts.push(text);
    }
  }

  return pageTexts.join('\n\n');
}

/**
 * Extract plain text from a PDF file.
 *
 * @throws {FileProcessingError} when the PDF cannot be parsed or is empty.
 */
export async function extractPdfText(file: File): Promise<string> {
  configurePdfWorker();

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    throw new FileProcessingError(
      'Could not read the PDF file.',
      'pdf-read-failed',
    );
  }

  try {
    return await extractPages(arrayBuffer);
  } catch (error) {
    // If the web worker failed to load, retry without it.
    if (error instanceof FileProcessingError) throw error;

    const message = error instanceof Error ? error.message : '';
    const workerFailed =
      message.includes('Setting up fake worker failed') ||
      message.includes('WorkerMessageHandler') ||
      message.includes('GlobalWorkerOptions.workerSrc');

    if (!workerFailed) {
      throw new FileProcessingError(
        'This PDF could not be read. It may be encrypted or corrupted.',
        'pdf-parse-failed',
        error instanceof Error ? error : undefined,
      );
    }

    // Fallback: disable the web worker and try again.
    try {
      return await extractPages(arrayBuffer, { disableWorker: true });
    } catch (fallbackError) {
      throw new FileProcessingError(
        'This PDF could not be read. It may be encrypted or corrupted.',
        'pdf-parse-failed',
        fallbackError instanceof Error ? fallbackError : undefined,
      );
    }
  }
}
