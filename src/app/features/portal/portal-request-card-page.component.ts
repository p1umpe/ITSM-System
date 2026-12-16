import { Component, computed, DestroyRef, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CRITICALITY_LABELS,
  dueAtFor,
  REQUEST_STATUS_LABELS,
  slaState,
  SlaState,
} from '../../core/models/domain.models';
import { PortalRequestCardFacade } from '../../core/store/requests.facade';
import { formatDate } from '../../core/utils/format-date';
import { formatFileSize, PendingAttachment } from '../../core/utils/attachments';
import { ViewStateComponent } from '../shared/view-state.component';
import { AttachmentPickerComponent } from './attachment-picker.component';

const SLA_LABELS: Record<SlaState, string> = {
  ok: 'В срок',
  warning: 'Истекает скоро',
  breached: 'Просрочено',
  done: 'Выполнено',
};

@Component({
  selector: 'app-portal-request-card-page',
  imports: [MatIconModule, RouterLink, ViewStateComponent, AttachmentPickerComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Заявка не найдена"
    emptyText="Эта заявка недоступна: она не существует или принадлежит другому пользователю."
    errorText="Не удалось загрузить заявку."
    (retryRequested)="facade.reload()"
  >
    @if (request(); as current) {
      <section class="ui-card card">
        <header class="ui-card-header card-header">
          <div>
            <a class="back-link" routerLink="/portal/requests"
              ><mat-icon>arrow_back</mat-icon><span>К моим заявкам</span></a
            >
            <h1>{{ current.number }} · {{ current.subject }}</h1>
            <p class="subtitle">
              {{ statusLabel(current.status) }} · {{ criticalityLabel(current.criticality) }} ·
              создана {{ formatDate(current.createdAt) }}
            </p>
          </div>
        </header>

        <div class="sla-panel">
          <div>
            <b>Реакция до:</b> {{ responseDueLabel() }}
            <span [class]="responseSlaClass()">{{ responseSlaLabel() }}</span>
          </div>
          <div>
            <b>Решение до:</b> {{ resolutionDueLabel() }}
            <span [class]="resolutionSlaClass()">{{ resolutionSlaLabel() }}</span>
          </div>
          @if (assigneeName()) {
            <div><b>Исполнитель:</b> {{ assigneeName() }}</div>
          }
        </div>

        <div class="details">
          <div class="detail-row">
            <span>Тип заявки</span>
            <b>{{ typeName() }}</b>
          </div>
          <div class="detail-row">
            <span>Описание</span>
            <p>{{ current.description }}</p>
          </div>
          @for (row of fieldRows(); track row.key) {
            <div class="detail-row">
              <span>{{ row.label }}</span>
              <b>{{ row.value }}</b>
            </div>
          }
        </div>

        <section class="attachments">
          <h2>Вложения</h2>
          @if (attachmentRows().length === 0) {
            <p class="hint">Вложений пока нет.</p>
          } @else {
            <ul class="attachment-list">
              @for (attachment of attachmentRows(); track attachment.id) {
                <li>
                  <span>{{ attachment.fileName }} · {{ attachment.sizeLabel }}</span>
                  <span class="hint">{{ attachment.date }} · {{ attachment.uploader }}</span>
                </li>
              }
            </ul>
          }
          <app-attachment-picker
            #picker
            [disabled]="uploading()"
            (filesChange)="pendingFiles.set($event)"
          />
          @if (uploadError()) {
            <p class="ui-error align-start">{{ uploadError() }}</p>
          }
          @if (uploadMessage()) {
            <p class="success">{{ uploadMessage() }}</p>
          }
          <button
            type="button"
            class="ui-btn ui-btn-secondary"
            [disabled]="pendingFiles().length === 0 || uploading()"
            (click)="uploadAttachments()"
          >
            {{ uploading() ? 'Прикрепление…' : 'Прикрепить файлы' }}
          </button>
        </section>

        <section class="comments">
          <h2>Переписка</h2>
          @if (commentRows().length === 0) {
            <p class="hint">Комментариев пока нет.</p>
          } @else {
            <ul class="comment-list">
              @for (comment of commentRows(); track comment.id) {
                <li class="comment">
                  <div class="comment-head">
                    <b>{{ comment.author }}</b>
                    <span>{{ comment.date }}</span>
                  </div>
                  <p>{{ comment.body }}</p>
                </li>
              }
            </ul>
          }
          <form class="comment-form" (submit)="submitComment($event)">
            <label>
              Добавить комментарий
              <textarea
                class="ui-field"
                rows="3"
                placeholder="Текст комментария"
                [value]="commentBody()"
                (input)="commentBody.set(inputValue($event))"
              ></textarea>
            </label>
            @if (commentError()) {
              <p class="ui-error align-start">{{ commentError() }}</p>
            }
            <button type="submit" class="ui-btn ui-btn-primary" [disabled]="commentSaving()">
              {{ commentSaving() ? 'Отправка…' : 'Отправить комментарий' }}
            </button>
          </form>
        </section>
      </section>
    }
  </app-view-state>`,
  styles: `
    .card {
      padding-bottom: 18px;
    }
    .card-header {
      align-items: flex-start;
    }
    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--itsm-color-primary);
      font-size: var(--itsm-text-sm);
      text-decoration: none;
    }
    .back-link mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .card-header h1 {
      margin-top: 6px;
    }
    .subtitle {
      margin: 6px 0 0;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .sla-panel {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 28px;
      margin: 0 18px 16px;
      padding: 12px 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      background: var(--itsm-color-canvas);
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .details {
      display: grid;
      gap: 10px;
      max-width: 720px;
      padding: 0 18px;
    }
    .detail-row {
      display: grid;
      grid-template-columns: 180px 1fr;
      gap: 10px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-md);
    }
    .detail-row b,
    .detail-row p {
      margin: 0;
      color: var(--itsm-color-text);
      font-weight: 400;
      white-space: pre-wrap;
    }
    .attachments,
    .comments {
      max-width: 720px;
      padding: 22px 18px 0;
    }
    .attachments h2,
    .comments h2 {
      margin: 0 0 12px;
      color: var(--itsm-color-heading);
      font-size: var(--itsm-text-lg);
      font-weight: 500;
    }
    .hint {
      margin: 0 0 10px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .attachment-list,
    .comment-list {
      display: grid;
      gap: 10px;
      margin: 0 0 14px;
      padding: 0;
      list-style: none;
    }
    .attachment-list li {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      font-size: var(--itsm-text-sm);
    }
    .comment {
      padding: 12px 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
    }
    .comment-head {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .comment p {
      margin: 6px 0 0;
      white-space: pre-wrap;
    }
    .comment-form {
      display: grid;
      gap: 12px;
      justify-items: start;
    }
    .comment-form label {
      display: grid;
      gap: 6px;
      width: 100%;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    textarea.ui-field {
      height: auto;
      padding: 10px 11px;
      resize: vertical;
    }
    .align-start {
      margin: 0;
      text-align: left;
    }
    .success {
      margin: 0;
      color: var(--itsm-color-success);
      font-size: var(--itsm-text-sm);
    }
    @media (max-width: 620px) {
      .detail-row {
        grid-template-columns: 1fr;
        gap: 4px;
      }
    }
  `,
})
export class PortalRequestCardPageComponent {
  protected readonly facade = inject(PortalRequestCardFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly picker = viewChild(AttachmentPickerComponent);

  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;
  private readonly requestIdParam = toSignal(this.route.paramMap, { initialValue: null });

  protected readonly commentBody = signal('');
  protected readonly commentSaving = signal(false);
  protected readonly commentError = signal<string | null>(null);
  protected readonly pendingFiles = signal<PendingAttachment[]>([]);
  protected readonly uploading = signal(false);
  protected readonly uploadError = signal<string | null>(null);
  protected readonly uploadMessage = signal<string | null>(null);

  protected readonly request = computed(() => this.data()?.request ?? null);
  protected readonly typeName = computed(
    () => this.data()?.requestTypes.find((type) => type.id === this.request()?.typeId)?.name ?? '—',
  );
  protected readonly assigneeName = computed(
    () => this.data()?.users.find((user) => user.id === this.request()?.assigneeId)?.name ?? '',
  );

  private readonly responseDue = computed(() => {
    const request = this.request();
    return request
      ? (request.responseDueAt ?? dueAtFor(request.createdAt, request.criticality, 'response'))
      : undefined;
  });
  private readonly resolutionDue = computed(() => {
    const request = this.request();
    return request
      ? (request.resolutionDueAt ?? dueAtFor(request.createdAt, request.criticality, 'resolution'))
      : undefined;
  });
  protected readonly responseDueLabel = computed(() => formatDateTime(this.responseDue()));
  protected readonly resolutionDueLabel = computed(() => formatDateTime(this.resolutionDue()));
  protected readonly responseSlaLabel = computed(() => SLA_LABELS[this.responseState()]);
  protected readonly resolutionSlaLabel = computed(() => SLA_LABELS[this.resolutionState()]);
  protected readonly responseSlaClass = computed(() => slaClass(this.responseState()));
  protected readonly resolutionSlaClass = computed(() => slaClass(this.resolutionState()));

  private readonly responseState = computed(() => {
    const request = this.request();
    return request
      ? slaState(this.responseDue(), request.createdAt, request.status !== 'new')
      : 'ok';
  });
  private readonly resolutionState = computed(() => {
    const request = this.request();
    if (!request) {
      return 'ok' as SlaState;
    }
    const done = request.status === 'resolved' || request.status === 'closed';
    return slaState(this.resolutionDue(), request.createdAt, done);
  });

  protected readonly fieldRows = computed(() => {
    const data = this.data();
    const request = this.request();
    if (!data || !request) {
      return [];
    }
    const type = data.requestTypes.find((item) => item.id === request.typeId);
    return (type?.fields ?? []).map((field) => {
      const raw = request.fieldValues?.[field.key];
      let value = raw === undefined || raw === '' ? '—' : String(raw);
      if (field.type === 'checkbox') {
        value = raw === true ? 'Да' : 'Нет';
      }
      if (field.type === 'asset' && typeof raw === 'string' && raw) {
        const asset = data.assets.find((item) => item.id === raw);
        value = asset ? `${asset.inventoryId || 'Без ID'} · ${asset.vendor} ${asset.model}` : raw;
      }
      return { key: field.key, label: field.label, value };
    });
  });

  protected readonly attachmentRows = computed(() => {
    const data = this.data();
    return (data?.attachments ?? []).map((attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      sizeLabel: formatFileSize(attachment.size),
      date: formatDate(attachment.createdAt),
      uploader: data?.users.find((user) => user.id === attachment.uploadedById)?.name ?? '—',
    }));
  });

  protected readonly commentRows = computed(() => {
    const data = this.data();
    const request = this.request();
    if (!data || !request) {
      return [];
    }
    return [...request.comments]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((comment) => ({
        id: comment.id,
        author: data.users.find((user) => user.id === comment.authorId)?.name ?? '—',
        date: formatDateTime(comment.createdAt),
        body: comment.body,
      }));
  });

  constructor() {
    effect(() => {
      const id = this.requestIdParam()?.get('id');
      if (id) {
        this.facade.loadRequest(id);
      }
    });
    this.destroyRef.onDestroy(() => this.facade.destroy());
  }

  protected formatDate = formatDate;

  protected statusLabel(status: import('../../core/models/domain.models').RequestStatus): string {
    return REQUEST_STATUS_LABELS[status];
  }

  protected criticalityLabel(
    criticality: import('../../core/models/domain.models').Criticality,
  ): string {
    return CRITICALITY_LABELS[criticality];
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLTextAreaElement).value;
  }

  protected submitComment(event: Event): void {
    event.preventDefault();
    const body = this.commentBody().trim();
    if (!body || this.commentSaving()) {
      this.commentError.set('Введите текст комментария.');
      return;
    }
    this.commentSaving.set(true);
    this.commentError.set(null);
    this.facade.addComment(body).subscribe({
      next: () => {
        this.commentSaving.set(false);
        this.commentBody.set('');
      },
      error: (err: unknown) => {
        this.commentSaving.set(false);
        this.commentError.set(
          err instanceof Error ? err.message : 'Не удалось отправить комментарий',
        );
      },
    });
  }

  protected uploadAttachments(): void {
    if (this.uploading() || this.pendingFiles().length === 0) {
      return;
    }
    this.uploading.set(true);
    this.uploadError.set(null);
    this.uploadMessage.set(null);
    this.facade.uploadAttachments(this.pendingFiles()).subscribe({
      next: () => {
        this.uploading.set(false);
        this.pendingFiles.set([]);
        this.picker()?.reset();
        this.uploadMessage.set('Файлы прикреплены к заявке.');
      },
      error: (err: unknown) => {
        this.uploading.set(false);
        this.uploadError.set(err instanceof Error ? err.message : 'Не удалось прикрепить файлы');
      },
    });
  }
}

function formatDateTime(value: string | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('ru-RU');
}

function slaClass(state: SlaState): string {
  switch (state) {
    case 'breached':
      return 'status-danger';
    case 'warning':
      return 'status-warning';
    case 'done':
      return 'status-success';
    default:
      return '';
  }
}
