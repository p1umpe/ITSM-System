import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { ITSM_API } from './core/api/api.interfaces';
import { MemoryStorage, MockItsmApi } from './core/api/mock/mock-itsm-api';
import { routes } from './app.routes';

async function waitForText(harness: RouterTestingHarness, text: string): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt++) {
    harness.fixture.detectChanges();
    if (harness.routeNativeElement?.textContent?.includes(text)) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(
    `Expected route to render "${text}", got: ${harness.routeNativeElement?.textContent ?? ''}`,
  );
}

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

  it('renders mock data on every screen through facades', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        {
          provide: ITSM_API,
          useFactory: () => new MockItsmApi({ storage: new MemoryStorage(), latencyMs: 0 }),
        },
      ],
    });
    const harness = await RouterTestingHarness.create();
    const screens = [
      ['/dashboard', 'В эксплуатации'],
      ['/assets', 'Epson'],
      ['/requests', 'Заявки'],
      ['/reports', 'Отчеты'],
      ['/administration', 'Администрирование'],
      ['/portal/requests', 'Мои заявки'],
      ['/portal/new', 'Новая заявка'],
    ] as const;

    for (const [url, text] of screens) {
      await harness.navigateByUrl(url);
      await waitForText(harness, text);
    }
  });
});
