# File Processing

This document describes how the application handles file attachments: which
types are supported, how each type is processed, what the limits are, and what
happens when processing fails.

## Supported File Types

| Extension        | Format                   | Processing method                     | npm package             |
| ---------------- | ------------------------ | ------------------------------------- | ----------------------- |
| `.txt`           | Plain text               | Browser `File.text()` API             | — (no external library) |
| `.pdf`           | Portable Document Format | Text extraction via pdfjs-dist        | `pdfjs-dist@3.11.174`   |
| `.docx`          | Office Open XML (Word)   | ZIP unpacking + XML parsing via jszip | `jszip@3.10.1`          |
| `.png`           | PNG image                | OCR via tesseract.js                  | `tesseract.js@5`        |
| `.jpg` / `.jpeg` | JPEG image               | OCR via tesseract.js                  | `tesseract.js@5`        |

> **Note**: `.doc` (legacy Word binary format) is **not** supported. Users must
> save as `.docx` first.

## File Size Limit

The maximum file size is **10 MB** per attachment, enforced before any
processing begins. This limit is defined in `src/lib/attachments.ts` as
`MAX_FILE_SIZE_BYTES`.

## Attachment Count Limit

Up to **3 files** may be attached to a single request. This limit is defined
as `MAX_ATTACHMENTS` in `src/lib/attachments.ts`.

## Architecture

File processing is split across three layers:

```
useAttachments (hook)
  └── fileProcessing.ts (orchestrator)
        ├── adapters/pdfAdapter.ts    — wraps pdfjs-dist
        ├── adapters/docxAdapter.ts   — wraps jszip
        └── adapters/imageAdapter.ts  — wraps tesseract.js
```

Each adapter has a single public function (`extractPdfText`, `extractDocxText`,
`extractImageText`) that:

1. Accepts a `File` object.
2. Returns a `Promise<string>` with the extracted text.
3. Throws `FileProcessingError` for user-facing failures with a stable `code`
   and a human-readable `userMessage`.
4. Throws a plain `Error` only for unexpected bugs (not user errors).

## Error Handling

All file-type-specific failures are represented as `FileProcessingError`
(defined in `src/lib/FileProcessingError.ts`). The `userMessage` field is
displayed directly in the UI attachment tray. The `code` field is a stable
string identifier for logging or testing.

`useAttachments` catches `FileProcessingError` and sets the attachment status
to `'error'` with the `userMessage` shown to the user. For unexpected errors,
it falls back to the generic `ATTACHMENT_READ_ERROR_MESSAGE`.

## Failure Modes Per File Type

### Plain text (`.txt`)

| Scenario                      | Behaviour                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------ |
| File is empty                 | Text is returned as an empty string. The hook then rejects the attachment as unreadable (no text to submit). |
| File cannot be read from disk | Browser throws a `DOMException`; caught and shown as generic error.                                          |

### PDF (`.pdf`)

| Scenario                           | Behaviour                                                                                                                                                        |
| ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valid, text-based PDF              | Text extracted page by page; pages joined with `\n\n`.                                                                                                           |
| Encrypted / password-protected PDF | `pdfjs-dist` throws; caught as `FileProcessingError` with code `pdf-parse-failed` and message: _"This PDF could not be read. It may be encrypted or corrupted."_ |
| Corrupt or truncated PDF           | Same as above.                                                                                                                                                   |
| PDF web worker fails to load       | Automatically retried without the web worker (`disableWorker: true`). If the retry also fails, same error as above.                                              |
| File unreadable from disk          | Caught as `FileProcessingError` with code `pdf-read-failed`.                                                                                                     |

### DOCX (`.docx`)

| Scenario                            | Behaviour                                                                                                                                                                         |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Valid DOCX                          | Paragraphs extracted from `word/document.xml` and joined with `\n`.                                                                                                               |
| Password-protected / encrypted DOCX | jszip cannot open the ZIP; caught as `FileProcessingError` with code `docx-zip-failed` and message: _"This file could not be opened. It may be password-protected or corrupted."_ |
| Invalid ZIP structure               | Same as above.                                                                                                                                                                    |
| `word/document.xml` missing         | Caught as `FileProcessingError` with code `docx-missing-document` and message: _"This does not appear to be a valid DOCX file."_                                                  |
| Malformed XML inside the archive    | Caught as `FileProcessingError` with code `docx-xml-invalid` and message: _"This DOCX file has an invalid structure and could not be read."_                                      |
| File unreadable from disk           | Caught as `FileProcessingError` with code `docx-read-failed`.                                                                                                                     |

> **Note**: `.doc` (legacy binary format) is unsupported. The extension check
> will reject it before processing begins.

### Images (`.png`, `.jpg`, `.jpeg`)

| Scenario                               | Behaviour                                                                                                                  |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Image contains readable text           | OCR result returned; whitespace normalised.                                                                                |
| Image contains no text                 | Empty string returned. The hook then rejects the attachment as unreadable.                                                 |
| Tesseract worker fails to initialise   | Caught as `FileProcessingError` with code `image-ocr-failed` and message: _"Text could not be extracted from this image."_ |
| File unreadable from disk              | Caught as `FileProcessingError` with code `image-read-failed`.                                                             |
| No network connection (first OCR call) | Tesseract.js downloads language data lazily. If the download fails, the worker throws; caught as `image-ocr-failed`.       |

## Testing

Tests for file validation and extraction live in
`src/lib/fileProcessing.test.ts`. They cover:

- `getExtension` — supported extensions, case-insensitivity, unsupported types,
  and files with no extension.
- `isSupportedFile` — accepted and rejected files.
- `ACCEPTED_FILE_TYPES` — format of the comma-separated list used by the file
  input element.
- `extractTextFromFile` — plain text extraction (no mocking).
- `extractTextFromFile` — unsupported extension error.
- `extractTextFromFile` — PDF, DOCX, and image adapter failure paths (mocked).
- `FileProcessingError` — shape, `instanceof` check, and cause field.

Run tests with:

```sh
npm run test
```
