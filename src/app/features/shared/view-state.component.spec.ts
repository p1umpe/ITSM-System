import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ViewStateComponent } from './view-state.component';
import { ViewStatus } from './view-status';

@Component({
  imports: [ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Список пуст"
    emptyText="Записей нет."
    errorText="Ошибка загрузки."
    (retryRequested)="retries.set(retries() + 1)"
    ><p>Содержимое готово</p></app-view-state
  >`,
})
class HostComponent {
  readonly status = signal<ViewStatus>('ready');
  readonly retries = signal(0);
}

describe('ViewStateComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HostComponent],
    });
  });

  it('projects content when the route is ready', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Содержимое готово');
  });

  it('shows loading, empty and error states', () => {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;

    host.status.set('loading');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Загрузка');

    host.status.set('empty');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Список пуст');
    expect(fixture.nativeElement.textContent).not.toContain('Содержимое готово');

    host.status.set('error');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Ошибка загрузки');
    expect(fixture.nativeElement.querySelector('button')?.textContent).toContain('Повторить');
  });

  it('emits retryRequested when retry is clicked', () => {
    const fixture = TestBed.createComponent(HostComponent);
    const host = fixture.componentInstance;
    host.status.set('error');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button').click();
    fixture.detectChanges();

    expect(host.retries()).toBe(1);
  });
});
