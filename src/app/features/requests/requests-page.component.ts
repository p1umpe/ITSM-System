import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  CRITICALITY_LABELS,
  Criticality,
  dueAtFor,
  REQUEST_STATUS_LABELS,
  RequestStatus,
  slaState,
  SlaState,
} from '../../core/models/domain.models';
import { AuthService } from '../../core/auth/auth.service';
import { RequestsFacade } from '../../core/store/requests.facade';
import { formatDate } from '../../core/utils/format-date';
import { ViewStateComponent } from '../shared/view-state.component';
import {
  defaultFieldValues,
  DynamicFieldsComponent,
  FieldValues,
  firstMissingRequiredField,
} from '../shared/dynamic-fields.component';

const STATUS_CLASSES: Record<RequestStatus, string> = {
  new: 'status-danger',
  'in-progress': 'status-warning',
  resolved: 'status-success',
  closed: 'status-success',
  cancelled: '',
};

const SLA_LABELS: Record<SlaState, string> = {
  ok: 'В срок',
  warning: 'Истекает скоро',
  breached: 'Просрочено',
  done: 'Выполнено',
};

const PAGE_SIZE = 6;

@Component({
  selector: 'app-requests-page',
  imports: [MatIconModule, RouterLink, ViewStateComponent, DynamicFieldsComponent],
  template: `<section class="ui-card list">
    <header class="ui-card-header">
      <h1>Заявки</h1>
      <button type="button" class="ui-btn ui-btn-primary" (click)="openCreate()">
        Новая заявка
      </button>
    </header>
    <div class="filters">
      <label>
        <span class="visually-hidden">Фильтр по типу</span>
        <select class="ui-field" (change)="onTypeFilter(selectValue($event))">
          <option value="all">Все типы</option>
          @for (type of requestTypes(); track type.id) {
            <option [value]="type.id">{{ type.name }}</option>
          }
        </select>
      </label>
      <label>
        <span class="visually-hidden">Фильтр по исполнителю</span>
        <select class="ui-field" (change)="onAssigneeFilter(selectValue($event))">
          <option value="all">Все исполнители</option>
          <option value="unassigned">Не назначены</option>
          @for (engineer of engineers(); track engineer.id) {
            <option [value]="engineer.id">{{ engineer.name }}</option>
          }
        </select>
      </label>
      <label>
        <span class="visually-hidden">Фильтр по статусу</span>
        <select class="ui-field" (change)="onStatusFilter(selectValue($event))">
          <option value="all">Все статусы</option>
          @for (option of statusOptions; track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      </label>
    </div>
    <app-view-state
      [status]="status()"
      emptyTitle="Заявок нет"
      emptyText="Очередь заявок пуста."
      errorText="Не удалось загрузить заявки."
      (retryRequested)="facade.reload()"
    >
      <div class="ui-table-wrap">
        <table class="ui-table is-clickable">
          <thead>
            <tr>
              <th>Номер</th>
              <th>Тема</th>
              <th>Заявитель</th>
              <th>Тип</th>
              <th>Исполнитель</th>
              <th>Критичность</th>
              <th>Срок решения</th>
              <th>Состояние</th>
            </tr>
          </thead>
          <tbody>
            @for (request of pagedRows(); track request.id) {
              <tr>
                <td>
                  <a [routerLink]="['/requests', request.id]">{{ request.number }}</a>
                </td>
                <td>
                  <a [routerLink]="['/requests', request.id]">{{ request.subject }}</a>
                </td>
                <td>{{ request.applicant }}</td>
                <td>{{ request.type }}</td>
                <td>{{ request.owner }}</td>
                <td>{{ request.criticality }}</td>
                <td>
                  {{ request.dueDate }}
                  <span [class]="request.slaClass">{{ request.slaLabel }}</span>
                </td>
                <td [class]="request.statusClass">{{ request.status }}</td>
              </tr>
            }
            @if (pagedRows().length === 0) {
              <tr>
                <td colspan="8">По заданным условиям заявки не найдены.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <footer>
        <span>{{ pageLabel() }}</span>
        <span class="pager">
          <button
            type="button"
            class="ui-btn ui-btn-secondary"
            [disabled]="page() <= 1"
            (click)="page.set(page() - 1)"
          >
            Назад
          </button>
          <button
            type="button"
            class="ui-btn ui-btn-secondary"
            [disabled]="page() >= totalPages()"
            (click)="page.set(page() + 1)"
          >
            Далее
          </button>
        </span>
      </footer>
    </app-view-state>
    @if (creatingOpen()) {
      <div class="ui-overlay">
        <section class="ui-modal modal-wide">
          <h2>Новая заявка</h2>
          <p class="hint">
            Номер присвоится автоматически. Без исполнителя заявка назначится наименее загруженному
            инженеру.
          </p>
          <form (submit)="submitCreate($event)">
            <div class="form-row">
              Тема *
              <input
                class="ui-field"
                placeholder="Кратко о проблеме"
                [value]="formSubject()"
                (input)="formSubject.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Описание *
              <textarea
                class="ui-field"
                rows="3"
                [value]="formDescription()"
                (input)="formDescription.set(inputValue($event))"
              ></textarea>
            </div>
            <div class="form-row">
              Тип *
              <select class="ui-field" (change)="onFormType(selectValue($event))">
                @for (type of requestTypes(); track type.id) {
                  <option [value]="type.id" [selected]="type.id === formTypeId()">
                    {{ type.name }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              Критичность *
              <select class="ui-field" (change)="formCriticality.set(criticalityValue($event))">
                @for (option of criticalityOptions; track option.value) {
                  <option [value]="option.value" [selected]="option.value === formCriticality()">
                    {{ option.label }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              Заявитель *
              <select class="ui-field" (change)="formRequesterId.set(selectValue($event))">
                @for (user of users(); track user.id) {
                  <option [value]="user.id" [selected]="user.id === formRequesterId()">
                    {{ user.name }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              Исполнитель
              <select class="ui-field" (change)="formAssigneeId.set(selectValue($event))">
                <option value="">Автоназначение</option>
                @for (engineer of engineers(); track engineer.id) {
                  <option [value]="engineer.id">{{ engineer.name }}</option>
                }
              </select>
            </div>
            <app-dynamic-fields
              [fields]="selectedTypeFields()"
              [dictionaries]="dictionaries()"
              [assets]="assets()"
              [(values)]="formFieldValues"
            />
            @if (formError()) {
              <p class="ui-error">{{ formError() }}</p>
            }
            <footer class="ui-modal-actions">
              <button type="button" class="ui-btn" (click)="creatingOpen.set(false)">Отмена</button>
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="submitting()">
                {{ submitting() ? 'Создание…' : 'Создать' }}
              </button>
            </footer>
          </form>
        </section>
      </div>
    }
  </section>`,
  styles: `
    .list {
      padding-bottom: 10px;
    }
    .filters {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      padding: 0 18px 14px;
    }
    .visually-hidden {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
    .list footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 11px 0;
      color: #59657a;
      font-size: var(--itsm-text-sm);
    }
    .pager {
      display: flex;
      gap: 8px;
    }
    .modal-wide {
      width: min(560px, 100%);
      max-height: calc(100dvh - 32px);
      overflow-y: auto;
    }
    .hint {
      margin: 0 0 12px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    form {
      display: grid;
      gap: 14px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 140px 1fr;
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
    @media (max-width: 760px) {
      .filters {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 420px) {
      .list footer {
        align-items: stretch;
        flex-direction: column;
      }
      .form-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .pager {
        justify-content: flex-end;
      }
    }
  `,
})
export class RequestsPageComponent {
  protected readonly facade = inject(RequestsFacade);
  protected readonly status = this.facade.status;
  private readonly auth = inject(AuthService);
  private readonly data = this.facade.data;

