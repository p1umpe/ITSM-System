import { firstValueFrom } from 'rxjs';
import { pickLeastLoadedEngineer } from '../../models/domain.models';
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

  it('derives the initial status on create and allows assets without inventory id', async () => {
    const api = createApi();
    const base = {
      name: 'Принтер новый',
      assetClassId: 'class-printer',
      vendor: 'Epson',
      model: 'L3250',
      receivedAt: new Date().toISOString(),
      attributes: {},
    };

    const stocked = await firstValueFrom(
      api.assets.create({
        ...base,
        inventoryId: '900001',
        status: 'purchased',
        warehouseId: 'warehouse-main',
      }),
    );
    expect(stocked.status).toBe('in-stock');

    const purchased = await firstValueFrom(
      api.assets.create({ ...base, name: 'Принтер без номера', inventoryId: '', status: 'in-use' }),
    );
    expect(purchased.status).toBe('purchased');

    const anotherPurchased = await firstValueFrom(
      api.assets.create({
        ...base,
        name: 'Ещё один без номера',
        inventoryId: '',
        status: 'in-use',
      }),
    );
    expect(anotherPurchased.status).toBe('purchased');
  });

  it('records lifecycle history and rejects invalid transitions', async () => {
    const api = createApi();
    const created = await firstValueFrom(
      api.assets.create({
        inventoryId: '',
        name: 'Актив для жизненного цикла',
        assetClassId: 'class-printer',
        vendor: 'Canon',
        model: 'M445',
        status: 'purchased',
        receivedAt: new Date().toISOString(),
        attributes: {},
      }),
    );

    await expect(
      firstValueFrom(api.assets.update(created.id, { status: 'in-use' })),
    ).rejects.toThrow(/запрещён/);

    await firstValueFrom(
      api.assets.update(created.id, { inventoryId: '900002', warehouseId: 'warehouse-main' }),
    );
    await firstValueFrom(api.assets.update(created.id, { status: 'in-stock' }));
    await firstValueFrom(api.assets.update(created.id, { name: 'Переименованный актив' }));

    const history = await firstValueFrom(api.assets.listHistory(created.id));
    const kinds = history.map((entry) => entry.kind);
    expect(kinds).toContain('created');
    expect(kinds).toContain('moved');
    expect(kinds).toContain('status-changed');
    expect(kinds).toContain('updated');
  });

  it('rejects assigning an inventory id already used by another asset', async () => {
    const api = createApi();
    const assets = await firstValueFrom(api.assets.list());
    const [first, second] = assets;

    await expect(
      firstValueFrom(api.assets.update(second.id, { inventoryId: first.inventoryId })),
    ).rejects.toThrow(/уже используется/);
  });

  it('auto-assigns the least loaded engineer on create', async () => {
    const api = createApi();
    const [users, roles, requests] = await Promise.all([
      firstValueFrom(api.users.list()),
      firstValueFrom(api.users.listRoles()),
      firstValueFrom(api.requests.list()),
    ]);
    const engineerRoleIds = new Set(
      roles.filter((role) => role.code === 'engineer').map((role) => role.id),
    );
    const engineers = users.filter((user) => engineerRoleIds.has(user.roleId));
    const expected = pickLeastLoadedEngineer(engineers, requests);
    expect(expected).toBeTruthy();

    const created = await firstValueFrom(
      api.requests.create({
        subject: 'Новая заявка на автоназначение',
        description: 'Проверяем алгоритм',
        typeId: 'type-consultation',
        status: 'new',
        criticality: 'medium',
        requesterId: 'user-portal',
        assigneeId: null,
        assetId: null,
        createdAt: new Date().toISOString(),
      }),
    );

    expect(created.assigneeId).toBe(expected!.id);
    expect(created.number).toMatch(/^SD-\d+$/);
  });

  it('sets SLA due dates from criticality on create', async () => {
    const api = createApi();
    const created = await firstValueFrom(
      api.requests.create({
        subject: 'Критичный инцидент',
        description: 'Срочно',
        typeId: 'type-consultation',
        status: 'new',
        criticality: 'critical',
        requesterId: 'user-portal',
        assigneeId: 'user-engineer-1',
        assetId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
      }),
    );

    expect(created.responseDueAt).toBe('2026-01-01T01:00:00.000Z');
    expect(created.resolutionDueAt).toBe('2026-01-01T08:00:00.000Z');
  });

  it('enforces standard status transitions and terminal closed status', async () => {
    const api = createApi();
    const requests = await firstValueFrom(api.requests.list());
    const closed = requests.find((request) => request.status === 'closed')!;
    const fresh = requests.find((request) => request.status === 'new')!;
    const inProgress = requests.find((request) => request.status === 'in-progress')!;

    await expect(
      firstValueFrom(api.requests.update(closed.id, { status: 'in-progress' })),
    ).rejects.toThrow(/запрещён/);
    await expect(
      firstValueFrom(api.requests.update(fresh.id, { status: 'closed' })),
    ).rejects.toThrow(/запрещён/);

    const resolved = await firstValueFrom(
      api.requests.update(inProgress.id, { status: 'resolved' }),
    );
    expect(resolved.status).toBe('resolved');
  });

  it('forbids deleting dictionary values that are in use', async () => {
    const api = createApi();
    const dictionaries = await firstValueFrom(api.dictionaries.list());
    const warehouses = dictionaries.find((dictionary) => dictionary.code === 'warehouses')!;
    const mainWarehouse = warehouses.items.find((item) => item.id === 'warehouse-main')!;

    await expect(
      firstValueFrom(api.dictionaries.deleteItem(warehouses.id, mainWarehouse.id)),
    ).rejects.toThrow(/уже используется/);

    await expect(firstValueFrom(api.dictionaries.delete(warehouses.id))).rejects.toThrow(
      /используемые значения/,
    );

    const custom = await firstValueFrom(
      api.dictionaries.upsert({
        id: 'dict-custom',
        code: 'custom-list',
        name: 'Пользовательский список',
        items: [{ id: 'custom-1', code: 'one', label: 'Раз', active: true }],
      }),
    );
    await firstValueFrom(api.dictionaries.deleteItem(custom.id, 'custom-1'));
    const after = await firstValueFrom(api.dictionaries.getByCode('custom-list'));
    expect(after.items).toHaveLength(0);
  });

  it('uploads attachments with format and size restrictions and links them to the request', async () => {
    const api = createApi();
    const [request] = await firstValueFrom(api.requests.list());

    const attachment = await firstValueFrom(
      api.attachments.upload({
        entityType: 'request',
        entityId: request.id,
        fileName: 'evidence.pdf',
        mimeType: 'application/pdf',
        size: 4096,
        uploadedById: 'user-portal',
      }),
    );
    const updated = await firstValueFrom(api.requests.getById(request.id));
    expect(updated.attachmentIds).toContain(attachment.id);

    await expect(
      firstValueFrom(
        api.attachments.upload({
          entityType: 'request',
          entityId: request.id,
          fileName: 'huge.zip',
          mimeType: 'application/zip',
          size: 6 * 1024 * 1024,
          uploadedById: 'user-portal',
        }),
      ),
    ).rejects.toThrow(/больше лимита/);

    await expect(
      firstValueFrom(
        api.attachments.upload({
          entityType: 'request',
          entityId: request.id,
          fileName: 'malware.exe',
          mimeType: 'application/octet-stream',
          size: 128,
          uploadedById: 'user-portal',
        }),
      ),
    ).rejects.toThrow(/формат не разрешён/);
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
