import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('application routes', () => {
  const paths = routes.map((route) => route.path);
  const workspace = routes.find((route) => route.path === '')?.children?.map((route) => route.path);
  const portal = routes
    .find((route) => route.path === 'portal')
    ?.children?.map((route) => route.path);

  it('registers the workspace and portal routes', () => {
    expect(paths).toEqual(expect.arrayContaining(['login', 'portal', '']));
    expect(workspace).toEqual(
      expect.arrayContaining(['dashboard', 'requests', 'assets', 'reports', 'administration', '']),
    );
    expect(portal).toEqual(expect.arrayContaining(['', 'requests', 'new']));
  });

  it('renders loading, empty and error states on every screen', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
    const harness = await RouterTestingHarness.create();
    const screens = [
      ['/dashboard?view=loading', 'Загрузка'],
      ['/dashboard?view=empty', 'Нет данных'],
      ['/dashboard?view=error', 'Не удалось загрузить сводку'],
      ['/assets?view=empty', 'Оборудования нет'],
      ['/requests?view=error', 'Не удалось загрузить заявки'],
      ['/reports?view=loading', 'Загрузка'],
      ['/administration?view=empty', 'Раздел пуст'],
      ['/portal/requests?view=empty', 'Заявок нет'],
      ['/portal/new?view=error', 'Не удалось открыть форму заявки'],
    ] as const;

    for (const [url, text] of screens) {
      await harness.navigateByUrl(url);
      expect(harness.routeNativeElement?.textContent).toContain(text);
    }
  });
});
