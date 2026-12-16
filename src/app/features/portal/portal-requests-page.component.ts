import { Component, computed, inject } from '@angular/core';
import { REQUEST_STATUS_LABELS, RequestStatus } from '../../core/models/domain.models';
import { PortalRequestsFacade } from '../../core/store/requests.facade';
import { ViewStateComponent } from '../shared/view-state.component';

const STATUS_CLASSES: Record<RequestStatus, string> = {
  new: 'status-warning',
  'in-progress': 'status-warning',
  resolved: 'status-success',
  closed: 'status-success',
  cancelled: 'status-danger',
};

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
      (retryRequested)="facade.reload()"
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
            @for (request of requestRows(); track request.id) {
              <tr>
                <td>{{ request.number }}</td>
                <td>{{ request.subject }}</td>
                <td [class]="request.statusClass">{{ request.status }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </app-view-state>
  </section>`,
})
export class PortalRequestsPageComponent {
  protected readonly facade = inject(PortalRequestsFacade);
  protected readonly status = this.facade.status;
  private readonly data = this.facade.data;

  protected readonly requestRows = computed(() =>
    (this.data() ?? []).map((request) => ({
      id: request.id,
      number: request.number,
      subject: request.subject,
      status: REQUEST_STATUS_LABELS[request.status],
      statusClass: STATUS_CLASSES[request.status],
    })),
  );

  constructor() {
    this.facade.load();
  }
}
