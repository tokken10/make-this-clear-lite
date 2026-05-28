/**
 * Image OCR adapter.
 *
 * Wraps tesseract.js behind a stable interface. Performs optical character
 * recognition on image files and returns the recognized text.
 *
 * Supported input: .png, .jpg, .jpeg image files.
 * Language: English (eng). Tesseract.js downloads its language data lazily on
 * first use; a network connection is required on the first OCR call per session.
 *
 * Failure modes: unreadable image data, Tesseract worker initialization failure,
 * images that contain no recognizable text (returns empty string, not an error).
 */

import { createWorker } from 'tesseract.js';
import { FileProcessingError } from '../FileProcessingError';

async function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () =>
      reject(
        new FileProcessingError(
          'Could not read the image file.',
          'image-read-failed',
        ),
      );
    reader.readAsDataURL(file);
  });
}

/**
 * Extract text from an image file using OCR.
 *
 * Returns an empty string when the image contains no recognizable text.
 * @throws {FileProcessingError} when the image cannot be read or OCR fails.
 */
export async function extractImageText(file: File): Promise<string> {
  let dataUrl: string;
  try {
    dataUrl = await readFileAsDataUrl(file);
  } catch (error) {
    if (error instanceof FileProcessingError) throw error;
    throw new FileProcessingError(
      'Could not read the image file.',
      'image-read-failed',
      error instanceof Error ? error : undefined,
    );
  }

  let worker: Awaited<ReturnType<typeof createWorker>> | null = null;
  try {
    worker = await createWorker('eng');
    const result = await worker.recognize(dataUrl);
    return String(result.data.text ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  } catch (error) {
    throw new FileProcessingError(
      'Text could not be extracted from this image.',
      'image-ocr-failed',
      error instanceof Error ? error : undefined,
    );
  } finally {
    if (worker) {
      try {
        await worker.terminate();
      } catch {
        // Termination errors are not actionable; suppress them.
      }
    }
  }
}
