import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ViewStateComponent } from './view-state.component';
import { ViewStatus } from './view-status';

@Component({
  imports: [ViewStateComponent],
  template: `<app-view-state
    [status]="status()"
    emptyTitle="Список пуст"
    emptyText="Записей нет."
    errorText="Ошибка загрузки."
    ><p>Содержимое готово</p></app-view-state
  >`,
})
class HostComponent {
  readonly status = signal<ViewStatus>('ready');
}

describe('ViewStateComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '', component: HostComponent }])],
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

  it('clears the preview state when retry is clicked', async () => {
    const fixture = TestBed.createComponent(HostComponent);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/?view=error');
    fixture.componentInstance.status.set('error');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();

    expect(router.parseUrl(router.url).queryParams['view']).toBeUndefined();
  });
});
