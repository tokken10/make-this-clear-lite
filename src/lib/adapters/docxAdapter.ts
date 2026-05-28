/**
 * DOCX text extraction adapter.
 *
 * Wraps jszip behind a stable interface. Parses the Open XML format used by
 * .docx files (a ZIP archive containing word/document.xml) and returns the
 * plain text content of all paragraphs.
 *
 * Supported input: .docx files produced by Microsoft Word, Google Docs export,
 * and compatible tools. Does not support .doc (legacy binary format).
 * Failure modes: password-protected ZIPs, corrupted archives, and files
 * missing the expected word/document.xml entry.
 */

import JSZip from 'jszip';
import { FileProcessingError } from '../FileProcessingError';

/**
 * Extract plain text from a DOCX file.
 *
 * @throws {FileProcessingError} when the file cannot be parsed as a valid DOCX.
 */
export async function extractDocxText(file: File): Promise<string> {
  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await file.arrayBuffer();
  } catch {
    throw new FileProcessingError(
      'Could not read the DOCX file.',
      'docx-read-failed',
    );
  }

  let zip: Awaited<ReturnType<typeof JSZip.prototype.loadAsync>>;
  try {
    zip = await JSZip.loadAsync(arrayBuffer);
  } catch (error) {
    throw new FileProcessingError(
      'This file could not be opened. It may be password-protected or corrupted.',
      'docx-zip-failed',
      error instanceof Error ? error : undefined,
    );
  }

  const documentFile = zip.file('word/document.xml');
  if (!documentFile) {
    throw new FileProcessingError(
      'This does not appear to be a valid DOCX file.',
      'docx-missing-document',
    );
  }

  let xmlContent: string;
  try {
    xmlContent = await documentFile.async('string');
  } catch (error) {
    throw new FileProcessingError(
      'Could not extract text from the DOCX file.',
      'docx-extract-failed',
      error instanceof Error ? error : undefined,
    );
  }

  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, 'application/xml');

  if (xmlDoc.getElementsByTagName('parsererror').length > 0) {
    throw new FileProcessingError(
      'This DOCX file has an invalid structure and could not be read.',
      'docx-xml-invalid',
    );
  }

  const text = Array.from(xmlDoc.getElementsByTagName('w:p'))
    .map((paragraph) =>
      Array.from(paragraph.getElementsByTagName('w:t'))
        .map((node) => node.textContent ?? '')
        .join('')
        .trim(),
    )
    .filter(Boolean)
    .join('\n');

  return text;
}
