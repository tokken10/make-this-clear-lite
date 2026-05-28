import { useMemo, useState } from 'react';
import {
  ATTACHMENT_READ_ERROR_MESSAGE,
  ATTACHMENT_TEXT_SEPARATOR,
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE_BYTES,
  type AttachmentEntry,
} from '../lib/attachments';
import { FileProcessingError } from '../lib/FileProcessingError';
import { extractTextFromFile, isSupportedFile } from '../lib/fileProcessing';

const createAttachmentId = () => {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return Math.random().toString(36).slice(2, 10);
};

export function useAttachments() {
  const [attachments, setAttachments] = useState<AttachmentEntry[]>([]);
  const [attachmentNotice, setAttachmentNotice] = useState<string | null>(null);

  const readyAttachments = useMemo(
    () =>
      attachments.filter(
        (attachment) =>
          attachment.status === 'ready' &&
          Boolean(attachment.text && attachment.text.trim()),
      ),
    [attachments],
  );

  const hasProcessingAttachments = attachments.some(
    (attachment) => attachment.status === 'processing',
  );

  const processAttachment = async (file: File, id: string) => {
    try {
      const extracted = (await extractTextFromFile(file))
        .replace(/\r\n/g, '\n')
        .trim();

      if (!extracted) {
        throw new Error(ATTACHMENT_READ_ERROR_MESSAGE);
      }

      setAttachments((previous) =>
        previous.map((attachment) =>
          attachment.id === id
            ? {
                ...attachment,
                status: 'ready',
                text: extracted,
                error: undefined,
              }
            : attachment,
        ),
      );
    } catch (error) {
      const userMessage =
        error instanceof FileProcessingError
          ? error.userMessage
          : ATTACHMENT_READ_ERROR_MESSAGE;

      setAttachments((previous) =>
        previous.map((attachment) =>
          attachment.id === id
            ? {
                ...attachment,
                status: 'error',
                error: userMessage,
                text: undefined,
              }
            : attachment,
        ),
      );
      setAttachmentNotice(
        (previous) =>
          previous ??
          'Some files could not be processed. Remove them to continue.',
      );
    }
  };

  const handleFileSelection = (files: FileList | null) => {
    if (!files) {
      return;
    }

    let notice: string | null = null;
    const availableSlots = MAX_ATTACHMENTS - attachments.length;

    if (availableSlots <= 0) {
      notice = `You can upload up to ${MAX_ATTACHMENTS} files.`;
    } else {
      const selectedFiles = Array.from(files);

      if (selectedFiles.length > availableSlots) {
        notice = `Only ${availableSlots} more file${availableSlots === 1 ? '' : 's'} can be attached.`;
      }

      selectedFiles.slice(0, availableSlots).forEach((file) => {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          notice = `"${file.name}" exceeds the 10 MB limit.`;
          return;
        }

        if (!isSupportedFile(file)) {
          notice = `"${file.name}" is not a supported file type.`;
          return;
        }

        const id = createAttachmentId();

        setAttachments((previous) => [
          ...previous,
          {
            id,
            file,
            name: file.name,
            size: file.size,
            status: 'processing',
          },
        ]);

        void processAttachment(file, id);
      });
    }

    setAttachmentNotice(notice);
  };

  const removeAttachment = (id: string) => {
    setAttachments((previous) => {
      const updatedAttachments = previous.filter(
        (attachment) => attachment.id !== id,
      );

      if (updatedAttachments.length === 0) {
        setAttachmentNotice(null);
      }

      return updatedAttachments;
    });
  };

  const clearAttachments = () => {
    setAttachments([]);
    setAttachmentNotice(null);
  };

  const buildSubmissionText = (inputText: string) => {
    const trimmedInput = inputText.trim();
    const segments: string[] = [];

    if (trimmedInput) {
      segments.push(trimmedInput);
    }

    readyAttachments.forEach((attachment) => {
      if (attachment.text) {
        segments.push(`File: ${attachment.name}\n${attachment.text}`);
      }
    });

    if (segments.length === 0) {
      setAttachmentNotice(
        'Add text or attach a readable file before submitting.',
      );
      return null;
    }

    setAttachmentNotice(null);
    return segments.join(ATTACHMENT_TEXT_SEPARATOR);
  };

  return {
    attachments,
    attachmentNotice,
    readyAttachments,
    hasProcessingAttachments,
    handleFileSelection,
    removeAttachment,
    clearAttachments,
    buildSubmissionText,
  };
}
