import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  ASSET_STATUS_LABELS,
  ASSET_STATUS_TRANSITIONS,
  AssetAttributeFieldType,
  AssetHistoryEntry,
  AssetStatus,
  REQUEST_STATUS_LABELS,
} from '../../core/models/domain.models';
import { AssetCardFacade } from '../../core/store/assets.facade';
import { formatDate } from '../../core/utils/format-date';
import { ViewStateComponent } from '../shared/view-state.component';

type Tab = 'card' | 'history' | 'requests';

const HISTORY_KIND_LABELS: Record<AssetHistoryEntry['kind'], string> = {
  created: 'Создание',
  updated: 'Изменение',
  moved: 'Перемещение',
  'status-changed': 'Статус',
};

@Component({
  selector: 'app-asset-card-page',
  imports: [MatIconModule, RouterLink, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Актив не найден"
    emptyText="По этому адресу нет карточки актива."
    errorText="Не удалось загрузить карточку актива."
    (retryRequested)="facade.reload()"
  >
    @if (asset(); as current) {
      <section class="ui-card card">
        <header class="ui-card-header card-header">
          <div>
            <a class="back-link" routerLink="/assets"
              ><mat-icon>arrow_back</mat-icon><span>К списку оборудования</span></a
            >
            <h1>{{ current.name }}</h1>
            <p class="subtitle">
              {{ current.inventoryId || 'Без инвентарного номера' }} ·
              {{ statusLabel(current.status) }}
            </p>
          </div>
          <div class="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              class="ui-btn tab"
              [class.active]="tab() === 'card'"
              (click)="tab.set('card')"
            >
              Карточка
            </button>
            <button
              type="button"
              role="tab"
              class="ui-btn tab"
              [class.active]="tab() === 'history'"
              (click)="tab.set('history')"
            >
              История актива
            </button>
            <button
              type="button"
              role="tab"
              class="ui-btn tab"
              [class.active]="tab() === 'requests'"
              (click)="tab.set('requests')"
            >
              История заявок
            </button>
          </div>
        </header>

        @if (tab() === 'card') {
          <form class="card-form" (submit)="save($event)">
            <div class="form-row">
              Класс *
              <select class="ui-field" (change)="classId.set(selectValue($event))">
                @for (assetClass of assetClasses(); track assetClass.id) {
                  <option [value]="assetClass.id" [selected]="assetClass.id === classId()">
                    {{ assetClass.name }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              ID
              <input
                class="ui-field"
                placeholder="Инвентарный номер"
                [value]="inventoryId()"
                (input)="inventoryId.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Наименование *
              <input class="ui-field" [value]="name()" (input)="name.set(inputValue($event))" />
            </div>
            <div class="form-row">
              Производитель
              <input class="ui-field" [value]="vendor()" (input)="vendor.set(inputValue($event))" />
            </div>
            <div class="form-row">
              Модель
              <input class="ui-field" [value]="model()" (input)="model.set(inputValue($event))" />
            </div>
            <div class="form-row">
              Дата поступления
              <input
                class="ui-field"
                type="date"
                [value]="receivedAt()"
                (change)="receivedAt.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Склад
              <select class="ui-field" (change)="warehouseId.set(selectValue($event))">
                <option value="">— Не выбран —</option>
                @for (item of dictionaryItems('warehouses'); track item.id) {
                  <option [value]="item.id" [selected]="item.id === warehouseId()">
                    {{ item.label }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              Место хранения
              <select class="ui-field" (change)="locationId.set(selectValue($event))">
                <option value="">— Не выбрано —</option>
                @for (item of dictionaryItems('locations'); track item.id) {
                  <option [value]="item.id" [selected]="item.id === locationId()">
                    {{ item.label }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              Подразделение
              <select class="ui-field" (change)="departmentId.set(selectValue($event))">
                <option value="">— Не выбрано —</option>
                @for (item of dictionaryItems('departments'); track item.id) {
                  <option [value]="item.id" [selected]="item.id === departmentId()">
                    {{ item.label }}
                  </option>
                }
              </select>
            </div>

            @for (attribute of attributeDefinitions(); track attribute.key) {
              <div class="form-row">
                {{ attribute.label }}{{ attribute.required ? ' *' : '' }}
                @switch (attribute.type) {
                  @case ('checkbox') {
                    <label class="checkbox-field">
                      <input
                        type="checkbox"
                        [checked]="attributeValue(attribute.key) === true"
                        (change)="onAttributeCheckbox(attribute.key, $event)"
                      />
                      Да
                    </label>
                  }
                  @case ('number') {
                    <input
                      class="ui-field"
                      type="number"
                      [value]="attributeText(attribute.key)"
                      (input)="setAttribute(attribute.key, attribute.type, inputValue($event))"
                    />
                  }
                  @case ('date') {
                    <input
                      class="ui-field"
                      type="date"
                      [value]="attributeText(attribute.key)"
                      (change)="setAttribute(attribute.key, attribute.type, inputValue($event))"
                    />
                  }
                  @case ('textarea') {
                    <textarea
                      class="ui-field"
                      rows="3"
                      [value]="attributeText(attribute.key)"
                      (input)="setAttribute(attribute.key, attribute.type, inputValue($event))"
                    ></textarea>
                  }
                  @case ('dictionary') {
                    <select
                      class="ui-field"
                      (change)="setAttribute(attribute.key, attribute.type, selectValue($event))"
                    >
                      <option value="">— Выберите —</option>
                      @for (item of dictionaryItems(attribute.dictionaryCode); track item.id) {
                        <option
                          [value]="item.label"
                          [selected]="item.label === attributeText(attribute.key)"
                        >
                          {{ item.label }}
                        </option>
                      }
                    </select>
                  }
                  @default {
                    <input
                      class="ui-field"
                      [value]="attributeText(attribute.key)"
                      (input)="setAttribute(attribute.key, attribute.type, inputValue($event))"
                    />
                  }
                }
              </div>
            }

            <div class="status-box">
              <div>
                <b>Текущий статус:</b> {{ statusLabel(current.status) }}
                @if (allowedStatuses().length === 0) {
                  <p class="hint">Терминальный статус: дальнейшие переходы недоступны.</p>
                }
              </div>
              @if (allowedStatuses().length > 0) {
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
                    Сменить статус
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

            <footer class="card-actions">
              @if (current.status === 'purchased') {
                @if (confirmingDelete()) {
                  <span class="confirm-text">Удалить актив?</span>
                  <button type="button" class="ui-btn" (click)="confirmingDelete.set(false)">
                    Нет
                  </button>
                  <button
                    type="button"
                    class="ui-btn ui-btn-danger"
                    [disabled]="saving()"
                    (click)="remove()"
                  >
                    Да, удалить
                  </button>
                } @else {
                  <button
                    type="button"
                    class="ui-btn ui-btn-danger"
                    (click)="confirmingDelete.set(true)"
                  >
                    Удалить
                  </button>
                }
              } @else {
                <span class="hint">Удаление доступно только в статусе «Закуплен».</span>
              }
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="saving()">
                {{ saving() ? 'Сохранение…' : 'Сохранить' }}
              </button>
            </footer>
          </form>
        } @else if (tab() === 'history') {
          <div class="tab-body">
            @if (historyRows().length === 0) {
              <p class="hint">История изменений пуста.</p>
            } @else {
              <div class="ui-table-wrap">
                <table class="ui-table">
                  <thead>
                    <tr>
                      <th>Дата</th>
                      <th>Тип события</th>
                      <th>Описание</th>
                      <th>Автор</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (entry of historyRows(); track entry.id) {
                      <tr>
                        <td>{{ entry.date }}</td>
                        <td>{{ entry.kindLabel }}</td>
                        <td>{{ entry.description }}</td>
                        <td>{{ entry.author }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        } @else {
          <div class="tab-body">
            @if (requestRows().length === 0) {
              <p class="hint">С этим активом заявок не связано.</p>
            } @else {
              <div class="ui-table-wrap">
                <table class="ui-table">
                  <thead>
                    <tr>
                      <th>Номер</th>
                      <th>Тема</th>
                      <th>Статус</th>
                      <th>Заявитель</th>
                      <th>Дата создания</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (request of requestRows(); track request.id) {
                      <tr>
                        <td>{{ request.number }}</td>
                        <td>{{ request.subject }}</td>
                        <td>{{ request.status }}</td>
                        <td>{{ request.requester }}</td>
                        <td>{{ request.date }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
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
    .card-header h1 {
      margin-top: 6px;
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
    .subtitle {
      margin: 6px 0 0;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    .tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .tab.active {
      background: var(--itsm-color-primary-soft);
      color: var(--itsm-color-primary);
    }
    .card-form {
      display: grid;
      gap: 14px;
      max-width: 720px;
      padding: 0 18px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 180px 1fr;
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
    .checkbox-field {
      display: inline-flex;
      align-items: center;
      gap: 8px;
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
      width: min(260px, 100%);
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
    .ui-btn-danger {
      color: var(--itsm-color-danger);
    }
    .ui-btn-danger:hover {
      background: var(--itsm-color-danger-soft);
    }
    .card-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 12px;
      justify-content: space-between;
    }
    .confirm-text {
      color: var(--itsm-color-danger);
      font-size: var(--itsm-text-sm);
      font-weight: 500;
    }
    .tab-body {
      padding: 0 18px;
    }
    @media (max-width: 620px) {
      .form-row {
        grid-template-columns: 1fr;
        gap: 8px;
      }
      .card-actions {
        align-items: stretch;
        flex-direction: column;
      }
    }
  `,
})
export class AssetCardPageComponent {
  protected readonly facade = inject(AssetCardFacade);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;
  private readonly assetIdParam = toSignal(this.route.paramMap, { initialValue: null });

  protected readonly tab = signal<Tab>('card');
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly message = signal<string | null>(null);
  protected readonly confirmingDelete = signal(false);
  protected readonly statusTarget = signal('');

  protected readonly classId = signal('');
  protected readonly inventoryId = signal('');
  protected readonly name = signal('');
  protected readonly vendor = signal('');
  protected readonly model = signal('');
  protected readonly receivedAt = signal('');
  protected readonly warehouseId = signal('');
  protected readonly locationId = signal('');
  protected readonly departmentId = signal('');
  protected readonly attributes = signal<Record<string, string | number | boolean>>({});

  private readonly populatedFor = signal<string | null>(null);

  protected readonly asset = computed(() => this.data()?.asset ?? null);
  protected readonly assetClasses = computed(() => this.data()?.assetClasses ?? []);
  protected readonly allowedStatuses = computed<AssetStatus[]>(() => {
    const asset = this.asset();
    return asset ? ASSET_STATUS_TRANSITIONS[asset.status] : [];
  });
  protected readonly attributeDefinitions = computed(() => {
    const classes = this.assetClasses();
    const selected = classes.find((item) => item.id === this.classId()) ?? classes[0];
    return selected?.attributes ?? [];
  });
  protected readonly historyRows = computed(() => {
    const data = this.data();
    return (data?.history ?? []).map((entry) => ({
      id: entry.id,
      date: formatDate(entry.createdAt),
      kindLabel: HISTORY_KIND_LABELS[entry.kind],
      description: entry.description,
      author: data?.users.find((user) => user.id === entry.authorId)?.name ?? '—',
    }));
  });
  protected readonly requestRows = computed(() => {
    const data = this.data();
    const asset = this.asset();
    if (!data || !asset) {
      return [];
    }
    return data.requests
      .filter((request) => request.assetId === asset.id)
      .map((request) => ({
        id: request.id,
        number: request.number,
        subject: request.subject,
        status: REQUEST_STATUS_LABELS[request.status],
        requester: data.users.find((user) => user.id === request.requesterId)?.name ?? '—',
        date: formatDate(request.createdAt),
      }));
  });

  constructor() {
    effect(() => {
      const id = this.assetIdParam()?.get('id');
      if (id) {
        this.populatedFor.set(null);
        this.facade.loadAsset(id);
      }
    });
    effect(() => {
      const asset = this.asset();
      if (asset && this.populatedFor() !== asset.id) {
        this.populatedFor.set(asset.id);
        this.populate(asset);
      }
    });
    this.destroyRef.onDestroy(() => this.facade.destroy());
  }

  private populate(asset: import('../../core/models/domain.models').Asset): void {
    this.classId.set(asset.assetClassId);
    this.inventoryId.set(asset.inventoryId);
    this.name.set(asset.name);
    this.vendor.set(asset.vendor);
    this.model.set(asset.model);
    this.receivedAt.set(asset.receivedAt.slice(0, 10));
    this.warehouseId.set(asset.warehouseId ?? '');
    this.locationId.set(asset.locationId ?? '');
    this.departmentId.set(asset.departmentId ?? '');
    this.attributes.set({ ...asset.attributes });
    this.statusTarget.set('');
    this.formError.set(null);
    this.message.set(null);
    this.confirmingDelete.set(false);
  }

  protected statusLabel(status: AssetStatus): string {
    return ASSET_STATUS_LABELS[status];
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected dictionaryItems(code: string | undefined) {
    if (!code) {
      return [];
    }
    return (
      this.data()
        ?.dictionaries.find((dictionary) => dictionary.code === code)
        ?.items.filter((item) => item.active) ?? []
    );
  }

  protected attributeValue(key: string): string | number | boolean | undefined {
    return this.attributes()[key];
  }

  protected attributeText(key: string): string {
    const value = this.attributes()[key];
    return value === undefined ? '' : String(value);
  }

  protected setAttribute(key: string, type: AssetAttributeFieldType, value: string): void {
    const parsed = type === 'number' && value !== '' ? Number(value) : value;
    this.attributes.update((attributes) => ({ ...attributes, [key]: parsed }));
  }

  protected onAttributeCheckbox(key: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.attributes.update((attributes) => ({ ...attributes, [key]: checked }));
  }

  protected save(event: Event): void {
    event.preventDefault();
    if (this.saving()) {
      return;
    }
    const name = this.name().trim();
    if (!name) {
      this.formError.set('Наименование обязательно для заполнения.');
      return;
    }
    const missingRequired = this.attributeDefinitions().find(
      (attribute) =>
        attribute.required &&
        (this.attributes()[attribute.key] === undefined || this.attributes()[attribute.key] === ''),
    );
    if (missingRequired) {
      this.formError.set(`Заполните обязательное поле «${missingRequired.label}».`);
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    this.facade
      .updateAsset({
        assetClassId: this.classId(),
        inventoryId: this.inventoryId().trim(),
        name,
        vendor: this.vendor().trim(),
        model: this.model().trim(),
        receivedAt: this.receivedAt()
          ? new Date(`${this.receivedAt()}T00:00:00`).toISOString()
          : undefined,
        warehouseId: this.warehouseId() || undefined,
        locationId: this.locationId() || undefined,
        departmentId: this.departmentId() || undefined,
        attributes: { ...this.attributes() },
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.message.set('Изменения сохранены.');
        },
        error: (err: unknown) => {
          this.saving.set(false);
          this.formError.set(err instanceof Error ? err.message : 'Не удалось сохранить актив');
        },
      });
  }

  protected changeStatus(): void {
    const target = this.statusTarget() as AssetStatus;
    if (!target || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.message.set(null);
    this.facade.updateAsset({ status: target }).subscribe({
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

  protected remove(): void {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    this.formError.set(null);
    this.facade.deleteAsset().subscribe({
      next: () => void this.router.navigateByUrl('/assets'),
      error: (err: unknown) => {
        this.saving.set(false);
        this.confirmingDelete.set(false);
        this.formError.set(err instanceof Error ? err.message : 'Не удалось удалить актив');
      },
    });
  }
}
