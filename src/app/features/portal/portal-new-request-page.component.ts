import { Component } from '@angular/core';
import { ViewStateComponent } from '../shared/view-state.component';
import { viewStatus } from '../shared/view-status';

@Component({
  selector: 'app-portal-new-request-page',
  imports: [ViewStateComponent],
  template: `<section class="ui-card form-card">
    <header class="ui-card-header"><h1>Новая заявка</h1></header>
    <app-view-state
      [status]="status()"
      emptyTitle="Форма недоступна"
      emptyText="Сейчас нельзя создать заявку."
      errorText="Не удалось открыть форму заявки."
    >
      <form>
        <label>Тема<input class="ui-field" placeholder="Кратко опишите проблему" /></label>
        <label
          >Описание<textarea class="ui-field" rows="4" placeholder="Что произошло"></textarea>
        </label>
        <label
          >Критичность
          <select class="ui-field">
            <option>Низкая</option>
            <option>Средняя</option>
            <option>Высокая</option>
          </select></label
        >
        <button type="button" class="ui-btn ui-btn-primary">Отправить</button>
      </form>
    </app-view-state>
  </section>`,
  styles: `
    .form-card {
      max-width: 560px;
    }
    form {
      display: grid;
      gap: 14px;
      padding: 0 18px 20px;
    }
    label {
      display: grid;
      gap: 6px;
      color: var(--itsm-color-text-muted);
      font-size: 12px;
    }
    textarea.ui-field {
      height: auto;
      padding: 10px 11px;
      resize: vertical;
    }
  `,
})
export class PortalNewRequestPageComponent {
  protected readonly status = viewStatus();
}
