import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  CRITICALITY_LABELS,
  Criticality,
  dueAtFor,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_TRANSITIONS,
  RequestStatus,
  slaState,
  SlaState,
} from '../../core/models/domain.models';
import { AuthService } from '../../core/auth/auth.service';
import { RequestCardFacade } from '../../core/store/requests.facade';
import { formatFileSize } from '../../core/utils/attachments';
import { ViewStateComponent } from '../shared/view-state.component';
import {
  DynamicFieldsComponent,
  FieldValues,
  firstMissingRequiredField,
  withFieldDefaults,
} from '../shared/dynamic-fields.component';

const SLA_LABELS: Record<SlaState, string> = {
  ok: 'В срок',
  warning: 'Истекает скоро',
  breached: 'Просрочено',
  done: 'Выполнено',
};

@Component({
  selector: 'app-request-card-page',
  imports: [MatIconModule, RouterLink, ViewStateComponent, DynamicFieldsComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Заявка не найдена"
    emptyText="По этому адресу нет карточки заявки."
    errorText="Не удалось загрузить заявку."
    (retryRequested)="facade.reload()"
  >
    @if (request(); as current) {
      <section class="ui-card card">
        <header class="ui-card-header card-header">
          <div>
            <a class="back-link" routerLink="/requests"
              ><mat-icon>arrow_back</mat-icon><span>К очереди заявок</span></a
            >
            <h1>{{ current.number }} · {{ requestSubject() }}</h1>
            <p class="subtitle">
              {{ statusLabel(current.status) }} · {{ criticalityLabel(current.criticality) }}
            </p>
          </div>
          @if (canEdit() && current.status !== 'closed' && current.status !== 'cancelled') {
            <button
              type="button"
              class="ui-btn ui-btn-secondary"
              [disabled]="saving()"
              (click)="autoAssign()"
            >
              <mat-icon>auto_fix_high</mat-icon>Автоназначение
            </button>
          }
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
        </div>

        <form class="card-form" (submit)="save($event)">
          <div class="form-row">
            Тема *
            <input
              class="ui-field"
              [value]="subject()"
              [disabled]="!canEdit()"
              (input)="subject.set(inputValue($event))"
            />
          </div>
          <div class="form-row">
            Описание *
            <textarea
              class="ui-field"
              rows="4"
              [value]="description()"
              [disabled]="!canEdit()"
              (input)="description.set(inputValue($event))"
            ></textarea>
          </div>
          <div class="form-row">
            Тип *
            <select class="ui-field" [disabled]="!canEdit()" (change)="onType(selectValue($event))">
              @for (type of requestTypes(); track type.id) {
                <option [value]="type.id" [selected]="type.id === typeId()">{{ type.name }}</option>
              }
            </select>
          </div>
          <div class="form-row">
            Критичность *
            <select
              class="ui-field"
              [disabled]="!canEdit()"
              (change)="criticality.set(criticalityValue($event))"
            >
              @for (option of criticalityOptions; track option.value) {
                <option [value]="option.value" [selected]="option.value === criticality()">
                  {{ option.label }}
                </option>
              }
            </select>
          </div>
          <div class="form-row">
            Заявитель *
            <select
              class="ui-field"
              [disabled]="!canEdit()"
              (change)="requesterId.set(selectValue($event))"
            >
              @for (user of users(); track user.id) {
                <option [value]="user.id" [selected]="user.id === requesterId()">
                  {{ user.name }}
                </option>
              }
            </select>
          </div>
          <div class="form-row">
            Исполнитель
            <select
              class="ui-field"
              [disabled]="!canEdit()"
              (change)="assigneeId.set(selectValue($event))"
            >
              <option value="">Не назначен</option>
              @for (engineer of engineers(); track engineer.id) {
                <option [value]="engineer.id" [selected]="engineer.id === assigneeId()">
                  {{ engineer.name }}
                </option>
              }
            </select>
          </div>
          <app-dynamic-fields
            [fields]="selectedTypeFields()"
            [dictionaries]="dictionaries()"
            [assets]="assets()"
            [disabled]="!canEdit()"
            [(values)]="fieldValues"
          />

          <div class="status-box">
            <div>
              <b>Текущий статус:</b> {{ statusLabel(current.status) }}
              @if (allowedStatuses().length === 0) {
                <p class="hint">Терминальный статус: заявку нельзя открыть снова.</p>
              }
            </div>
            @if (canEdit() && allowedStatuses().length > 0) {
              <div class="status-actions">
                <select
                  class="ui-field status-select"
                  (change)="statusTarget.set(selectValue($event))"
                >
                  <option value="">Выберите статус…</option>
                  @for (status of allowedStatuses(); track status) {
                    <option [value]="status">{{ statusLabel(status) }}</option>
                  }
                </select>
                <button
                  type="button"
                  class="ui-btn ui-btn-secondary"
                  [disabled]="!statusTarget() || saving()"
                  (click)="changeStatus()"
                >
                  Применить статус
                </button>
              </div>
            }
          </div>

          @if (formError()) {
            <p class="ui-error">{{ formError() }}</p>
          }
          @if (message()) {
            <p class="success">{{ message() }}</p>
          }

          @if (canEdit()) {
            <footer class="card-actions">
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="saving()">
                {{ saving() ? 'Сохранение…' : 'Сохранить' }}
              </button>
            </footer>
          } @else {
            <p class="hint">Редактирование доступно администратору и инженеру ТП.</p>
          }
        </form>

        @if (attachmentRows().length > 0) {
          <section class="comments">
            <h2>Вложения</h2>
            <ul class="comment-list">
              @for (attachment of attachmentRows(); track attachment.id) {
                <li class="comment">
                  <div class="comment-head">
                    <b>{{ attachment.fileName }}</b>
                    <span>{{ attachment.sizeLabel }}</span>
                    <span>{{ attachment.date }} · {{ attachment.uploader }}</span>
                  </div>
                </li>
              }
            </ul>
          </section>
        }

        <section class="comments">
          <h2>Переписка и комментарии</h2>
          @if (commentRows().length === 0) {
            <p class="hint">Комментариев пока нет.</p>
          } @else {
            <ul class="comment-list">
              @for (comment of commentRows(); track comment.id) {
                <li class="comment" [class.internal]="comment.internal">
                  <div class="comment-head">
                    <b>{{ comment.author }}</b>
                    <span>{{ comment.date }}</span>
                    @if (comment.internal) {
                      <span class="internal-badge">Внутренний</span>
                    }
                  </div>
                  <p>{{ comment.body }}</p>
                </li>
              }
            </ul>
          }
          @if (canEdit()) {
            <form class="comment-form" (submit)="submitComment($event)">
              <label>
                Новый комментарий
                <textarea
                  class="ui-field"
                  rows="3"
                  placeholder="Текст комментария"
                  [value]="commentBody()"
                  (input)="commentBody.set(inputValue($event))"
                ></textarea>
              </label>
              <label class="checkbox-field">
                <input
                  type="checkbox"
                  [checked]="commentInternal()"
                  (change)="commentInternal.set(checkboxValue($event))"
                />
                Внутренний комментарий (не отображается в портале)
              </label>
              @if (commentError()) {
                <p class="ui-error">{{ commentError() }}</p>
              }
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="commentSaving()">
                {{ commentSaving() ? 'Отправка…' : 'Добавить комментарий' }}
              </button>
            </form>
          }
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
      flex-wrap: wrap;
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
    .card-form {
      display: grid;
      gap: 14px;
      max-width: 720px;
      padding: 0 18px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 150px 1fr;
      align-items: center;
      gap: 10px;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    textarea.ui-field {
      height: auto;
      padding: 10px 11px;
      resize: vertical;
    }
    .status-box {
      display: grid;
      gap: 10px;
      padding: 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
      background: var(--itsm-color-canvas);
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .status-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .status-select {
      width: min(240px, 100%);
    }
    .hint {
      margin: 4px 0 0;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .success {
      margin: 0;
      color: var(--itsm-color-success);
      font-size: var(--itsm-text-sm);
    }
    .card-actions {
      display: flex;
      justify-content: flex-end;
    }
    .comments {
      max-width: 720px;
      padding: 22px 18px 0;
    }
    .comments h2 {
      margin: 0 0 12px;
      color: var(--itsm-color-heading);
      font-size: var(--itsm-text-lg);
      font-weight: 500;
    }
    .comment-list {
      display: grid;
      gap: 10px;
      margin: 0 0 18px;
      padding: 0;
      list-style: none;
    }
    .comment {
      padding: 12px 14px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-md);
    }
    .comment.internal {
      background: var(--itsm-color-warning-soft);
    }
    .comment-head {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .comment p {
      margin: 6px 0 0;
      color: var(--itsm-color-text);
      font-size: var(--itsm-text-md);
      white-space: pre-wrap;
    }
    .internal-badge {
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--itsm-color-surface);
      color: var(--itsm-color-warning);
      font-size: var(--itsm-text-xs);
      font-weight: 600;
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
    .comment-form .checkbox-field {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      width: auto;
      color: var(--itsm-color-text);
      font-size: var(--itsm-text-md);
    }
    @media (max-width: 620px) {
      .form-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
    }
  `,
})
export class RequestCardPageComponent {
  protected readonly facade = inject(RequestCardFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;
  private readonly requestIdParam = toSignal(this.route.paramMap, { initialValue: null });

  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly statusTarget = signal('');
  protected readonly commentBody = signal('');
  protected readonly commentInternal = signal(false);
  protected readonly commentSaving = signal(false);
  protected readonly commentError = signal<string | null>(null);

  protected readonly subject = signal('');
  protected readonly description = signal('');
  protected readonly typeId = signal('');
  protected readonly criticality = signal<Criticality>('medium');
  protected readonly requesterId = signal('');
  protected readonly assigneeId = signal('');
  protected readonly fieldValues = signal<FieldValues>({});
  protected readonly criticalityOptions = Object.entries(CRITICALITY_LABELS).map(
    ([value, label]) => ({
      value: value as Criticality,
      label,
    }),
  );

  private readonly populatedFor = signal<string | null>(null);

  protected readonly request = computed(() => this.data()?.request ?? null);
  protected readonly requestSubject = computed(
    () => this.subject() || this.request()?.subject || '',
  );
  protected readonly users = computed(() => this.data()?.users ?? []);
  protected readonly assets = computed(() => this.data()?.assets ?? []);
  protected readonly requestTypes = computed(() => this.data()?.requestTypes ?? []);
  protected readonly engineers = computed(() => {
    const data = this.data();
    if (!data) {
      return [];
    }
    const engineerRoleIds = new Set(
      data.roles.filter((role) => role.code === 'engineer').map((role) => role.id),
    );
    return data.users.filter((user) => engineerRoleIds.has(user.roleId));
  });
  protected readonly dictionaries = computed(() => this.data()?.dictionaries ?? []);
  protected readonly selectedTypeFields = computed(
    () => this.requestTypes().find((type) => type.id === this.typeId())?.fields ?? [],
  );
  protected readonly allowedStatuses = computed<RequestStatus[]>(() => {
    const request = this.request();
    return request ? REQUEST_STATUS_TRANSITIONS[request.status] : [];
  });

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
    if (!request) {
      return 'ok' as SlaState;
    }
    return slaState(this.responseDue(), request.createdAt, request.status !== 'new');
  });
  private readonly resolutionState = computed(() => {
    const request = this.request();
    if (!request) {
      return 'ok' as SlaState;
    }
    const done = request.status === 'resolved' || request.status === 'closed';
    return slaState(this.resolutionDue(), request.createdAt, done);
  });

  protected readonly attachmentRows = computed(() => {
    const data = this.data();
    return (data?.attachments ?? []).map((attachment) => ({
      id: attachment.id,
      fileName: attachment.fileName,
      sizeLabel: formatFileSize(attachment.size),
      date: formatDateTime(attachment.createdAt),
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
        internal: comment.internal,
      }));
  });

  constructor() {
    effect(() => {
      const id = this.requestIdParam()?.get('id');
      if (id) {
        this.populatedFor.set(null);
        this.facade.loadRequest(id);
      }
    });
    effect(() => {
      const request = this.request();
      if (request && this.populatedFor() !== request.id) {
        this.populatedFor.set(request.id);
        this.subject.set(request.subject);
        this.description.set(request.description);
        this.typeId.set(request.typeId);
        this.criticality.set(request.criticality);
        this.requesterId.set(request.requesterId);
        this.assigneeId.set(request.assigneeId ?? '');
        const typeFields =
          this.requestTypes().find((type) => type.id === request.typeId)?.fields ?? [];
        this.fieldValues.set({
          ...withFieldDefaults(typeFields, { ...(request.fieldValues ?? {}) }),
          ...(request.assetId ? { asset: request.assetId } : {}),
        });
        this.statusTarget.set('');
        this.formError.set(null);
        this.message.set(null);
        this.commentBody.set('');
        this.commentInternal.set(false);
        this.commentError.set(null);
      }
    });
    this.destroyRef.onDestroy(() => this.facade.destroy());
  }

  protected canEdit(): boolean {
    return this.auth.hasRole('administrator', 'engineer');
  }

  protected statusLabel(status: RequestStatus): string {
    return REQUEST_STATUS_LABELS[status];
  }

  protected criticalityLabel(criticality: Criticality): string {
    return CRITICALITY_LABELS[criticality];
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected criticalityValue(event: Event): Criticality {
    return this.selectValue(event) as Criticality;
  }

  protected checkboxValue(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected onType(value: string): void {
    this.typeId.set(value);
    const fields = this.requestTypes().find((type) => type.id === value)?.fields ?? [];
    const previousAsset = this.fieldValues()['asset'];
    this.fieldValues.set({
      ...withFieldDefaults(fields, {}),
      ...(previousAsset ? { asset: previousAsset } : {}),
    });
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (this.saving()) {
      return;
    }
    const subject = this.subject().trim();
    const description = this.description().trim();
    if (!subject || !description) {
      this.formError.set('Тема и описание обязательны для заполнения.');
      return;
    }
    const missing = firstMissingRequiredField(this.selectedTypeFields(), this.fieldValues());
    if (missing) {
      this.formError.set(`Заполните обязательное поле «${missing.label}».`);
      return;
    }
    const assetValue = this.fieldValues()['asset'];
    const hasAssetField = this.selectedTypeFields().some((field) => field.type === 'asset');
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    this.facade
      .updateRequest({
        subject,
        description,
        typeId: this.typeId(),
        criticality: this.criticality(),
        requesterId: this.requesterId(),
        assigneeId: this.assigneeId() || null,
        assetId: hasAssetField && typeof assetValue === 'string' && assetValue ? assetValue : null,
        fieldValues: { ...this.fieldValues() },
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.message.set('Изменения сохранены.');
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.formError.set(err instanceof Error ? err.message : 'Не удалось сохранить заявку');
        },
      });
  }

  protected changeStatus(): void {
    const target = this.statusTarget() as RequestStatus;
    if (!target || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    this.facade.updateRequest({ status: target }).subscribe({
      next: () => {
        this.saving.set(false);
        this.statusTarget.set('');
        this.message.set('Статус изменён.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось изменить статус');
      },
    });
  }

  protected autoAssign(): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    this.facade.autoAssign().subscribe({
      next: () => {
        this.saving.set(false);
        this.message.set('Назначен наименее загруженный инженер.');
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось назначить исполнителя');
      },
    });
  }

  protected submitComment(event: Event): void {
    event.preventDefault();
    const body = this.commentBody().trim();
    const authorId = this.auth.user()?.id;
    if (!body || !authorId || this.commentSaving()) {
      this.commentError.set('Введите текст комментария.');
      return;
    }
    this.commentSaving.set(true);
    this.commentError.set(null);
    this.facade.addComment({ authorId, body, internal: this.commentInternal() }).subscribe({
      next: () => {
        this.commentSaving.set(false);
        this.commentBody.set('');
        this.commentInternal.set(false);
      },
      error: (err: unknown) => {
        this.commentSaving.set(false);
        this.commentError.set(
          err instanceof Error ? err.message : 'Не удалось добавить комментарий',
        );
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
