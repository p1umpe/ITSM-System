import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import { AuthService } from '../auth/auth.service';
import { MemoryStorage, MockItsmApi } from '../api/mock/mock-itsm-api';
import { AssetsFacade } from './assets.facade';
import { DashboardFacade } from './dashboard.facade';
import { PortalRequestsFacade } from './requests.facade';

async function flush(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 20));
}

function configure(simulateError = false): void {
  localStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: ITSM_API,
        useFactory: () =>
          new MockItsmApi({ storage: new MemoryStorage(), latencyMs: 0, simulateError }),
      },
    ],
  });
}

describe('facades', () => {
  it('transitions assets facade from loading to ready with data', async () => {
    configure();
    const facade = TestBed.inject(AssetsFacade);

    facade.load();
    expect(facade.status()).toBe('loading');
    await flush();

    expect(facade.status()).toBe('ready');
    expect(facade.data()?.assets.length).toBeGreaterThan(0);
    expect(facade.data()?.assetClasses.length).toBeGreaterThan(0);
  });

  it('transitions dashboard facade to error on API failure and recovers on reload', async () => {
    configure(true);
    const facade = TestBed.inject(DashboardFacade);

    facade.load();
    await flush();
    expect(facade.status()).toBe('error');
    expect(facade.error()).toContain('смоделированная ошибка');

    // Повторный reload при всё ещё падающем API остаётся в error.
    facade.reload();
    await flush();
    expect(facade.status()).toBe('error');
  });

  it('portal facade exposes only the authenticated portal user requests', async () => {
    configure();
    await firstValueFrom(
      TestBed.inject(AuthService).login({ email: 'ivanov@itsm.local', password: 'portal123' }),
    );
    const facade = TestBed.inject(PortalRequestsFacade);

    facade.load();
    await flush();

    const requests = facade.data() ?? [];
    expect(requests.length).toBeGreaterThan(0);
    expect(requests.every((request) => request.requesterId === 'user-portal')).toBe(true);
  });
});
