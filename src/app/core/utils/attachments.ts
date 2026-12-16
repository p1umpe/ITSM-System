export const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;

export const ALLOWED_ATTACHMENT_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'pdf',
  'txt',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'zip',
] as const;

export interface FileLike {
  name: string;
  type: string;
  size: number;
}

export interface PendingAttachment {
  fileName: string;
  mimeType: string;
  size: number;
}

export function attachmentExtension(name: string): string {
  const dotIndex = name.lastIndexOf('.');
  return dotIndex >= 0 ? name.slice(dotIndex + 1).toLowerCase() : '';
}

export function validateAttachmentFile(file: FileLike): string | null {
  if (!file.name.trim()) {
    return 'У файла нет имени.';
  }
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return `Файл «${file.name}» больше лимита ${formatFileSize(MAX_ATTACHMENT_SIZE_BYTES)}.`;
  }
  const extension = attachmentExtension(file.name);
  if (!(ALLOWED_ATTACHMENT_EXTENSIONS as readonly string[]).includes(extension)) {
    return `Файл «${file.name}»: формат не разрешён. Разрешены: ${ALLOWED_ATTACHMENT_EXTENSIONS.join(', ')}.`;
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} Б`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} КБ`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