  protected readonly typeFilter = signal('all');
  protected readonly assigneeFilter = signal('all');
  protected readonly statusFilter = signal<string>('all');
  protected readonly page = signal(1);
  protected readonly statusOptions = Object.entries(REQUEST_STATUS_LABELS).map(
    ([value, label]) => ({
      value: value as RequestStatus,
      label,
    }),
  );
  protected readonly criticalityOptions = Object.entries(CRITICALITY_LABELS).map(
    ([value, label]) => ({
      value: value as Criticality,
      label,
    }),
  );

  protected readonly creatingOpen = signal(false);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly formSubject = signal('');
  protected readonly formDescription = signal('');
  protected readonly formTypeId = signal('');
  protected readonly formCriticality = signal<Criticality>('medium');
  protected readonly formRequesterId = signal('');
  protected readonly formAssigneeId = signal('');
  protected readonly formFieldValues = signal<FieldValues>({});

  protected readonly requestTypes = computed(() => this.data()?.requestTypes ?? []);
  protected readonly dictionaries = computed(() => this.data()?.dictionaries ?? []);
  protected readonly selectedTypeFields = computed(
    () => this.requestTypes().find((type) => type.id === this.formTypeId())?.fields ?? [],
  );
  protected readonly users = computed(() => this.data()?.users ?? []);
  protected readonly assets = computed(() => this.data()?.assets ?? []);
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

