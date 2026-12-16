import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  dueAtFor,
  REQUEST_STATUS_LABELS,
  RequestStatus,
  slaState,
  SlaState,
} from '../../core/models/domain.models';
import { PortalRequestsFacade } from '../../core/store/requests.facade';
import { formatDate } from '../../core/utils/format-date';
import { ViewStateComponent } from '../shared/view-state.component';

const STATUS_CLASSES: Record<RequestStatus, string> = {
  new: 'status-warning',
  'in-progress': 'status-warning',
  resolved: 'status-success',
  closed: 'status-success',
  cancelled: 'status-danger',
};

const SLA_LABELS: Record<SlaState, string> = {
  ok: 'В срок',
  warning: 'Истекает скоро',
  breached: 'Просрочено',
  done: 'Выполнено',
};

@Component({
  selector: 'app-portal-requests-page',
  imports: [RouterLink, ViewStateComponent],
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
              <th>Срок решения</th>
            </tr>
          </thead>
          <tbody>
            @for (request of requestRows(); track request.id) {
              <tr>
                <td>
                  <a [routerLink]="['/portal/requests', request.id]">{{ request.number }}</a>
                </td>
                <td>
                  <a [routerLink]="['/portal/requests', request.id]">{{ request.subject }}</a>
                </td>
                <td [class]="request.statusClass">{{ request.status }}</td>
                <td>
                  {{ request.dueDate }}
                  <span [class]="request.slaClass">{{ request.slaLabel }}</span>
                </td>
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
    (this.data() ?? []).map((request) => {
      const done = request.status === 'resolved' || request.status === 'closed';
      const dueAt =
        request.resolutionDueAt ?? dueAtFor(request.createdAt, request.criticality, 'resolution');
      const state = slaState(dueAt, request.createdAt, done);
      return {
        id: request.id,
        number: request.number,
        subject: request.subject,
        status: REQUEST_STATUS_LABELS[request.status],
        statusClass: STATUS_CLASSES[request.status],
        dueDate: formatDate(dueAt),
        slaLabel: SLA_LABELS[state],
        slaClass:
          state === 'breached'
            ? 'status-danger'
            : state === 'warning'
              ? 'status-warning'
              : state === 'done'
                ? 'status-success'
                : '',
      };
    }),
  );

  constructor() {
    this.facade.load();
  }
}
