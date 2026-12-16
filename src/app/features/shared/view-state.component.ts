import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { ViewStatus } from './view-status';

@Component({
  selector: 'app-view-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (status()) {
      @case ('loading') {
        <div class="ui-state" role="status" aria-live="polite">
          <span class="ui-spinner" aria-hidden="true"></span>
          <p>Загрузка…</p>
        </div>
      }
      @case ('empty') {
        <div class="ui-state">
          <h2>{{ emptyTitle() }}</h2>
          <p>{{ emptyText() }}</p>
        </div>
      }
      @case ('error') {
        <div class="ui-state" role="alert">
          <h2>Не удалось загрузить данные</h2>
          <p>{{ errorText() }}</p>
          <button type="button" class="ui-btn ui-btn-primary" (click)="retry()">Повторить</button>
        </div>
      }
      @default {
        <ng-content />
      }
    }
  `,
})
export class ViewStateComponent {
  readonly status = input<ViewStatus>('ready');
  readonly emptyTitle = input('Список пуст');
  readonly emptyText = input('Записей пока нет.');
  readonly errorText = input('Произошла ошибка при загрузке. Повторите попытку.');

  private readonly router = inject(Router);

  protected retry(): void {
    void this.router.navigate([], {
      queryParams: { view: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
