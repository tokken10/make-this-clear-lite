export const MAX_ATTACHMENTS = 3;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const MAX_INPUT_CHARACTERS = 10_000;
export const ATTACHMENT_TEXT_SEPARATOR = '\n---\n';
export const ATTACHMENT_READ_ERROR_MESSAGE = 'Unable to read this file.';

export type AttachmentStatus = 'processing' | 'ready' | 'error';

export interface AttachmentEntry {
  id: string;
  file: File;
  name: string;
  size: number;
  status: AttachmentStatus;
  text?: string;
  error?: string;
}

export const formatFileSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const getFileTypeLabel = (file: File) => {
  const extension = file.name.includes('.') ? file.name.split('.').pop() : null;

  if (extension) {
    return extension.toUpperCase();
  }

  if (file.type) {
    const segments = file.type.split('/');
    return segments[segments.length - 1]?.toUpperCase() ?? 'FILE';
  }

  return 'FILE';
};
