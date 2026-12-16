import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ViewStateComponent } from '../shared/view-state.component';
import { viewStatus } from '../shared/view-status';

@Component({
  selector: 'app-requests-page',
  imports: [MatIconModule, ViewStateComponent],
  template: `<section class="ui-card list">
    <header class="ui-card-header">
      <h1>Заявки</h1>
      <button type="button" class="ui-btn ui-btn-secondary">
        <mat-icon>filter_list</mat-icon>Фильтры
      </button>
    </header>
    <app-view-state
      [status]="status()"
      emptyTitle="Заявок нет"
      emptyText="Очередь заявок пуста."
      errorText="Не удалось загрузить заявки."
    >
      <div class="ui-table-wrap">
        <table class="ui-table is-clickable">
          <thead>
            <tr>
              <th>Заявитель</th>
              <th>Производитель</th>
              <th>id</th>
              <th>Исполнитель</th>
              <th>Дата поступления</th>
              <th>Состояние</th>
            </tr>
          </thead>
          <tbody>
            @for (request of requests; track $index) {
              <tr tabindex="0" (click)="opened.set(request)" (keydown.enter)="opened.set(request)">
                <td>{{ request.applicant }}</td>
                <td>{{ request.vendor }}</td>
                <td>{{ request.id }}</td>
                <td>{{ request.owner }}</td>
                <td>{{ request.date }}</td>
                <td [class]="request.statusClass">{{ request.status }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <footer>
        <span>Страница 1 из 10</span
        ><button type="button" class="ui-btn ui-btn-secondary">Далее</button>
      </footer>
    </app-view-state>
    @if (opened(); as request) {
      <div class="ui-overlay">
        <section class="ui-modal">
          <h2>Информация по заявке</h2>
          <div class="upload"></div>
          <form>
            <div class="form-row">
              Заявитель
              <div class="field">{{ request.applicant }}</div>
            </div>
            <div class="form-row">
              ID
              <div class="field"><input class="ui-field" value="321546" disabled /></div>
            </div>
            <div class="form-row">
              Производитель
              <div class="field">{{ request.vendor }}</div>
            </div>
            <div class="form-row">
              Модель
              <div class="field">Ix123</div>
            </div>
            <div class="form-row">
              Дата поступления
              <div class="field">{{ request.date }}</div>
            </div>
            <div class="form-row">
              Исполнитель
              <div class="field">{{ request.owner }}<mat-icon>keyboard_arrow_down</mat-icon></div>
            </div>
          </form>
          <footer class="ui-modal-actions">
            <button type="button" class="ui-btn" (click)="opened.set(null)">Отмена</button
            ><button type="button" class="ui-btn ui-btn-primary" (click)="opened.set(null)">
              Изменить
            </button>
          </footer>
        </section>
      </div>
    }
  </section>`,
  styles: `
    .list {
      padding-bottom: 10px;
    }
    .ui-card-header mat-icon {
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
      width: 74px;
      height: 74px;
      margin: 13px auto 27px;
      border: 1px dashed #9ba3b1;
      border-radius: 10px;
    }
    form {
      display: grid;
      gap: 20px;
    }
    .form-row {
      display: grid;
      grid-template-columns: 150px 1fr;
      align-items: center;
      color: #4b566b;
      font-size: var(--itsm-text-md);
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      min-height: 40px;
      padding: 0 13px;
      border: 1px solid var(--itsm-color-border);
      border-radius: var(--itsm-radius-md);
      color: #8e9ab1;
    }
    .field .ui-field {
      height: 36px;
      padding: 0;
      border: 0;
      background: transparent;
    }
    .field mat-icon {
      color: #1d252c;
      font-size: 20px;
    }
    @media (max-width: 760px) {
      .list footer {
        gap: 12px;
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
    }
  `,
})
export class RequestsPageComponent {
  protected readonly status = viewStatus();
  protected readonly opened = signal<RequestRow | null>(null);
  protected readonly requests: RequestRow[] = Array.from({ length: 14 }, (_, index) => ({
    applicant: index === 0 ? 'Иванов Иван' : 'Степанов Степан',
    vendor: index === 0 ? 'Epson' : 'Canon',
    id: index === 0 ? '121321' : '254687',
    owner: index === 1 ? 'Алексей Борщ' : 'Данилов Даниил',
    date: '11/12/26',
    status:
      index === 2 || index === 5 || index === 11
        ? 'Требует обработки'
        : index === 9
          ? 'В обработке'
          : 'Выполнено',
    statusClass:
      index === 2 || index === 5 || index === 11
        ? 'status-danger'
        : index === 9
          ? 'status-warning'
          : 'status-success',
  }));
}

interface RequestRow {
  applicant: string;
  vendor: string;
  id: string;
  owner: string;
  date: string;
  status: string;
  statusClass: string;
}
