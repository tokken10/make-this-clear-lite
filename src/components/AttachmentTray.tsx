import type { FC } from 'react';
import { IconX } from '@tabler/icons-react';
import {
  formatFileSize,
  getFileTypeLabel,
  type AttachmentEntry,
} from '../lib/attachments';

interface AttachmentTrayProps {
  attachments: AttachmentEntry[];
  isLoading: boolean;
  onRemove: (id: string) => void;
}

const AttachmentTray: FC<AttachmentTrayProps> = ({
  attachments,
  isLoading,
  onRemove,
}) => {
  if (attachments.length === 0) {
    return null;
  }

  return (
    <div className="absolute bottom-16 left-3 right-3 z-10">
      <div className="flex gap-3 overflow-x-auto pb-2">
        {attachments.map((attachment) => (
          <div
            key={attachment.id}
            className="min-w-[12rem] max-w-[16rem] flex-shrink-0 rounded-md border border-gray-200 bg-white/95 p-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="truncate text-sm font-medium text-gray-700"
                  title={attachment.name}
                >
                  {attachment.name}
                </p>
                <p className="text-xs text-gray-500">
                  {getFileTypeLabel(attachment.file)} ·{' '}
                  {formatFileSize(attachment.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRemove(attachment.id)}
                className="rounded-full p-1 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
                disabled={isLoading}
                aria-label={`Remove ${attachment.name}`}
              >
                <IconX className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AttachmentTray;
