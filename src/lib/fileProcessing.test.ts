import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FileProcessingError } from './FileProcessingError';
import {
  ACCEPTED_FILE_TYPES,
  extractTextFromFile,
  getExtension,
  isSupportedFile,
} from './fileProcessing';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeFile(name: string, content = 'hello', type = 'text/plain'): File {
  return new File([content], name, { type });
}

// ---------------------------------------------------------------------------
// getExtension
// ---------------------------------------------------------------------------

describe('getExtension', () => {
  it('returns the lowercase extension for supported types', () => {
    expect(getExtension('report.pdf')).toBe('pdf');
    expect(getExtension('essay.docx')).toBe('docx');
    expect(getExtension('notes.txt')).toBe('txt');
    expect(getExtension('photo.png')).toBe('png');
    expect(getExtension('scan.jpg')).toBe('jpg');
    expect(getExtension('scan.jpeg')).toBe('jpeg');
  });

  it('is case-insensitive', () => {
    expect(getExtension('REPORT.PDF')).toBe('pdf');
    expect(getExtension('Scan.JPEG')).toBe('jpeg');
  });

  it('returns undefined for unsupported extensions', () => {
    expect(getExtension('archive.zip')).toBeUndefined();
    expect(getExtension('spreadsheet.xlsx')).toBeUndefined();
    expect(getExtension('presentation.pptx')).toBeUndefined();
  });

  it('returns undefined when the file has no extension', () => {
    expect(getExtension('noextension')).toBeUndefined();
    expect(getExtension('')).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// isSupportedFile
// ---------------------------------------------------------------------------

describe('isSupportedFile', () => {
  it('returns true for files with supported extensions', () => {
    expect(isSupportedFile(makeFile('doc.pdf'))).toBe(true);
    expect(isSupportedFile(makeFile('doc.docx'))).toBe(true);
    expect(isSupportedFile(makeFile('notes.txt'))).toBe(true);
    expect(isSupportedFile(makeFile('image.png'))).toBe(true);
    expect(isSupportedFile(makeFile('image.jpg'))).toBe(true);
    expect(isSupportedFile(makeFile('image.jpeg'))).toBe(true);
  });

  it('returns false for files with unsupported extensions', () => {
    expect(isSupportedFile(makeFile('data.csv'))).toBe(false);
    expect(isSupportedFile(makeFile('sheet.xlsx'))).toBe(false);
    expect(isSupportedFile(makeFile('archive.zip'))).toBe(false);
  });

  it('returns false for files with no extension', () => {
    expect(isSupportedFile(makeFile('noext'))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// ACCEPTED_FILE_TYPES
// ---------------------------------------------------------------------------

describe('ACCEPTED_FILE_TYPES', () => {
  it('is a comma-separated list of dot-prefixed extensions', () => {
    const parts = ACCEPTED_FILE_TYPES.split(',');
    expect(parts.every((p) => p.startsWith('.'))).toBe(true);
    expect(parts).toContain('.pdf');
    expect(parts).toContain('.docx');
    expect(parts).toContain('.txt');
    expect(parts).toContain('.png');
    expect(parts).toContain('.jpg');
    expect(parts).toContain('.jpeg');
  });
});

// ---------------------------------------------------------------------------
// extractTextFromFile — plain text (no mocking needed)
// ---------------------------------------------------------------------------

describe('extractTextFromFile — txt', () => {
  it('returns the trimmed text content of a .txt file', async () => {
    const file = makeFile('hello.txt', '  Hello, world!  ');
    const result = await extractTextFromFile(file);
    expect(result).toBe('Hello, world!');
  });

  it('returns an empty string for an empty .txt file', async () => {
    const file = makeFile('empty.txt', '');
    const result = await extractTextFromFile(file);
    expect(result).toBe('');
  });
});

// ---------------------------------------------------------------------------
// extractTextFromFile — unsupported extension
// ---------------------------------------------------------------------------

describe('extractTextFromFile — unsupported type', () => {
  it('throws an Error (not FileProcessingError) for unsupported extensions', async () => {
    const file = makeFile('data.csv', 'a,b,c');
    await expect(extractTextFromFile(file)).rejects.toThrow(Error);
    await expect(extractTextFromFile(file)).rejects.toThrow(
      /Unsupported file type/,
    );
  });
});

// ---------------------------------------------------------------------------
// extractTextFromFile — adapter failure paths (mocked adapters)
// ---------------------------------------------------------------------------

describe('extractTextFromFile — pdf adapter failure', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('propagates FileProcessingError from the pdf adapter', async () => {
    vi.doMock('./adapters/pdfAdapter', () => ({
      extractPdfText: vi
        .fn()
        .mockRejectedValue(
          new FileProcessingError(
            'This PDF could not be read. It may be encrypted or corrupted.',
            'pdf-parse-failed',
          ),
        ),
    }));

    // Re-import after mocking so the dynamic import picks up the mock.
    const { extractTextFromFile: extract } = await import('./fileProcessing');
    const file = makeFile('broken.pdf', '%PDF-broken', 'application/pdf');

    await expect(extract(file)).rejects.toBeInstanceOf(FileProcessingError);
    await expect(extract(file)).rejects.toMatchObject({
      code: 'pdf-parse-failed',
      userMessage: expect.stringContaining('PDF'),
    });
  });
});

describe('extractTextFromFile — docx adapter failure', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('propagates FileProcessingError from the docx adapter', async () => {
    vi.doMock('./adapters/docxAdapter', () => ({
      extractDocxText: vi
        .fn()
        .mockRejectedValue(
          new FileProcessingError(
            'This does not appear to be a valid DOCX file.',
            'docx-missing-document',
          ),
        ),
    }));

    const { extractTextFromFile: extract } = await import('./fileProcessing');
    const file = makeFile(
      'broken.docx',
      'not-a-zip',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );

    await expect(extract(file)).rejects.toBeInstanceOf(FileProcessingError);
    await expect(extract(file)).rejects.toMatchObject({
      code: 'docx-missing-document',
      userMessage: expect.stringContaining('DOCX'),
    });
  });
});

describe('extractTextFromFile — image adapter failure', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('propagates FileProcessingError from the image adapter', async () => {
    vi.doMock('./adapters/imageAdapter', () => ({
      extractImageText: vi
        .fn()
        .mockRejectedValue(
          new FileProcessingError(
            'Text could not be extracted from this image.',
            'image-ocr-failed',
          ),
        ),
    }));

    const { extractTextFromFile: extract } = await import('./fileProcessing');
    const file = makeFile('scan.png', 'fake-image-data', 'image/png');

    await expect(extract(file)).rejects.toBeInstanceOf(FileProcessingError);
    await expect(extract(file)).rejects.toMatchObject({
      code: 'image-ocr-failed',
      userMessage: expect.stringContaining('image'),
    });
  });
});

// ---------------------------------------------------------------------------
// FileProcessingError
// ---------------------------------------------------------------------------

describe('FileProcessingError', () => {
  it('exposes userMessage and code', () => {
    const error = new FileProcessingError(
      'Could not read file.',
      'pdf-read-failed',
    );
    expect(error.userMessage).toBe('Could not read file.');
    expect(error.code).toBe('pdf-read-failed');
    expect(error.name).toBe('FileProcessingError');
    expect(error).toBeInstanceOf(Error);
  });

  it('stores the underlying cause when provided', () => {
    const cause = new Error('network timeout');
    const error = new FileProcessingError(
      'Network error.',
      'network-failed',
      cause,
    );
    expect(error.cause).toBe(cause);
  });

  it('can be identified with instanceof FileProcessingError', () => {
    const error = new FileProcessingError('msg', 'code');
    expect(error instanceof FileProcessingError).toBe(true);
  });
});
