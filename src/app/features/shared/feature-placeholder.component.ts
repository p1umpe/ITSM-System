import { Component, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DashboardFacade } from '../../core/store/dashboard.facade';
import { ViewStateComponent } from './view-state.component';

@Component({
  selector: 'app-feature-placeholder',
  imports: [MatButtonModule, MatCardModule, MatIconModule, ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Раздел пуст"
    [emptyText]="'В разделе «' + title() + '» пока нет записей.'"
    errorText="Не удалось загрузить раздел."
    (retryRequested)="facade.reload()"
    ><header>
      <p>{{ eyebrow() }}</p>
      <h1>{{ title() }}</h1>
      <span>{{ description() }}</span>
    </header>
    <section class="stats">
      <mat-card appearance="outlined"
        ><mat-icon>{{ icon() }}</mat-icon
        ><b>{{ metric() }}</b
        ><span>{{ metricLabel() }}</span></mat-card
      ><mat-card appearance="outlined"
        ><mat-icon>schedule</mat-icon><b>В работе</b><span>Раздел готов к развитию</span></mat-card
      >
    </section>
    <mat-card class="empty" appearance="outlined"
      ><mat-icon>{{ icon() }}</mat-icon>
      <h2>{{ title() }} — стартовый раздел</h2>
      <p>Каркас маршрута и UI-компонентов готов. Здесь появятся рабочие сценарии модуля.</p>
      <button mat-flat-button>Создать запись</button></mat-card
    ></app-view-state
  >`,
  styles: `
    header {
      margin-bottom: 32px;
    }
    header > p {
      margin: 0 0 7px;
      color: var(--itsm-color-primary);
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }
    h1 {
      margin: 0 0 8px;
      color: var(--itsm-color-text-strong);
      font-size: 28px;
      font-weight: 500;
      letter-spacing: -0.02em;
    }
    header > span,
    .empty p {
      color: var(--itsm-color-text-soft);
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .stats mat-card {
      padding: 24px;
      border-color: var(--itsm-color-border-soft);
      box-shadow: none;
    }
    .stats mat-icon {
      color: var(--itsm-color-primary);
    }
    .stats b {
      display: block;
      margin: 18px 0 5px;
      color: var(--itsm-color-text-strong);
      font-size: 25px;
      font-weight: 500;
    }
    .stats span {
      color: var(--itsm-color-text-soft);
      font-size: 13px;
    }
    .empty {
      display: grid;
      place-items: center;
      margin-top: 28px;
      padding: 54px 24px;
      border-color: var(--itsm-color-border-soft);
      text-align: center;
      box-shadow: none;
    }
    .empty > mat-icon {
      width: 44px;
      height: 44px;
      font-size: 44px;
      color: var(--itsm-color-primary);
    }
    .empty h2 {
      margin: 19px 0 8px;
      color: var(--itsm-color-heading);
      font-size: 21px;
      font-weight: 500;
    }
    .empty p {
      max-width: 430px;
      margin: 0 0 16px;
    }
    .empty button {
      --mat-button-filled-container-color: var(--itsm-color-primary);
      --mat-button-filled-label-text-color: #fff;
    }
    @media (max-width: 700px) {
      .stats {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class FeaturePlaceholderComponent {
  protected readonly facade = inject(DashboardFacade);
  protected readonly status = this.facade.status;
  readonly eyebrow = input.required<string>();
  readonly title = input.required<string>();
  readonly description = input.required<string>();
  readonly icon = input.required<string>();
  readonly metric = input.required<string>();
  readonly metricLabel = input.required<string>();

  constructor() {
    this.facade.load();
  }
}
