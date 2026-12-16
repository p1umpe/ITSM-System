import { Component, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  ALLOWED_ATTACHMENT_EXTENSIONS,
  formatFileSize,
  MAX_ATTACHMENT_SIZE_BYTES,
  PendingAttachment,
  validateAttachmentFile,
} from '../../core/utils/attachments';

@Component({
  selector: 'app-attachment-picker',
  imports: [MatIconModule],
  template: `
    <div class="picker">
      <label class="picker-label">
        Вложения
        <input
          class="ui-field file-input"
          type="file"
          multiple
          [accept]="acceptValue"
          [disabled]="disabled()"
          (change)="onFiles($event)"
        />
      </label>
      <p class="hint">До {{ maxSizeLabel }}, форматы: {{ allowedExtensions }}</p>
      @if (error()) {
        <p class="ui-error align-start">{{ error() }}</p>
      }
      @if (files().length > 0) {
        <ul class="file-list">
          @for (file of files(); track file.fileName + file.size; let i = $index) {
            <li>
              <span>{{ file.fileName }} · {{ formatFileSize(file.size) }}</span>
              <button type="button" class="ui-btn ui-btn-danger" (click)="remove(i)">
                Удалить
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .picker {
      display: grid;
      gap: 6px;
    }
    .picker-label {
      display: grid;
      gap: 6px;
      color: var(--itsm-color-text-muted);
      font-size: 12px;
    }
    .file-input {
      height: auto;
      padding: 7px 11px;
    }
    .hint {
      margin: 0;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .align-start {
      text-align: left;
      margin: 0;
    }
    .file-list {
      display: grid;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .file-list li {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      font-size: var(--itsm-text-sm);
    }
    .ui-btn-danger {
      color: var(--itsm-color-danger);
    }
    .ui-btn-danger:hover {
      background: var(--itsm-color-danger-soft);
    }
  `,
})
export class AttachmentPickerComponent {
  readonly disabled = input(false);
  readonly filesChange = output<PendingAttachment[]>();

  protected readonly files = signal<PendingAttachment[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly maxSizeLabel = formatFileSize(MAX_ATTACHMENT_SIZE_BYTES);
  protected readonly allowedExtensions = ALLOWED_ATTACHMENT_EXTENSIONS.join(', ');
  protected readonly acceptValue = ALLOWED_ATTACHMENT_EXTENSIONS.map((ext) => `.${ext}`).join(',');

  protected formatFileSize = formatFileSize;

  reset(): void {
    this.files.set([]);
    this.error.set(null);
    this.filesChange.emit([]);
  }

  protected onFiles(event: Event): void {
    const input = event.target as HTMLInputElement;
    const selected = Array.from(input.files ?? []);
    const valid: PendingAttachment[] = [];
    const problems: string[] = [];
    for (const file of selected) {
      const problem = validateAttachmentFile(file);
      if (problem) {
        problems.push(problem);
      } else {
        valid.push({ fileName: file.name, mimeType: file.type, size: file.size });
      }
    }
    if (valid.length > 0) {
      const next = [...this.files(), ...valid];
      this.files.set(next);
      this.filesChange.emit(next);
    }
    this.error.set(problems.length > 0 ? problems.join(' ') : null);
    input.value = '';
  }

  protected remove(index: number): void {
    const next = this.files().filter((_, i) => i !== index);
    this.files.set(next);
    this.filesChange.emit(next);
    this.error.set(null);
  }
}
