import { Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ASSET_STATUS_LABELS, AssetStatus } from '../../core/models/domain.models';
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

@Component({
  selector: 'app-assets-page',
  imports: [MatIconModule, ViewStateComponent],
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
          <button type="button" class="ui-btn ui-btn-primary" (click)="adding.set(true)">
            Добавить</button
          ><button type="button" class="ui-btn ui-btn-secondary">
            <mat-icon>filter_list</mat-icon>Фильтры
          </button>
        </div>
      </header>
      <div class="ui-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Класс</th>
              <th>id</th>
              <th>Производитель</th>
              <th>Модель</th>
              <th>Дата поступления</th>
              <th>Состояние</th>
            </tr>
          </thead>
          <tbody>
            @for (asset of assetRows(); track asset.inventoryId) {
              <tr>
                <td>{{ asset.class }}</td>
                <td>{{ asset.id }}</td>
                <td>{{ asset.vendor }}</td>
                <td>{{ asset.model }}</td>
                <td>{{ asset.date }}</td>
                <td [class]="asset.statusClass">{{ asset.status }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <footer>
        <span>{{ pageLabel() }}</span
        ><button type="button" class="ui-btn ui-btn-secondary">Далее</button>
      </footer>
    </section>
    @if (adding()) {
      <div class="ui-overlay">
        <section class="ui-modal">
          <h2>Новое оборудование</h2>
          <div class="upload">
            <span></span>
            <p>Перенесите изображение<br />или <a>Загрузите</a></p>
          </div>
          <form>
            @for (field of fields; track field) {
              <div class="form-row">
                {{ field }}
                <div class="field">
                  @if (field === 'ID') {
                    <span>Введите id</span>
                  } @else if (field === 'Дата поступления') {
                    <span>Выберите дату</span><mat-icon>calendar_month</mat-icon>
                  } @else {
                    <mat-icon>keyboard_arrow_down</mat-icon><mat-icon>add</mat-icon>
                  }
                </div>
              </div>
            }
          </form>
          <footer class="ui-modal-actions">
            <button type="button" class="ui-btn" (click)="adding.set(false)">Отмена</button
            ><button type="button" class="ui-btn ui-btn-primary" (click)="adding.set(false)">
              Добавить
            </button>
          </footer>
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
      gap: 56px;
    }
    .actions mat-icon {
      width: 18px;
      height: 18px;
      font-size: 18px;
    }
    .list footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 104px;
      padding: 10px 11px 0;
      color: #59657a;
      font-size: var(--itsm-text-sm);
    }
    .upload {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin: 13px 0 25px;
    }
    .upload > span {
      width: 74px;
      height: 74px;
      border: 1px dashed #9ba3b1;
      border-radius: 10px;
    }
    .upload p {
      color: #8a96ab;
      font-size: var(--itsm-text-sm);
      line-height: 20px;
      text-align: center;
    }
    .upload a {
      color: var(--itsm-color-primary);
    }
    form {
      display: grid;
      gap: 20px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 140px 1fr;
      align-items: center;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 11px;
      height: 40px;
      padding: 0 13px;
      border: 1px solid var(--itsm-color-border);
      border-radius: var(--itsm-radius-md);
      color: #a0aabd;
    }
    .field:focus-within {
      border: 2px solid var(--itsm-color-focus);
    }
    .field mat-icon {
      color: #1e2228;
      font-size: 20px;
    }
    @media (max-width: 760px) {
      .metrics > div {
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }
      .metrics article:nth-child(3) {
        border-left: 0;
      }
      .actions,
      .list footer {
        gap: 12px;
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
    }
  `,
})
export class AssetsPageComponent {
  protected readonly facade = inject(AssetsFacade);
  protected readonly status = this.facade.status;
  protected readonly adding = signal(false);
  protected readonly fields = ['Класс', 'ID', 'Производитель', 'Модель', 'Дата поступления'];

  private readonly data = this.facade.data;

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

  protected readonly assetRows = computed(() => {
    const data = this.data();
    const className = (id: string) =>
      data?.assetClasses.find((item) => item.id === id)?.name ?? '—';
    return (data?.assets ?? []).map((asset) => ({
      class: className(asset.assetClassId),
      id: asset.inventoryId,
      inventoryId: asset.inventoryId,
      vendor: asset.vendor,
      model: asset.model,
      date: formatDate(asset.receivedAt),
      status: ASSET_STATUS_LABELS[asset.status],
      statusClass: STATUS_CLASSES[asset.status],
    }));
  });

  protected readonly pageLabel = computed(() => {
    const total = this.data()?.assets.length ?? 0;
    return `Страница 1 из ${Math.max(1, Math.ceil(total / 9))}`;
  });

  constructor() {
    this.facade.load();
  }
}
