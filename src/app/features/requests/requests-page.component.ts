import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-requests-page',
  imports: [MatIconModule],
  template: `<section class="list">
      <header>
        <h1>Заявки</h1>
        <button class="filter"><mat-icon>filter_list</mat-icon>Фильтры</button>
      </header>
      <div class="table-scroll">
        <table>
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
              <tr tabindex="0" (click)="opened.set(request)">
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
      <footer><span>Страница 1 из 10</span><button class="filter">Далее</button></footer>
    </section>
    @if (opened(); as request) {
      <div class="overlay">
        <section class="modal">
          <h2>Информация по заявке</h2>
          <div class="upload"></div>
          <form>
            <div class="form-row">
              Заявитель
              <div class="field">{{ request.applicant }}</div>
            </div>
            <div class="form-row">
              ID
              <div class="field">321546</div>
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
          <footer>
            <button class="plain" (click)="opened.set(null)">Отмена</button
            ><button class="primary" (click)="opened.set(null)">Изменить</button>
          </footer>
        </section>
      </div>
    }`,
  styles: `
    .list {
      overflow: hidden;
      border-radius: 8px;
      background: #fff;
      padding: 20px 0 10px;
    }
    .list header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 18px 13px;
    }
    .list h1 {
      margin: 0;
      color: #3f4654;
      font-size: 18px;
      font-weight: 500;
    }
    .filter,
    .plain,
    .primary {
      height: 36px;
      padding: 0 14px;
      border: 0;
      border-radius: 4px;
      font: 500 13px Roboto;
      cursor: pointer;
    }
    .filter {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      border: 1px solid #d6dce5;
      background: #fff;
      color: #657188;
    }
    .filter mat-icon {
      font-size: 18px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      height: 42px;
      padding: 0 15px;
      border-top: 1px solid #f0f2f5;
      color: #4c586e;
      text-align: left;
    }
    th {
      color: #718099;
      font-weight: 400;
    }
    tbody tr {
      cursor: pointer;
    }
    tbody tr:hover {
      background: #f8fbff;
    }
    td.green {
      color: #0cad66;
    }
    td.red {
      color: #f44646;
    }
    td.orange {
      color: #ef901e;
    }
    .table-scroll {
      overflow-x: auto;
    }
    .list footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 104px;
      padding: 10px 11px 0;
      color: #59657a;
      font-size: 13px;
    }
    .overlay {
      position: fixed;
      z-index: 3;
      inset: 0;
      display: grid;
      place-items: center;
      background: rgba(234, 237, 241, 0.81);
      backdrop-filter: blur(1px);
    }
    .modal {
      width: min(440px, calc(100vw - 32px));
      padding: 25px 25px 10px;
      border-radius: 9px;
      background: #fff;
      box-shadow: 0 16px 40px rgba(42, 55, 75, 0.08);
    }
    h2 {
      margin: 0;
      color: #37404e;
      font-size: 19px;
      font-weight: 500;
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
      font-size: 14px;
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      height: 40px;
      padding: 0 13px;
      border: 1px solid #d6dce6;
      border-radius: 8px;
      color: #8e9ab1;
    }
    .field mat-icon {
      color: #1d252c;
      font-size: 20px;
    }
    .modal footer {
      display: flex;
      justify-content: flex-end;
      gap: 15px;
      margin-top: 13px;
    }
    .plain {
      background: transparent;
      color: #748198;
    }
    .primary {
      background: #1f70e8;
      color: #fff;
    }
    @media (max-width: 760px) {
      .list footer {
        gap: 20px;
      }
      .modal label {
        grid-template-columns: 1fr;
        gap: 8px;
      }
    }
  `,
})
export class RequestsPageComponent {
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
      index === 2 || index === 5 || index === 11 ? 'red' : index === 9 ? 'orange' : 'green',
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
