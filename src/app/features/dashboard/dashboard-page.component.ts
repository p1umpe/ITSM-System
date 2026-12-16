import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ViewStateComponent } from '../shared/view-state.component';
import { viewStatus } from '../shared/view-status';

@Component({
  selector: 'app-dashboard-page',
  imports: [MatIconModule, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Нет данных"
    emptyText="Сводка появится, когда появятся активы и заявки."
    errorText="Не удалось загрузить сводку."
    ><section class="asset-summary">
      <h1>Текущий актив</h1>
      <div class="summary-grid">
        @for (item of assets; track item.label) {
          <article>
            <mat-icon [class]="item.tone">{{ item.icon }}</mat-icon
            ><b>{{ item.value }}</b
            ><span>{{ item.label }}</span>
          </article>
        }
      </div>
    </section>
    <section class="small-card">
      <h1>Текущие заявки</h1>
      <div class="summary-grid two">
        @for (item of currentRequests; track item.label) {
          <article>
            <mat-icon [class]="item.tone">{{ item.icon }}</mat-icon
            ><b>{{ item.value }}</b
            ><span>{{ item.label }}</span>
          </article>
        }
      </div>
    </section>
    <section class="small-card">
      <h1>Заявки</h1>
      <div class="summary-grid two">
        @for (item of requests; track item.label) {
          <article>
            <mat-icon [class]="item.tone">{{ item.icon }}</mat-icon
            ><b>{{ item.value }}</b
            ><span>{{ item.label }}</span>
          </article>
        }
      </div>
    </section></app-view-state
  >`,
  styles: `
    .asset-summary,
    .small-card {
      border-radius: 8px;
      background: var(--itsm-color-surface);
    }
    .asset-summary {
      max-width: 608px;
      padding: 21px 14px 12px;
    }
    .small-card {
      width: 338px;
      margin: 21px 6px 0;
      padding: 21px 12px 10px;
    }
    h1 {
      margin: 0 0 20px;
      color: var(--itsm-color-heading);
      font-size: 18px;
      font-weight: 500;
      text-align: center;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
    }
    .summary-grid.two {
      grid-template-columns: repeat(2, 1fr);
    }
    article {
      display: grid;
      justify-items: center;
      gap: 9px;
      padding: 6px 18px 10px;
      border-left: 1px solid var(--itsm-color-border-soft);
      text-align: center;
    }
    article:first-child {
      border-left: 0;
    }
    mat-icon {
      display: grid;
      width: 27px;
      height: 27px;
      place-items: center;
      border-radius: 5px;
      background: var(--itsm-color-primary-soft);
      color: var(--itsm-color-primary);
      font-size: 18px;
    }
    .orange {
      background: var(--itsm-color-warning-soft);
      color: var(--itsm-color-warning);
    }
    .purple {
      background: #f2efff;
      color: #8064e9;
    }
    .green {
      background: #edf8f1;
      color: var(--itsm-color-success);
    }
    b {
      color: #627087;
      font-size: 14px;
      font-weight: 500;
    }
    span {
      color: #404756;
      font-size: var(--itsm-text-sm);
    }
    @media (max-width: 760px) {
      .asset-summary {
        max-width: none;
      }
      .summary-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      .small-card {
        width: auto;
        margin-inline: 0;
      }
      article:nth-child(3) {
        border-left: 0;
      }
    }
    @media (max-width: 420px) {
      .summary-grid,
      .summary-grid.two {
        grid-template-columns: 1fr 1fr;
      }
      article {
        padding-inline: 8px;
      }
      span {
        font-size: 12px;
      }
    }
  `,
})
export class DashboardPageComponent {
  protected readonly status = viewStatus();
  protected readonly assets = [
    { icon: 'savings', value: '120', label: 'Закуплен', tone: '' },
    { icon: 'inventory_2', value: '120', label: 'На складе', tone: 'orange' },
    { icon: 'precision_manufacturing', value: '120', label: 'В эксплуатации', tone: 'orange' },
    { icon: 'settings', value: '120', label: 'В ремонте', tone: 'green' },
  ];
  protected readonly currentRequests = [
    { icon: 'inventory_2', value: '868', label: 'В обороте', tone: 'orange' },
    { icon: 'pending_actions', value: '200', label: 'Требуют обработки', tone: 'purple' },
  ];
  protected readonly requests = [
    { icon: 'account_circle', value: '31', label: 'Новая заявка', tone: '' },
    { icon: 'assignment', value: '21', label: 'В обработке', tone: 'purple' },
  ];
}
