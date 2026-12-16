import { firstValueFrom } from 'rxjs';
import { MemoryStorage, MockItsmApi } from './mock-itsm-api';

describe('MockItsmApi', () => {
  function createApi(storage = new MemoryStorage()) {
    return new MockItsmApi({ storage, latencyMs: 0 });
  }

  it('returns seeded assets, users and dashboard summary', async () => {
    const api = createApi();

    const assets = await firstValueFrom(api.assets.list());
    const users = await firstValueFrom(api.users.list());
    const summary = await firstValueFrom(api.dashboard.getSummary());

    expect(assets.length).toBeGreaterThan(0);
    expect(users.length).toBeGreaterThan(0);
    expect(summary.assetsTotal).toBe(assets.length);
    expect(summary.openRequests).toBeGreaterThanOrEqual(0);
  });

  it('persists created requests across API instances (simulated reload)', async () => {
    const storage = new MemoryStorage();
    const api = createApi(storage);

    const portalUser = (await firstValueFrom(api.users.list())).find(
      (user) => user.roleId === 'role-portal',
    );
    expect(portalUser).toBeTruthy();

    const created = await firstValueFrom(
      api.requests.create({
        subject: 'Сломался монитор',
        description: 'Нет изображения',
        typeId: 'type-repair',
        status: 'new',
        criticality: 'medium',
        requesterId: portalUser!.id,
        assigneeId: null,
        assetId: null,
        createdAt: new Date().toISOString(),
      }),
    );
    expect(created.number).toMatch(/^SD-\d+$/);

    const reloaded = createApi(storage);
    const requests = await firstValueFrom(reloaded.requests.list());
    expect(requests.some((request) => request.id === created.id)).toBe(true);
  });

  it('adds comments and rejects duplicate asset inventory ids', async () => {
    const api = createApi();
    const [request] = await firstValueFrom(api.requests.list());
    const [asset] = await firstValueFrom(api.assets.list());

    const comment = await firstValueFrom(
      api.requests.addComment(request.id, {
        authorId: 'user-engineer-1',
        body: 'Взяли в работу',
        internal: true,
      }),
    );
    expect(comment.requestId).toBe(request.id);

    await expect(
      firstValueFrom(
        api.assets.create({
          inventoryId: asset.inventoryId,
          name: 'Дубликат',
          assetClassId: asset.assetClassId,
          vendor: asset.vendor,
          model: asset.model,
          status: 'purchased',
          receivedAt: new Date().toISOString(),
          attributes: {},
        }),
      ),
    ).rejects.toThrow(/уже используется/);
  });

  it('forbids deleting assets outside the purchased status', async () => {
    const api = createApi();
    const assets = await firstValueFrom(api.assets.list());
    const inUse = assets.find((asset) => asset.status === 'in-use');
    const purchased = assets.find((asset) => asset.status === 'purchased');
    expect(inUse).toBeTruthy();
    expect(purchased).toBeTruthy();

    await expect(firstValueFrom(api.assets.delete(inUse!.id))).rejects.toThrow(/«Закуплен»/);
    await firstValueFrom(api.assets.delete(purchased!.id));

    const remaining = await firstValueFrom(api.assets.list());
    expect(remaining.some((asset) => asset.id === purchased!.id)).toBe(false);
  });

  it('authenticates demo credentials and returns the user role', async () => {
    const api = createApi();

    const authenticated = await firstValueFrom(
      api.auth.login({ email: 'borch@itsm.local', password: 'engineer123' }),
    );
    expect(authenticated.user.id).toBe('user-engineer-1');
    expect(authenticated.role.code).toBe('engineer');

    await expect(
      firstValueFrom(api.auth.login({ email: 'borch@itsm.local', password: 'nope' })),
    ).rejects.toThrow(/Неверный/);
  });

  it('surfaces simulated errors to subscribers', async () => {
    const api = new MockItsmApi({
      storage: new MemoryStorage(),
      latencyMs: 0,
      simulateError: true,
    });
    await expect(firstValueFrom(api.assets.list())).rejects.toThrow(/смоделированная ошибка/);
  });
});
