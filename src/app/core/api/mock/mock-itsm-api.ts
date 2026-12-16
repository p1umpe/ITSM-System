import { Observable, map, timer } from 'rxjs';
import {
  ASSET_STATUS_LABELS,
  ASSET_STATUS_TRANSITIONS,
  Asset,
  AssetHistoryEntry,
  Attachment,
  AssetStatus,
  assetStatusOnCreate,
  dueAtFor,
  pickLeastLoadedEngineer,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_TRANSITIONS,
  Comment,
  DashboardSummary,
  Dictionary,
  RequestStatus,
  ServiceRequest,
  RequestType,
  User,
} from '../../models/domain.models';
import { validateAttachmentFile } from '../../utils/attachments';
import {
  AttachmentsApi,
  AuthApi,
  AssetsApi,
  CreateAssetInput,
  CreateCommentInput,
  CreateRequestInput,
  DashboardApi,
  DictionariesApi,
  ItsmApi,
  RequestTypesApi,
  RequestsApi,
  UsersApi,
} from '../api.interfaces';
import { createSeedDatabase, MockDatabase } from './seed-data';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface MockApiConfig {
  storageKey: string;
  latencyMs: number;
  storage?: StorageLike;
  /** Явная симуляция ошибок API (для демо и тестов). */
  simulateError?: boolean;
}

export const DEFAULT_MOCK_API_CONFIG: MockApiConfig = {
  storageKey: 'itsm-mock-db-v1',
  latencyMs: 350,
};

export class MemoryStorage implements StorageLike {
  private readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

function defaultStorage(): StorageLike {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : new MemoryStorage();
  } catch {
    return new MemoryStorage();
  }
}

