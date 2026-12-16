import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import {
  ASSET_STATUS_LABELS,
  AssetAttributeFieldType,
  AssetStatus,
} from '../../core/models/domain.models';
import { AssetsFacade } from '../../core/store/assets.facade';
import { formatDate } from '../../core/utils/format-date';
import { ViewStateComponent } from '../shared/view-state.component';

const STATUS_CLASSES: Record<AssetStatus, string> = {
  purchased: 'status-warning',
  'in-stock': 'status-warning',
  'in-use': 'status-success',
  'in-repair': 'status-warning',
  retired: 'status-danger',
};

const PAGE_SIZE = 6;

@Component({
  selector: 'app-assets-page',
  imports: [MatIconModule, RouterLink, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Оборудования нет"
    emptyText="Список активов пуст."
    errorText="Не удалось загрузить оборудование."
    (retryRequested)="facade.reload()"
  >
    <section class="metrics">
      <h1>Оборудование</h1>
      <div>
        @for (item of totals(); track item.label) {
          <article [class]="item.tone">
            <b>{{ item.label }}</b
            ><span>{{ item.value }}</span>
          </article>
        }
      </div>
    </section>
    <section class="ui-card list">
      <header class="ui-card-header">
        <h1>Оборудование</h1>
        <div class="actions">
          <button type="button" class="ui-btn ui-btn-primary" (click)="openCreate()">
            Добавить
          </button>
        </div>
      </header>
      <div class="filters">
        <label class="search-field">
          <span class="visually-hidden">Поиск активов</span>
          <input
            class="ui-field"
            placeholder="Поиск: ID, наименование, производитель, модель или класс"
            [value]="search()"
            (input)="onSearch(inputValue($event))"
          />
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
        <label>
          <span class="visually-hidden">Фильтр по классу</span>
          <select class="ui-field" (change)="onClassFilter(selectValue($event))">
            <option value="all">Все классы</option>
            @for (assetClass of assetClasses(); track assetClass.id) {
              <option [value]="assetClass.id">{{ assetClass.name }}</option>
            }
          </select>
        </label>
      </div>
      <div class="ui-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Класс</th>
              <th>id</th>
              <th>Наименование</th>
              <th>Производитель</th>
              <th>Модель</th>
              <th>Дата поступления</th>
              <th>Состояние</th>
            </tr>
          </thead>
          <tbody>
            @for (asset of pagedRows(); track asset.assetId) {
              <tr>
                <td>{{ asset.class }}</td>
                <td>{{ asset.id || '—' }}</td>
                <td>
                  <a [routerLink]="['/assets', asset.assetId]">{{ asset.name }}</a>
                </td>
                <td>{{ asset.vendor }}</td>
                <td>{{ asset.model }}</td>
                <td>{{ asset.date }}</td>
                <td [class]="asset.statusClass">{{ asset.status }}</td>
              </tr>
            }
            @if (pagedRows().length === 0) {
              <tr>
                <td colspan="7">По заданным условиям активы не найдены.</td>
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
    </section>
    @if (adding()) {
      <div class="ui-overlay">
        <section class="ui-modal modal-wide">
          <h2>Новое оборудование</h2>
          <p class="hint">С ID и складом актив получит статус «На складе», без ID — «Закуплен».</p>
          <form (submit)="submitCreate($event)">
            <div class="form-row">
              Класс *
              <select class="ui-field" (change)="onFormClass(selectValue($event))">
                @for (assetClass of assetClasses(); track assetClass.id) {
                  <option [value]="assetClass.id" [selected]="assetClass.id === formClassId()">
                    {{ assetClass.name }}
                  </option>
                }
              </select>
            </div>
            <div class="form-row">
              ID
              <input
                class="ui-field"
                placeholder="Инвентарный номер (если присвоен)"
                [value]="formInventoryId()"
                (input)="formInventoryId.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Наименование *
              <input
                class="ui-field"
                placeholder="Введите наименование"
                [value]="formName()"
                (input)="formName.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Производитель
              <input
                class="ui-field"
                [value]="formVendor()"
                (input)="formVendor.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Модель
              <input
                class="ui-field"
                [value]="formModel()"
                (input)="formModel.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Дата поступления
              <input
                class="ui-field"
                type="date"
                [value]="formReceivedAt()"
                (change)="formReceivedAt.set(inputValue($event))"
              />
            </div>
            <div class="form-row">
              Склад
              <select class="ui-field" (change)="formWarehouseId.set(selectValue($event))">
                <option value="">— Не выбран —</option>
                @for (warehouse of warehouses(); track warehouse.id) {
                  <option [value]="warehouse.id">{{ warehouse.label }}</option>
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
                        <option [value]="item.label">{{ item.label }}</option>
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
            @if (formError()) {
              <p class="ui-error">{{ formError() }}</p>
            }
            <footer class="ui-modal-actions">
              <button type="button" class="ui-btn" (click)="adding.set(false)">Отмена</button>
              <button type="submit" class="ui-btn ui-btn-primary" [disabled]="creating()">
                {{ creating() ? 'Добавление…' : 'Добавить' }}
              </button>
            </footer>
          </form>
        </section>
      </div>
    }
  </app-view-state>`,
  styles: `
    .metrics {
      margin-bottom: 18px;
      padding: 19px 14px 15px;
      border-radius: var(--itsm-radius-md);
      background: var(--itsm-color-surface);
    }
    .metrics h1 {
      margin: 0;
      color: var(--itsm-color-heading);
      font-size: var(--itsm-text-lg);
      font-weight: 500;
    }
    .metrics > div {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      margin-top: 21px;
    }
    .metrics article {
      display: grid;
      gap: 14px;
      min-height: 86px;
      padding: 0 13px;
      border-left: 1px solid var(--itsm-color-border-soft);
    }
    .metrics article:first-child {
      border: 0;
    }
    .metrics b {
      color: var(--itsm-color-primary);
      font-size: var(--itsm-text-md);
    }
    .metrics span {
      color: #67738a;
      font-weight: 500;
    }
    .metrics .orange b {
      color: var(--itsm-color-warning);
    }
    .metrics .purple b {
      color: #7d5bd5;
    }
    .metrics .red b {
      color: var(--itsm-color-danger);
    }
    .list {
      padding-bottom: 10px;
    }
    .actions {
      display: flex;
      gap: 12px;
    }
    .filters {
      display: grid;
      grid-template-columns: 1fr 180px 180px;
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
      margin: 4px 0 14px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-sm);
    }
    form {
      display: grid;
      gap: 14px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 160px 1fr;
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
    @media (max-width: 760px) {
      .metrics > div {
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }
      .metrics article:nth-child(3) {
        border-left: 0;
      }
      .filters {
        grid-template-columns: 1fr;
      }
    }
    @media (max-width: 420px) {
      .ui-card-header,
      .list footer {
        align-items: stretch;
        flex-direction: column;
      }
      .actions {
        width: 100%;
      }
      .actions .ui-btn {
        flex: 1;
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
export class AssetsPageComponent {
  protected readonly facade = inject(AssetsFacade);
  protected readonly status = this.facade.status;
  protected readonly adding = signal(false);
  protected readonly creating = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly search = signal('');
  protected readonly statusFilter = signal<AssetStatus | 'all'>('all');
  protected readonly classFilter = signal<string>('all');
  protected readonly page = signal(1);
  protected readonly statusOptions = Object.entries(ASSET_STATUS_LABELS).map(([value, label]) => ({
    value: value as AssetStatus,
    label,
  }));

  protected readonly formClassId = signal('');
  protected readonly formInventoryId = signal('');
  protected readonly formName = signal('');
  protected readonly formVendor = signal('');
  protected readonly formModel = signal('');
  protected readonly formReceivedAt = signal(new Date().toISOString().slice(0, 10));
  protected readonly formWarehouseId = signal('');
  protected readonly formAttributes = signal<Record<string, string | number | boolean>>({});

  private readonly data = this.facade.data;

  protected readonly assetClasses = computed(() => this.data()?.assetClasses ?? []);
  protected readonly warehouses = computed(
    () =>
      this.data()
        ?.dictionaries.find((dictionary) => dictionary.code === 'warehouses')
        ?.items.filter((item) => item.active) ?? [],
  );

  protected readonly totals = computed(() => {
    const assets = this.data()?.assets ?? [];
    return [
      { label: 'Классов', value: String(this.data()?.assetClasses.length ?? 0), tone: '' },
      { label: 'Всего оборудования', value: String(assets.length), tone: 'orange' },
      {
        label: 'В эксплуатации',
        value: String(assets.filter((asset) => asset.status === 'in-use').length),
        tone: 'purple',
      },
      {
        label: 'В ремонте',
        value: String(assets.filter((asset) => asset.status === 'in-repair').length),
        tone: 'red',
      },
    ];
  });

  private readonly filteredRows = computed(() => {
    const data = this.data();
    const query = this.search().trim().toLowerCase();
    const className = (id: string) =>
      data?.assetClasses.find((item) => item.id === id)?.name ?? '—';
    return (data?.assets ?? [])
      .map((asset) => ({
        assetId: asset.id,
        classId: asset.assetClassId,
        class: className(asset.assetClassId),
        id: asset.inventoryId,
        name: asset.name,
        vendor: asset.vendor,
        model: asset.model,
        date: formatDate(asset.receivedAt),
        statusCode: asset.status,
        status: ASSET_STATUS_LABELS[asset.status],
        statusClass: STATUS_CLASSES[asset.status],
      }))
      .filter((row) => {
        if (this.statusFilter() !== 'all' && row.statusCode !== this.statusFilter()) {
          return false;
        }
        if (this.classFilter() !== 'all' && row.classId !== this.classFilter()) {
          return false;
        }
        if (!query) {
          return true;
        }
        return [row.class, row.id, row.name, row.vendor, row.model]
          .join(' ')
          .toLowerCase()
          .includes(query);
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

  protected readonly attributeDefinitions = computed(() => {
    const classes = this.assetClasses();
    const selected = classes.find((item) => item.id === this.formClassId()) ?? classes[0];
    return selected?.attributes ?? [];
  });

  constructor() {
    this.facade.load();
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement | HTMLTextAreaElement).value;
  }

  protected selectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  protected onStatusFilter(value: string): void {
    this.statusFilter.set(value as AssetStatus | 'all');
    this.page.set(1);
  }

  protected onClassFilter(value: string): void {
    this.classFilter.set(value);
    this.page.set(1);
  }

  protected openCreate(): void {
    this.formError.set(null);
    this.formClassId.set(this.assetClasses()[0]?.id ?? '');
    this.formInventoryId.set('');
    this.formName.set('');
    this.formVendor.set('');
    this.formModel.set('');
    this.formReceivedAt.set(new Date().toISOString().slice(0, 10));
    this.formWarehouseId.set('');
    this.formAttributes.set({});
    this.adding.set(true);
  }

  protected onFormClass(value: string): void {
    this.formClassId.set(value);
    this.formAttributes.set({});
  }

  protected attributeValue(key: string): string | number | boolean | undefined {
    return this.formAttributes()[key];
  }

  protected attributeText(key: string): string {
    const value = this.formAttributes()[key];
    return value === undefined ? '' : String(value);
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

  protected setAttribute(key: string, type: AssetAttributeFieldType, value: string): void {
    const parsed = type === 'number' && value !== '' ? Number(value) : value;
    this.formAttributes.update((attributes) => ({ ...attributes, [key]: parsed }));
  }

  protected onAttributeCheckbox(key: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;
    this.formAttributes.update((attributes) => ({ ...attributes, [key]: checked }));
  }

  protected submitCreate(event: Event): void {
    event.preventDefault();
    if (this.creating()) {
      return;
    }
    const name = this.formName().trim();
    const classId = this.formClassId() || this.assetClasses()[0]?.id;
    if (!name || !classId) {
      this.formError.set('Укажите наименование и класс оборудования.');
      return;
    }
    const missingRequired = this.attributeDefinitions().find(
      (attribute) =>
        attribute.required &&
        (this.formAttributes()[attribute.key] === undefined ||
          this.formAttributes()[attribute.key] === ''),
    );
    if (missingRequired) {
      this.formError.set(`Заполните обязательное поле «${missingRequired.label}».`);
      return;
    }
    this.creating.set(true);
    this.formError.set(null);
    this.facade
      .createAsset({
        inventoryId: this.formInventoryId().trim(),
        name,
        assetClassId: classId,
        vendor: this.formVendor().trim(),
        model: this.formModel().trim(),
        warehouseId: this.formWarehouseId() || undefined,
        receivedAt: this.formReceivedAt()
          ? new Date(`${this.formReceivedAt()}T00:00:00`).toISOString()
          : new Date().toISOString(),
        attributes: { ...this.formAttributes() },
      })
      .subscribe({
        next: () => {
          this.creating.set(false);
          this.adding.set(false);
        },
        error: (err: unknown) => {
          this.creating.set(false);
          this.formError.set(err instanceof Error ? err.message : 'Не удалось создать актив');
        },
      });
  }
}
