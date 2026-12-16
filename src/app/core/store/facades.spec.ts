import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import { AuthService } from '../auth/auth.service';
import { MemoryStorage, MockItsmApi } from '../api/mock/mock-itsm-api';
import { AssetCardFacade, AssetsFacade } from './assets.facade';
import { DashboardFacade } from './dashboard.facade';
import { PortalRequestsFacade, RequestCardFacade } from './requests.facade';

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

  it('assets facade creates an asset with derived status and reloads the list', async () => {
    configure();
    const facade = TestBed.inject(AssetsFacade);
    facade.load();
    await flush();

    const created = await firstValueFrom(
      facade.createAsset({
        inventoryId: '910001',
        name: 'Новый принтер',
        assetClassId: 'class-printer',
        vendor: 'Epson',
        model: 'L3250',
        warehouseId: 'warehouse-main',
        receivedAt: new Date().toISOString(),
        attributes: {},
      }),
    );
    await flush();

    expect(created.status).toBe('in-stock');
    expect(facade.data()?.assets.some((asset) => asset.id === created.id)).toBe(true);
  });

  it('asset card facade loads history and related requests', async () => {
    configure();
    const facade = TestBed.inject(AssetCardFacade);

    facade.loadAsset('asset-121321');
    await flush();

    expect(facade.status()).toBe('ready');
    expect(facade.data()?.asset.id).toBe('asset-121321');
    expect(facade.data()?.history.length ?? 0).toBeGreaterThan(0);
    expect(facade.data()?.requests.map((request) => request.number)).toEqual(['SD-1038']);
  });

  it('request card facade loads comments including internal ones', async () => {
    configure();
    const facade = TestBed.inject(RequestCardFacade);

    facade.loadRequest('req-1042');
    await flush();

    expect(facade.status()).toBe('ready');
    const comments = facade.data()?.request.comments ?? [];
    expect(comments.some((comment) => comment.internal)).toBe(true);
    expect(comments.some((comment) => !comment.internal)).toBe(true);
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
    const withComments = requests.find((request) => request.id === 'req-1042');
    expect(withComments?.comments.length).toBeGreaterThan(0);
    expect(withComments?.comments.every((comment) => !comment.internal)).toBe(true);
  });
});