function clone<T>(value: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T);
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 1_000_000).toString(36)}`;
}

/** Демо-учётные записи mock API (в реальном API сюда придут серверные проверки). */
const DEMO_CREDENTIALS: Record<string, { password: string; userId: string }> = {
  'admin@itsm.local': { password: 'admin123', userId: 'user-admin' },
  'borch@itsm.local': { password: 'engineer123', userId: 'user-engineer-1' },
  'lebedev@itsm.local': { password: 'manager123', userId: 'user-manager' },
  'ivanov@itsm.local': { password: 'portal123', userId: 'user-portal' },
};

const ASSET_STATUSES: AssetStatus[] = ['purchased', 'in-stock', 'in-use', 'in-repair', 'retired'];
const REQUEST_STATUSES: RequestStatus[] = ['new', 'in-progress', 'resolved', 'closed', 'cancelled'];

/**
 * Временная mock-реализация ItsmApi. Все операции имитируют сетевые
 * запросы (задержка + опциональные ошибки) и пишут демо-состояние
 * в localStorage, поэтому действия сохраняются после перезагрузки.
 * Каждый раздел API — отдельный объект поверх общей базы данных.
 */
export class MockItsmApi implements ItsmApi {
  readonly auth: AuthApi;
  readonly assets: AssetsApi;
  readonly requests: RequestsApi;
  readonly users: UsersApi;
  readonly dictionaries: DictionariesApi;
  readonly requestTypes: RequestTypesApi;
  readonly dashboard: DashboardApi;
  readonly attachments: AttachmentsApi;

  private readonly config: MockApiConfig;
  private readonly storage: StorageLike;
  private db: MockDatabase;

  constructor(config: Partial<MockApiConfig> = {}) {
    this.config = { ...DEFAULT_MOCK_API_CONFIG, ...config };
    this.storage = this.config.storage ?? defaultStorage();
    this.db = this.loadDatabase();

    this.auth = {
      login: (credentials) =>
        this.simulate(() => {
          const demo = DEMO_CREDENTIALS[credentials.email.trim().toLowerCase()];
          if (!demo || demo.password !== credentials.password) {
            throw new Error('Неверный логин или пароль');
          }
          const user = this.requireUser(demo.userId);
          const role = this.db.roles.find((item) => item.id === user.roleId);
          if (!role) {
            throw new Error('Роль пользователя не найдена');
          }
          return { user, role };
        }),
      logout: () => this.simulate<void>(() => undefined),
    };

    this.assets = {
      list: () => this.simulate(() => this.db.assets),
      listClasses: () => this.simulate(() => this.db.assetClasses),
      getById: (id) => this.simulate(() => this.requireAsset(id)),
      listHistory: (assetId) =>
        this.simulate(() =>
          this.db.assetHistory
            .filter((entry) => entry.assetId === assetId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        ),
      create: (input: CreateAssetInput) =>
        this.simulate(() => {
          const inventoryId = input.inventoryId.trim();
          if (inventoryId && this.db.assets.some((asset) => asset.inventoryId === inventoryId)) {
            throw new Error(`Инвентарный номер уже используется: ${inventoryId}`);
          }
          const asset: Asset = {
            ...clone(input),
            inventoryId,
            status: assetStatusOnCreate({ inventoryId, warehouseId: input.warehouseId }),
            id: createId('asset'),
          };
          this.db.assets = [asset, ...this.db.assets];
          this.appendHistory({
            assetId: asset.id,
            kind: 'created',
            description: `Актив создан со статусом «${ASSET_STATUS_LABELS[asset.status]}»`,
          });
          this.persist();
          return asset;
        }),
      update: (id, patch) =>
        this.simulate(() => {
          const asset = this.requireAsset(id);
          const updated: Asset = { ...asset, ...patch, id: asset.id };
          const inventoryId = updated.inventoryId.trim();
          if (
            inventoryId &&
            this.db.assets.some((item) => item.id !== id && item.inventoryId === inventoryId)
          ) {
            throw new Error(`Инвентарный номер уже используется: ${inventoryId}`);
          }
          if (patch.status && patch.status !== asset.status) {
            if (!ASSET_STATUS_TRANSITIONS[asset.status].includes(patch.status)) {
              throw new Error(
                `Переход «${ASSET_STATUS_LABELS[asset.status]}» → «${ASSET_STATUS_LABELS[patch.status]}» запрещён`,
              );
            }
            if ((patch.status === 'in-stock' || patch.status === 'in-use') && !inventoryId) {
              throw new Error(
                `Для статуса «${ASSET_STATUS_LABELS[patch.status]}» требуется инвентарный номер`,
              );
            }
          }
          this.db.assets = this.db.assets.map((item) => (item.id === id ? updated : item));
          if (patch.status && patch.status !== asset.status) {
            this.appendHistory({
              assetId: id,
              kind: 'status-changed',
              description: `Статус изменён: «${ASSET_STATUS_LABELS[asset.status]}» → «${ASSET_STATUS_LABELS[patch.status]}»`,
            });
          }
          if (
            (patch.warehouseId !== undefined && patch.warehouseId !== asset.warehouseId) ||
            (patch.locationId !== undefined && patch.locationId !== asset.locationId) ||
            (patch.departmentId !== undefined && patch.departmentId !== asset.departmentId)
          ) {
            this.appendHistory({
              assetId: id,
              kind: 'moved',
              description: 'Изменены склад, место или подразделение актива',
            });
          }
          if (
            !patch.status &&
            patch.warehouseId === undefined &&
            patch.locationId === undefined &&
            patch.departmentId === undefined
          ) {
            this.appendHistory({
              assetId: id,
              kind: 'updated',
              description: 'Изменены данные актива',
            });
          }
          this.persist();
          return updated;
        }),
      delete: (id) =>
        this.simulate<void>(() => {
          const asset = this.requireAsset(id);
          if (asset.status !== 'purchased') {
            throw new Error('Удаление доступно только для активов в статусе «Закуплен»');
          }
          this.db.assets = this.db.assets.filter((item) => item.id !== id);
          this.db.assetHistory = this.db.assetHistory.filter((entry) => entry.assetId !== id);
          this.persist();
          return undefined;
        }),
    };

    this.requests = {
      list: () => this.simulate(() => this.db.requests),
      getById: (id) => this.simulate(() => this.requireRequest(id)),
      create: (input: CreateRequestInput) =>
        this.simulate(() => {
          const createdAt = input.createdAt || new Date().toISOString();
          const request: ServiceRequest = {
            ...clone(input),
            id: createId('req'),
            number: this.nextRequestNumber(),
            assigneeId: input.assigneeId ?? this.leastLoadedEngineerId(),
            comments: input.comments ?? [],
            attachmentIds: input.attachmentIds ?? [],
            fieldValues: input.fieldValues ?? {},
            createdAt,
            responseDueAt:
              input.responseDueAt ?? dueAtFor(createdAt, input.criticality, 'response'),
            resolutionDueAt:
              input.resolutionDueAt ?? dueAtFor(createdAt, input.criticality, 'resolution'),
          };
          this.db.requests = [request, ...this.db.requests];
          this.persist();
          return request;
        }),
      update: (id, patch) =>
        this.simulate(() => {
          const request = this.requireRequest(id);
          if (patch.status && patch.status !== request.status) {
            if (!REQUEST_STATUS_TRANSITIONS[request.status].includes(patch.status)) {
              throw new Error(
                `Переход «${REQUEST_STATUS_LABELS[request.status]}» → «${REQUEST_STATUS_LABELS[patch.status]}» запрещён`,
              );
            }
          }
          const updated: ServiceRequest = {
            ...request,
            ...patch,
            id: request.id,
            number: request.number,
          };
          this.db.requests = this.db.requests.map((item) => (item.id === id ? updated : item));
          this.persist();
          return updated;
        }),
      autoAssign: (id) =>
        this.simulate(() => {
          const request = this.requireRequest(id);
          if (request.status === 'closed' || request.status === 'cancelled') {
            throw new Error('Нельзя назначить исполнителя закрытой или отменённой заявки');
          }
          const updated: ServiceRequest = {
            ...request,
            assigneeId: this.leastLoadedEngineerId(id) ?? request.assigneeId,
          };
          this.db.requests = this.db.requests.map((item) => (item.id === id ? updated : item));
          this.persist();
          return updated;
        }),
      addComment: (requestId, input: CreateCommentInput) =>
        this.simulate(() => {
          const request = this.requireRequest(requestId);
          const comment: Comment = {
            ...clone(input),
            id: createId('comment'),
            requestId,
            createdAt: new Date().toISOString(),
          };
          const updated: ServiceRequest = { ...request, comments: [...request.comments, comment] };
          this.db.requests = this.db.requests.map((item) =>
            item.id === requestId ? updated : item,
          );
          this.persist();
          return comment;
        }),
    };

    this.users = {
      list: () => this.simulate(() => this.db.users),
      getById: (id) => this.simulate(() => this.requireUser(id)),
      listRoles: () => this.simulate(() => this.db.roles),
    };

    this.dictionaries = {
      list: () => this.simulate(() => this.db.dictionaries),
      getByCode: (code) =>
        this.simulate(() => {
          const dictionary = this.db.dictionaries.find((item) => item.code === code);
          if (!dictionary) {
            throw new Error(`Справочник не найден: ${code}`);
          }
          return dictionary;
        }),
      upsert: (dictionary: Dictionary) =>
        this.simulate(() => {
          const exists = this.db.dictionaries.some((item) => item.id === dictionary.id);
          this.db.dictionaries = exists
            ? this.db.dictionaries.map((item) =>
                item.id === dictionary.id ? clone(dictionary) : item,
              )
            : [clone(dictionary), ...this.db.dictionaries];
          this.persist();
          return dictionary;
        }),
      delete: (id) =>
        this.simulate<void>(() => {
          const dictionary = this.db.dictionaries.find((item) => item.id === id);
          if (!dictionary) {
            throw new Error(`Справочник не найден: ${id}`);
          }
          if (dictionary.items.some((item) => this.isDictionaryItemUsed(dictionary, item))) {
            throw new Error('Справочник содержит используемые значения и не может быть удалён');
          }
          this.db.dictionaries = this.db.dictionaries.filter((item) => item.id !== id);
          this.persist();
          return undefined;
        }),
      deleteItem: (id, itemId) =>
        this.simulate<void>(() => {
          const dictionary = this.db.dictionaries.find((item) => item.id === id);
          if (!dictionary) {
            throw new Error(`Справочник не найден: ${id}`);
          }
          const item = dictionary.items.find((entry) => entry.id === itemId);
          if (!item) {
            throw new Error(`Значение справочника не найдено: ${itemId}`);
          }
          if (this.isDictionaryItemUsed(dictionary, item)) {
            throw new Error(`Значение «${item.label}» уже используется и не может быть удалено`);
          }
          const updated = {
            ...dictionary,
            items: dictionary.items.filter((entry) => entry.id !== itemId),
          };
          this.db.dictionaries = this.db.dictionaries.map((entry) =>
            entry.id === id ? updated : entry,
          );
          this.persist();
          return undefined;
        }),
    };

    this.requestTypes = {
      list: () => this.simulate(() => this.db.requestTypes),
      getById: (id) =>
        this.simulate(() => {
          const type = this.db.requestTypes.find((item) => item.id === id);
          if (!type) {
            throw new Error(`Тип заявки не найден: ${id}`);
          }
          return type;
        }),
      upsert: (requestType: RequestType) =>
        this.simulate(() => {
          const exists = this.db.requestTypes.some((item) => item.id === requestType.id);
          this.db.requestTypes = exists
            ? this.db.requestTypes.map((item) =>
                item.id === requestType.id ? clone(requestType) : item,
              )
            : [clone(requestType), ...this.db.requestTypes];
          this.persist();
          return requestType;
        }),
    };

    this.dashboard = {
      getSummary: () =>
        this.simulate<DashboardSummary>(() => {
          const assetsByStatus = ASSET_STATUSES.reduce(
            (acc, status) => ({
              ...acc,
              [status]: this.db.assets.filter((a) => a.status === status).length,
            }),
            {} as Record<AssetStatus, number>,
          );
          const requestsByStatus = REQUEST_STATUSES.reduce(
            (acc, status) => ({
              ...acc,
              [status]: this.db.requests.filter((r) => r.status === status).length,
            }),
            {} as Record<RequestStatus, number>,
          );
          return {
            assetsTotal: this.db.assets.length,
            assetsByStatus,
            requestsTotal: this.db.requests.length,
            requestsByStatus,
            openRequests: requestsByStatus.new + requestsByStatus['in-progress'],
            newRequests: requestsByStatus.new,
          };
        }),
    };

    this.attachments = {
      list: () => this.simulate(() => this.db.attachments),
      upload: (input) =>
        this.simulate(() => {
          const validationError = validateAttachmentFile({
            name: input.fileName,
            type: input.mimeType,
            size: input.size,
          });
          if (validationError) {
            throw new Error(validationError);
          }
          const attachment: Attachment = {
            ...clone(input),
            id: createId('att'),
            createdAt: new Date().toISOString(),
          };
          if (input.entityType === 'request') {
            const request = this.requireRequest(input.entityId);
            const updated: ServiceRequest = {
              ...request,
              attachmentIds: [...request.attachmentIds, attachment.id],
            };
            this.db.requests = this.db.requests.map((item) =>
              item.id === input.entityId ? updated : item,
            );
          } else {
            this.requireAsset(input.entityId);
          }
          this.db.attachments = [attachment, ...this.db.attachments];
          this.persist();
          return attachment;
        }),
    };
  }

  /** Сброс демо-состояния к исходным данным (для ручного тестирования). */
  reset(): void {
    this.db = createSeedDatabase();
    this.persist();
  }

  private loadDatabase(): MockDatabase {
    try {
      const raw = this.storage.getItem(this.config.storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as MockDatabase;
        if (
          parsed &&
          parsed.version === 3 &&
          Array.isArray(parsed.assets) &&
          Array.isArray(parsed.requests)
        ) {
          return parsed;
        }
      }
    } catch {
      // Повреждённое хранилище — пересоздаём демо-данные.
    }
    const seed = createSeedDatabase();
    this.storage.setItem(this.config.storageKey, JSON.stringify(seed));
    return seed;
  }

  private persist(): void {
    this.storage.setItem(this.config.storageKey, JSON.stringify(this.db));
  }

  private appendHistory(entry: Pick<AssetHistoryEntry, 'assetId' | 'kind' | 'description'>): void {
    this.db.assetHistory = [
      { ...entry, id: createId('hist'), createdAt: new Date().toISOString() },
      ...this.db.assetHistory,
    ];
  }

  private simulate<T>(operation: () => T): Observable<T> {
    return timer(this.config.latencyMs).pipe(
      map(() => {
        if (this.config.simulateError) {
          throw new Error('Mock API: смоделированная ошибка сервера');
        }
        return clone(operation());
      }),
    );
  }

  private requireAsset(id: string): Asset {
    const asset = this.db.assets.find((item) => item.id === id);
    if (!asset) {
      throw new Error(`Актив не найден: ${id}`);
    }
    return asset;
  }

  private requireRequest(id: string): ServiceRequest {
    const request = this.db.requests.find((item) => item.id === id);
    if (!request) {
      throw new Error(`Заявка не найдена: ${id}`);
    }
    return request;
  }

  private requireUser(id: string): User {
    const user = this.db.users.find((item) => item.id === id);
    if (!user) {
      throw new Error(`Пользователь не найден: ${id}`);
    }
    return user;
  }

  private isDictionaryItemUsed(dictionary: Dictionary, item: Dictionary['items'][number]): boolean {
    if (dictionary.code === 'warehouses') {
      return this.db.assets.some((asset) => asset.warehouseId === item.id);
    }
    if (dictionary.code === 'locations') {
      return this.db.assets.some((asset) => asset.locationId === item.id);
    }
    if (dictionary.code === 'departments') {
      return (
        this.db.assets.some((asset) => asset.departmentId === item.id) ||
        this.db.users.some((user) => user.departmentId === item.id)
      );
    }
    return (
      this.db.assets.some((asset) =>
        Object.values(asset.attributes).some((value) => String(value) === item.label),
      ) ||
      this.db.requests.some((request) =>
        Object.values(request.fieldValues ?? {}).some(
          (value) => String(value) === item.label || String(value) === item.id,
        ),
      )
    );
  }

  private leastLoadedEngineerId(excludeRequestId?: string): string | null {
    const engineerRoleIds = new Set(
      this.db.roles.filter((role) => role.code === 'engineer').map((role) => role.id),
    );
    const engineers = this.db.users.filter((user) => engineerRoleIds.has(user.roleId));
    return pickLeastLoadedEngineer(engineers, this.db.requests, excludeRequestId)?.id ?? null;
  }

  private nextRequestNumber(): string {
    const max = this.db.requests.reduce((acc, request) => {
      const numeric = Number.parseInt(request.number.replace(/\D/g, ''), 10);
      return Number.isNaN(numeric) ? acc : Math.max(acc, numeric);
    }, 1000);
    return `SD-${max + 1}`;
  }
}
