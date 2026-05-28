/**
 * File processing orchestrator.
 *
 * Validates files against the supported type list and delegates text extraction
 * to the appropriate adapter. Each adapter is isolated behind a stable interface
 * so callers never import third-party libraries directly.
 *
 * Supported file types:
 *   - .txt  — plain text, read directly via the File API
 *   - .pdf  — parsed with pdfjs-dist (see adapters/pdfAdapter)
 *   - .docx — parsed with jszip (see adapters/docxAdapter)
 *   - .png, .jpg, .jpeg — OCR with tesseract.js (see adapters/imageAdapter)
 *
 * See docs/file-processing.md for size limits, failure modes, and user-facing
 * error message guidance.
 */

export { FileProcessingError } from './FileProcessingError';

export const SUPPORTED_EXTENSIONS = [
  'txt',
  'pdf',
  'docx',
  'png',
  'jpg',
  'jpeg',
] as const;

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export const ACCEPTED_FILE_TYPES = SUPPORTED_EXTENSIONS.map(
  (ext) => `.${ext}`,
).join(',');

/**
 * Returns the lowercase extension of a file name if it is in the supported
 * list, or `undefined` otherwise.
 */
export function getExtension(fileName: string): SupportedExtension | undefined {
  const extension = fileName.split('.').pop()?.toLowerCase();
  if (!extension) return undefined;
  if (SUPPORTED_EXTENSIONS.includes(extension as SupportedExtension)) {
    return extension as SupportedExtension;
  }
  return undefined;
}

/**
 * Returns true when the file's extension is in the supported list.
 */
export function isSupportedFile(file: File): boolean {
  return Boolean(getExtension(file.name));
}

/**
 * Extract plain text from a supported file.
 *
 * Dispatches to the correct adapter based on the file extension. The returned
 * string is not trimmed here; adapters normalise their own output.
 *
 * @throws {FileProcessingError} for file-specific failures with a user-facing
 *   message available via `error.userMessage`.
 * @throws {Error} for unexpected failures (bugs, not user errors).
 */
export async function extractTextFromFile(file: File): Promise<string> {
  const extension = getExtension(file.name);
  if (!extension) {
    throw new Error(
      `Unsupported file type: "${file.name.split('.').pop() ?? 'unknown'}". ` +
        `Supported types are: ${SUPPORTED_EXTENSIONS.join(', ')}.`,
    );
  }

  switch (extension) {
    case 'txt': {
      const text = await file.text();
      return text.trim();
    }

    case 'pdf': {
      const { extractPdfText } = await import('./adapters/pdfAdapter');
      return extractPdfText(file);
    }

    case 'docx': {
      const { extractDocxText } = await import('./adapters/docxAdapter');
      return extractDocxText(file);
    }

    case 'png':
    case 'jpg':
    case 'jpeg': {
      const { extractImageText } = await import('./adapters/imageAdapter');
      return extractImageText(file);
    }
  }
}