  private readonly filteredRows = computed(() => {
    const data = this.data();
    const userName = (id: string | null) =>
      data?.users.find((user) => user.id === id)?.name ?? 'Не назначен';
    return (data?.requests ?? [])
      .filter((request) => {
        if (this.typeFilter() !== 'all' && request.typeId !== this.typeFilter()) {
          return false;
        }
        if (this.assigneeFilter() === 'unassigned' && request.assigneeId !== null) {
          return false;
        }
        if (
          this.assigneeFilter() !== 'all' &&
          this.assigneeFilter() !== 'unassigned' &&
          request.assigneeId !== this.assigneeFilter()
        ) {
          return false;
        }
        return this.statusFilter() === 'all' || request.status === this.statusFilter();
      })
      .map((request) => {
        const done = request.status === 'resolved' || request.status === 'closed';
        const dueAt =
          request.resolutionDueAt ?? dueAtFor(request.createdAt, request.criticality, 'resolution');
        const state = slaState(dueAt, request.createdAt, done);
        return {
          id: request.id,
          number: request.number,
          subject: request.subject,
          applicant: userName(request.requesterId),
          type: data?.requestTypes.find((type) => type.id === request.typeId)?.name ?? '—',
          owner: userName(request.assigneeId),
          criticality: CRITICALITY_LABELS[request.criticality],
          dueDate: formatDate(dueAt),
          slaLabel: SLA_LABELS[state],
          slaClass:
            state === 'breached'
              ? 'status-danger'
              : state === 'warning'
                ? 'status-warning'
                : state === 'done'
                  ? 'status-success'
                  : '',
          status: REQUEST_STATUS_LABELS[request.status],
          statusClass: STATUS_CLASSES[request.status],
        };
      });
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredRows().length / PAGE_SIZE)),
  );
  protected readonly effectivePage = computed(() => Math.min(this.page(), this.totalPages()));
  protected readonly pagedRows = computed(() => {
    const start = (this.effectivePage() - 1) * PAGE_SIZE;
    return this.filteredRows().slice(start, start + PAGE_SIZE);
  });
  protected readonly pageLabel = computed(
    () => `Страница ${this.effectivePage()} из ${this.totalPages()}`,
  );

  protected onFormType(value: string): void {
    this.formTypeId.set(value);
    const fields = this.requestTypes().find((type) => type.id === value)?.fields ?? [];
    this.formFieldValues.set(defaultFieldValues(fields));
  }

  constructor() {
    this.facade.load();
  }

  protected canEdit(): boolean {
    return this.auth.hasRole('administrator', 'engineer');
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

  protected onTypeFilter(value: string): void {
    this.typeFilter.set(value);
    this.page.set(1);
  }

  protected onAssigneeFilter(value: string): void {
    this.assigneeFilter.set(value);
    this.page.set(1);
  }

  protected onStatusFilter(value: string): void {
    this.statusFilter.set(value);
    this.page.set(1);
  }

  protected openCreate(): void {
    this.formError.set(null);
    this.formSubject.set('');
    this.formDescription.set('');
    this.formTypeId.set(this.requestTypes()[0]?.id ?? '');
    this.formCriticality.set('medium');
    this.formRequesterId.set(this.auth.user()?.id ?? this.users()[0]?.id ?? '');
    this.formAssigneeId.set('');
    this.formFieldValues.set(defaultFieldValues(this.requestTypes()[0]?.fields ?? []));
    this.creatingOpen.set(true);
  }

  protected submitCreate(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    const subject = this.formSubject().trim();
    const description = this.formDescription().trim();
    if (!subject || !description || !this.formTypeId() || !this.formRequesterId()) {
      this.formError.set('Заполните тему, описание, тип и заявителя.');
      return;
    }
    const missing = firstMissingRequiredField(this.selectedTypeFields(), this.formFieldValues());
    if (missing) {
      this.formError.set(`Заполните обязательное поле «${missing.label}».`);
      return;
    }
    const assetValue = this.formFieldValues()['asset'];
    this.submitting.set(true);
    this.formError.set(null);
    this.facade
      .create({
        subject,
        description,
        typeId: this.formTypeId(),
        status: 'new',
        criticality: this.formCriticality(),
        requesterId: this.formRequesterId(),
        assigneeId: this.formAssigneeId() || null,
        assetId: typeof assetValue === 'string' && assetValue ? assetValue : null,
        createdAt: new Date().toISOString(),
        fieldValues: { ...this.formFieldValues() },
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.creatingOpen.set(false);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.formError.set(err instanceof Error ? err.message : 'Не удалось создать заявку');
        },
      });
  }
}
