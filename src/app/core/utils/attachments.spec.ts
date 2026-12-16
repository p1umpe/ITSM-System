import { formatFileSize, MAX_ATTACHMENT_SIZE_BYTES, validateAttachmentFile } from './attachments';

describe('attachment validation', () => {
  it('accepts allowed formats within the size limit', () => {
    expect(validateAttachmentFile({ name: 'photo.png', type: 'image/png', size: 1024 })).toBeNull();
    expect(
      validateAttachmentFile({ name: 'doc.PDF', type: 'application/pdf', size: 10 }),
    ).toBeNull();
  });

  it('rejects oversized and disallowed files', () => {
    expect(
      validateAttachmentFile({
        name: 'big.zip',
        type: 'application/zip',
        size: MAX_ATTACHMENT_SIZE_BYTES + 1,
      }),
    ).toContain('больше лимита');
    expect(
      validateAttachmentFile({ name: 'script.exe', type: 'application/octet-stream', size: 10 }),
    ).toContain('формат не разрешён');
  });

  it('formats file sizes', () => {
    expect(formatFileSize(512)).toBe('512 Б');
    expect(formatFileSize(2048)).toBe('2.0 КБ');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 МБ');
  });
});
