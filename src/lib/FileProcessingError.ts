/**
 * A typed error for file processing failures.
 *
 * Every adapter throws this type so callers can distinguish file-processing
 * failures from unexpected bugs. The `userMessage` field contains a
 * human-readable explanation suitable for display in the UI. The `code` field
 * is a stable identifier for the failure mode, useful for logging or testing.
 */
export class FileProcessingError extends Error {
  /**
   * A short, stable identifier for the failure mode.
   * Examples: 'pdf-parse-failed', 'docx-missing-document', 'image-ocr-failed'.
   */
  readonly code: string;

  /**
   * A human-readable message suitable for display in the UI.
   */
  readonly userMessage: string;

  /**
   * The underlying cause of this error, if available.
   */
  readonly cause: Error | undefined;

  constructor(userMessage: string, code: string, cause?: Error) {
    super(userMessage);
    this.name = 'FileProcessingError';
    this.userMessage = userMessage;
    this.code = code;
    this.cause = cause;
  }
}
