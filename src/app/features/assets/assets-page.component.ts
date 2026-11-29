import { Component, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-assets-page',
  imports: [MatIconModule],
  template: `<section class="metrics">
      <h1>Оборудование</h1>
      <div>
        @for (item of totals; track item.label) {
          <article [class]="item.tone">
            <b>{{ item.label }}</b
            ><span>{{ item.value }}</span>
          </article>
        }
      </div>
    </section>
    <section class="list">
      <header>
        <h1>Оборудование</h1>
        <div>
          <button class="primary" (click)="adding.set(true)">Добавить</button
          ><button class="filter"><mat-icon>filter_list</mat-icon>Фильтры</button>
        </div>
      </header>
      <div class="table-scroll">
        <table>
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
            @for (asset of assets; track $index) {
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
      <footer><span>Страница 1 из 10</span><button class="filter">Далее</button></footer>
    </section>
    @if (adding()) {
      <div class="overlay">
        <section class="modal">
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
          <footer>
            <button class="plain" (click)="adding.set(false)">Отмена</button
            ><button class="primary" (click)="adding.set(false)">Добавить</button>
          </footer>
        </section>
      </div>
    }`,
  styles: `
    .metrics,
    .list {
      border-radius: 8px;
      background: #fff;
    }
    .metrics {
      padding: 19px 14px 15px;
      margin-bottom: 18px;
    }
    .metrics h1,
    .list h1 {
      margin: 0;
      color: #404754;
      font-size: 18px;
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
      border-left: 1px solid #eef0f4;
    }
    .metrics article:first-child {
      border: 0;
    }
    .metrics b {
      color: #1873ee;
      font-size: 14px;
    }
    .metrics span {
      color: #67738a;
      font-weight: 500;
    }
    .metrics .orange b {
      color: #f68a25;
    }
    .metrics .purple b {
      color: #7d5bd5;
    }
    .metrics .red b {
      color: #ff6464;
    }
    .list {
      padding: 20px 0 10px;
    }
    .list header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0 19px 14px;
    }
    .list header div {
      display: flex;
      gap: 56px;
    }
    .primary,
    .filter,
    .plain {
      height: 36px;
      padding: 0 14px;
      border: 0;
      border-radius: 4px;
      font: 500 13px Roboto;
      cursor: pointer;
    }
    .primary {
      background: #1f70e8;
      color: #fff;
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
    .plain {
      background: transparent;
      color: #748198;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 13px;
    }
    th,
    td {
      height: 42px;
      padding: 0 14px;
      border-top: 1px solid #edf0f4;
      color: #4c586e;
      text-align: left;
    }
    th {
      color: #72809a;
      font-weight: 400;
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
      font-size: 13px;
      line-height: 20px;
      text-align: center;
    }
    .upload a {
      color: #1769e8;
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
      font-size: 14px;
    }
    .field {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 11px;
      height: 40px;
      padding: 0 13px;
      border: 1px solid #d6dce6;
      border-radius: 8px;
      color: #a0aabd;
    }
    .field mat-icon {
      color: #1e2228;
      font-size: 20px;
    }
    .modal footer {
      display: flex;
      justify-content: flex-end;
      gap: 15px;
      margin-top: 30px;
    }
    @media (max-width: 760px) {
      .metrics > div {
        grid-template-columns: repeat(2, 1fr);
        gap: 16px;
      }
      .metrics article:nth-child(3) {
        border-left: 0;
      }
      .list header div {
        gap: 8px;
      }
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
export class AssetsPageComponent {
  protected readonly adding = signal(false);
  protected readonly fields = ['Класс', 'ID', 'Производитель', 'Модель', 'Дата поступления'];
  protected readonly totals = [
    { label: 'Классов', value: '14', tone: '' },
    { label: 'Всего оборудования', value: '868', tone: 'orange' },
    { label: 'В работе', value: '5', tone: 'purple' },
    { label: 'В обработке', value: '12', tone: 'red' },
  ];
  protected readonly assets = Array.from({ length: 9 }, (_, index) => ({
    class: 'Принтер',
    id: '121321',
    vendor: 'epson',
    model: 'Ix 242',
    date: [
      '11/12/26',
      '21/12/22',
      '5/12/22',
      '8/12/22',
      '9/1/23',
      '9/1/23',
      '15/12/23',
      '6/6/23',
      '11/11/22',
    ][index],
    status:
      index === 1 || index === 3 || index === 6
        ? 'Списан'
        : index === 8
          ? 'В обработке'
          : 'В работе',
    statusClass:
      index === 1 || index === 3 || index === 6 ? 'red' : index === 8 ? 'orange' : 'green',
  }));
}
