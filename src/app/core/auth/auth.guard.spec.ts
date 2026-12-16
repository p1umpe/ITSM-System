import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { routes } from '../../app.routes';
import { ITSM_API } from '../api/api.interfaces';
import { MemoryStorage, MockItsmApi } from '../api/mock/mock-itsm-api';
import { AuthService } from './auth.service';

const CREDENTIALS = {
  administrator: { email: 'admin@itsm.local', password: 'admin123' },
  engineer: { email: 'borch@itsm.local', password: 'engineer123' },
  manager: { email: 'lebedev@itsm.local', password: 'manager123' },
  portal: { email: 'ivanov@itsm.local', password: 'portal123' },
} as const;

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

describe('auth guards and session', () => {
  let harness: RouterTestingHarness;
  let router: Router;
  let auth: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        {
          provide: ITSM_API,
          useFactory: () => new MockItsmApi({ storage: new MemoryStorage(), latencyMs: 0 }),
        },
      ],
    });
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    auth = TestBed.inject(AuthService);
  });

  it('redirects unauthenticated users to /login with returnUrl', async () => {
    await harness.navigateByUrl('/dashboard');
    await waitForText(harness, 'Войдите в систему');
    expect(router.url).toContain('/login');
    expect(router.url).toContain('returnUrl=%2Fdashboard');
  });

  it('redirects portal user away from workspace routes opened by direct URL', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.portal));
    await harness.navigateByUrl('/assets');
    await waitForText(harness, 'Мои заявки');
    expect(router.url).toBe('/portal/requests');
  });

  it('portal user sees own request card with SLA and hides repair type in the new-request form', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.portal));

    await harness.navigateByUrl('/portal/requests/req-1042');
    await waitForText(harness, 'Решение до');
    expect(harness.routeNativeElement?.textContent).not.toContain(
      'Направил запрос в сетевой отдел',
    );

    await harness.navigateByUrl('/portal/new');
    await waitForText(harness, 'Консультация');
    expect(harness.routeNativeElement?.textContent).not.toContain('Тикет на ремонт');
  });

  it('portal user opening a foreign request by direct URL gets not-found state', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.portal));
    await harness.navigateByUrl('/portal/requests/req-1040');
    await waitForText(harness, 'Заявка не найдена');
    expect(harness.routeNativeElement?.textContent).not.toContain('Запрос доступа к папке');
  });

  it('redirects engineer away from administration to the workspace home', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.engineer));
    await harness.navigateByUrl('/administration');
    await waitForText(harness, 'Текущий актив');
    expect(router.url).toBe('/dashboard');
  });

  it('allows administrator to open administration', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.administrator));
    await harness.navigateByUrl('/administration');
    await waitForText(harness, 'Конструктор форм типов заявок');
    expect(router.url).toBe('/administration/request-types');
  });

  it('redirects authenticated users from /login to their role home', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.manager));
    await harness.navigateByUrl('/login');
    await waitForText(harness, 'Текущий актив');
    expect(router.url).toBe('/dashboard');
  });

  it('rejects wrong credentials and keeps the user anonymous', async () => {
    await expect(
      firstValueFrom(auth.login({ email: CREDENTIALS.administrator.email, password: 'wrong' })),
    ).rejects.toThrow(/Неверный/);
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('restores the session from localStorage and clears it on logout', async () => {
    await firstValueFrom(auth.login(CREDENTIALS.portal));

    const restored = TestBed.runInInjectionContext(() => new AuthService());
    expect(restored.isAuthenticated()).toBe(true);
    expect(restored.roleCode()).toBe('portal-user');

    restored.logout();
    expect(restored.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('itsm-auth-session-v1')).toBeNull();
  });
});
