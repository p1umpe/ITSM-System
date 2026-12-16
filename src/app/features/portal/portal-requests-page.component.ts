import { Component } from '@angular/core';
import { ViewStateComponent } from '../shared/view-state.component';
import { viewStatus } from '../shared/view-status';

@Component({
  selector: 'app-portal-requests-page',
  imports: [ViewStateComponent],
  template: `<section class="ui-card">
    <header class="ui-card-header"><h1>Мои заявки</h1></header>
    <app-view-state
      [status]="status()"
      emptyTitle="Заявок нет"
      emptyText="Вы ещё не создавали заявки."
      errorText="Не удалось загрузить ваши заявки."
    >
      <div class="ui-table-wrap">
        <table class="ui-table">
          <thead>
            <tr>
              <th>Номер</th>
              <th>Тема</th>
              <th>Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>SD-1042</td>
              <td>Нет доступа к принтеру</td>
              <td class="status-warning">В обработке</td>
            </tr>
            <tr>
              <td>SD-1038</td>
              <td>Запрос доступа к папке</td>
              <td class="status-success">Выполнено</td>
            </tr>
          </tbody>
        </table>
      </div>
    </app-view-state>
  </section>`,
})
export class PortalRequestsPageComponent {
  protected readonly status = viewStatus();
}
