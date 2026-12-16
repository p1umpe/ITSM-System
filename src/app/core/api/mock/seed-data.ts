import {
  ASSET_STATUS_LABELS,
  dueAtFor,
  AssetClass,
  AssetHistoryEntry,
  Attachment,
  Dictionary,
  Role,
  ServiceRequest,
  RequestType,
  User,
} from '../../models/domain.models';
import { Asset } from '../../models/domain.models';

export interface MockDatabase {
  version: 3;
  roles: Role[];
  users: User[];
  assetClasses: AssetClass[];
  assets: Asset[];
  assetHistory: AssetHistoryEntry[];
  requestTypes: RequestType[];
  requests: ServiceRequest[];
  dictionaries: Dictionary[];
  attachments: Attachment[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysAgo(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

function daysAhead(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString();
}

export const SEED_ROLES: Role[] = [
  { id: 'role-admin', code: 'administrator', name: 'Администратор' },
  { id: 'role-engineer', code: 'engineer', name: 'Инженер ТП' },
  { id: 'role-manager', code: 'manager', name: 'Руководитель' },
  { id: 'role-portal', code: 'portal-user', name: 'Пользователь портала' },
];

export const SEED_USERS: User[] = [
  { id: 'user-admin', name: 'Анна Соколова', email: 'admin@itsm.local', roleId: 'role-admin' },
  {
    id: 'user-engineer-1',
    name: 'Алексей Борщ',
    email: 'borch@itsm.local',
    roleId: 'role-engineer',
  },
  {
    id: 'user-engineer-2',
    name: 'Даниил Данилов',
    email: 'danilov@itsm.local',
    roleId: 'role-engineer',
  },
  {
    id: 'user-engineer-3',
    name: 'Мария Ковалёва',
    email: 'kovaleva@itsm.local',
    roleId: 'role-engineer',
  },
  {
    id: 'user-manager',
    name: 'Игорь Лебедев',
    email: 'lebedev@itsm.local',
    roleId: 'role-manager',
  },
  { id: 'user-portal', name: 'Иванов Иван', email: 'ivanov@itsm.local', roleId: 'role-portal' },
  {
    id: 'user-portal-2',
    name: 'Степанов Степан',
    email: 'stepanov@itsm.local',
    roleId: 'role-portal',
  },
];

export const SEED_ASSET_CLASSES: AssetClass[] = [
  {
    id: 'class-printer',
    name: 'Принтер',
    attributes: [
      { key: 'color', label: 'Цветная печать', type: 'checkbox' },
      { key: 'paperFormat', label: 'Формат бумаги', type: 'text' },
    ],
  },
  {
    id: 'class-workstation',
    name: 'Рабочая станция',
    attributes: [
      { key: 'cpu', label: 'Процессор', type: 'text', required: true },
      { key: 'ramGb', label: 'Память, ГБ', type: 'number' },
      {
        key: 'os',
        label: 'Операционная система',
        type: 'dictionary',
        dictionaryCode: 'operating-systems',
      },
    ],
  },
  {
    id: 'class-monitor',
    name: 'Монитор',
    attributes: [{ key: 'diagonal', label: 'Диагональ, дюйм', type: 'number' }],
  },
];

type AssetSeed = Pick<
  Asset,
  'inventoryId' | 'name' | 'assetClassId' | 'vendor' | 'model' | 'status'
> &
  Partial<Asset>;

const ASSET_SEED: AssetSeed[] = [
  {
    inventoryId: '121321',
    name: 'Принтер Epson L3250',
    assetClassId: 'class-printer',
    vendor: 'Epson',
    model: 'L3250',
    status: 'in-use',
    warehouseId: 'warehouse-main',
    receivedAt: daysAgo(320),
    attributes: { color: true, paperFormat: 'A4' },
  },
  {
    inventoryId: '121322',
    name: 'Принтер Canon i-SENSYS',
    assetClassId: 'class-printer',
    vendor: 'Canon',
    model: 'i-SENSYS MF445dw',
    status: 'in-stock',
    warehouseId: 'warehouse-main',
    receivedAt: daysAgo(45),
    attributes: {},
  },
  {
    inventoryId: '221001',
    name: 'Рабочая станция Dell OptiPlex',
    assetClassId: 'class-workstation',
    vendor: 'Dell',
    model: 'OptiPlex 7090',
    status: 'in-use',
    departmentId: 'dept-it',
    warehouseId: 'warehouse-main',
    receivedAt: daysAgo(210),
    attributes: { cpu: 'Core i5-10500', ramGb: 16, os: 'Windows 11' },
  },
  {
    inventoryId: '221002',
    name: 'Рабочая станция HP EliteDesk',
    assetClassId: 'class-workstation',
    vendor: 'HP',
    model: 'EliteDesk 800 G6',
    status: 'purchased',
    receivedAt: daysAgo(3),
    attributes: { cpu: 'Core i7-10700', ramGb: 32 },
  },
  {
    inventoryId: '221003',
    name: 'Рабочая станция Lenovo ThinkCentre',
    assetClassId: 'class-workstation',
    vendor: 'Lenovo',
    model: 'ThinkCentre M70q',
    status: 'in-repair',
    receivedAt: daysAgo(400),
    attributes: { cpu: 'Ryzen 5 PRO', ramGb: 16 },
  },
  {
    inventoryId: '331001',
    name: 'Монитор Samsung 24"',
    assetClassId: 'class-monitor',
    vendor: 'Samsung',
    model: 'LS24C310',
    status: 'in-use',
    receivedAt: daysAgo(150),
    attributes: { diagonal: 24 },
  },
  {
    inventoryId: '331002',
    name: 'Монитор LG UltraWide',
    assetClassId: 'class-monitor',
    vendor: 'LG',
    model: '29WQ500',
    status: 'in-stock',
    warehouseId: 'warehouse-main',
    receivedAt: daysAgo(20),
    attributes: { diagonal: 29 },
  },
  {
    inventoryId: '121323',
    name: 'Принтер Epson EcoTank',
    assetClassId: 'class-printer',
    vendor: 'Epson',
    model: 'EcoTank L3250',
    status: 'retired',
    receivedAt: daysAgo(900),
    attributes: {},
  },
  {
    inventoryId: '221004',
    name: 'Рабочая станция Dell Precision',
    assetClassId: 'class-workstation',
    vendor: 'Dell',
    model: 'Precision 3561',
    status: 'in-use',
    departmentId: 'dept-ops',
    receivedAt: daysAgo(180),
    attributes: { cpu: 'Core i7-11850H', ramGb: 32 },
  },
];

export const SEED_REQUEST_TYPES: RequestType[] = [
  {
    id: 'type-repair',
    code: 'repair',
    name: 'Тикет на ремонт',
    availableInPortal: false,
    fields: [
      {
        key: 'asset',
        label: 'Оборудование',
        type: 'asset',
        required: true,
        hint: 'Актив, требующий ремонта',
      },
      {
        key: 'faultDescription',
        label: 'Описание неисправности',
        type: 'textarea',
        required: true,
        placeholder: 'Что случилось с оборудованием',
      },
      { key: 'desiredDate', label: 'Желаемая дата ремонта', type: 'date', required: false },
      { key: 'assetAgeYears', label: 'Возраст актива, лет', type: 'number', required: false },
      {
        key: 'backupConfirmed',
        label: 'Резервная копия данных сделана',
        type: 'checkbox',
        required: false,
      },
      { key: 'photo', label: 'Фото неисправности', type: 'file', required: false },
    ],
  },
  {
    id: 'type-consultation',
    code: 'consultation',
    name: 'Консультация',
    availableInPortal: true,
    fields: [
      {
        key: 'topic',
        label: 'Категория обращения',
        type: 'dictionary',
        required: true,
        dictionaryCode: 'consultation-topics',
      },
      {
        key: 'question',
        label: 'Вопрос',
        type: 'textarea',
        required: true,
        hint: 'Опишите ситуацию подробнее',
      },
    ],
  },
  {
    id: 'type-access',
    code: 'access',
    name: 'Доступ к ресурсу',
    availableInPortal: true,
    fields: [
      {
        key: 'resource',
        label: 'Ресурс',
        type: 'text',
        required: true,
        placeholder: 'Сетевой ресурс или папка',
      },
      { key: 'accessUntil', label: 'Доступ до', type: 'date', required: false },
      {
        key: 'managerConfirmed',
        label: 'Руководитель подтвердил запрос',
        type: 'checkbox',
        required: true,
      },
    ],
  },
];

export const SEED_DICTIONARIES: Dictionary[] = [
  {
    id: 'dict-warehouses',
    code: 'warehouses',
    name: 'Склады',
    items: [
      { id: 'warehouse-main', code: 'main', label: 'Основной склад', active: true },
      { id: 'warehouse-reserve', code: 'reserve', label: 'Резервный склад', active: true },
    ],
  },
  {
    id: 'dict-locations',
    code: 'locations',
    name: 'Места хранения',
    items: [
      { id: 'location-office-101', code: 'office-101', label: 'Кабинет 101', active: true },
      { id: 'location-office-204', code: 'office-204', label: 'Кабинет 204', active: true },
    ],
  },
  {
    id: 'dict-os',
    code: 'operating-systems',
    name: 'Операционные системы',
    items: [
      { id: 'os-windows-11', code: 'windows-11', label: 'Windows 11', active: true },
      { id: 'os-linux', code: 'linux', label: 'Linux', active: true },
    ],
  },
  {
    id: 'dict-consultation-topics',
    code: 'consultation-topics',
    name: 'Категории обращений',
    items: [
      { id: 'topic-vpn', code: 'vpn', label: 'VPN и сеть', active: true },
      { id: 'topic-mail', code: 'mail', label: 'Почта', active: true },
      { id: 'topic-software', code: 'software', label: 'Программы', active: true },
    ],
  },
  {
    id: 'dict-departments',
    code: 'departments',
    name: 'Подразделения',
    items: [
      { id: 'dept-it', code: 'it', label: 'ИТ-подразделение', active: true },
      { id: 'dept-ops', code: 'ops', label: 'Эксплуатация', active: true },
    ],
  },
];

function seedRequests(): ServiceRequest[] {
  const base = (
    partial: Partial<ServiceRequest> & Pick<ServiceRequest, 'id' | 'number' | 'subject' | 'status'>,
  ): ServiceRequest => {
    const createdAt = partial.createdAt ?? daysAgo(1);
    const criticality = partial.criticality ?? 'medium';
    return {
      description: partial.subject,
      typeId: 'type-consultation',
      criticality,
      requesterId: 'user-portal',
      assigneeId: null,
      assetId: null,
      createdAt,
      responseDueAt: dueAtFor(createdAt, criticality, 'response'),
      resolutionDueAt: dueAtFor(createdAt, criticality, 'resolution'),
      comments: [],
      attachmentIds: [],
      fieldValues: {},
      ...partial,
    };
  };

  return [
    base({
      id: 'req-1042',
      number: 'SD-1042',
      subject: 'Нет доступа к принтеру',
      status: 'in-progress',
      assigneeId: 'user-engineer-1',
      typeId: 'type-access',
      createdAt: daysAgo(1),
      resolutionDueAt: daysAhead(2),
      attachmentIds: ['att-1042-1'],
      comments: [
        {
          id: 'comment-1042-1',
          requestId: 'req-1042',
          authorId: 'user-engineer-1',
          body: 'Направил запрос в сетевой отдел, ожидаем ответ.',
          internal: true,
          createdAt: daysAgo(0),
        },
        {
          id: 'comment-1042-2',
          requestId: 'req-1042',
          authorId: 'user-portal',
          body: 'Спасибо, проверю после обеда.',
          internal: false,
          createdAt: daysAgo(0),
        },
      ],
    }),
    base({
      id: 'req-1041',
      number: 'SD-1041',
      subject: 'Не включается рабочая станция',
      status: 'new',
      typeId: 'type-repair',
      assetId: 'asset-221003',
      criticality: 'high',
      createdAt: daysAgo(0),
      responseDueAt: daysAhead(1),
      resolutionDueAt: daysAhead(3),
    }),
    base({
      id: 'req-1040',
      number: 'SD-1040',
      subject: 'Запрос доступа к папке',
      requesterId: 'user-portal-2',
      status: 'resolved',
      assigneeId: 'user-engineer-2',
      typeId: 'type-access',
      createdAt: daysAgo(5),
      comments: [
        {
          id: 'comment-1040-1',
          requestId: 'req-1040',
          authorId: 'user-engineer-2',
          body: 'Доступ выдан, проверьте подключение.',
          internal: false,
          createdAt: daysAgo(4),
        },
      ],
    }),
    base({
      id: 'req-1039',
      number: 'SD-1039',
      subject: 'Подскажите, как настроить VPN',
      status: 'in-progress',
      assigneeId: 'user-engineer-3',
      createdAt: daysAgo(2),
    }),
    base({
      id: 'req-1038',
      number: 'SD-1038',
      subject: 'Заменить картридж в принтере',
      status: 'closed',
      assigneeId: 'user-engineer-1',
      typeId: 'type-repair',
      assetId: 'asset-121321',
      createdAt: daysAgo(9),
    }),
    base({
      id: 'req-1043',
      number: 'SD-1043',
      subject: 'Перегревается рабочая станция',
      status: 'new',
      typeId: 'type-repair',
      assetId: 'asset-221001',
      criticality: 'high',
      requesterId: 'user-portal-2',
      createdAt: daysAgo(0),
    }),
    base({
      id: 'req-1044',
      number: 'SD-1044',
      subject: 'Нужен доступ к VPN',
      status: 'in-progress',
      typeId: 'type-access',
      assigneeId: 'user-engineer-2',
      createdAt: daysAgo(3),
    }),
    base({
      id: 'req-1045',
      number: 'SD-1045',
      subject: 'Как поставить подпись в документе',
      status: 'new',
      requesterId: 'user-portal-2',
      criticality: 'low',
      createdAt: daysAgo(0),
    }),
    base({
      id: 'req-1046',
      number: 'SD-1046',
      subject: 'Медленно работает почта',
      status: 'in-progress',
      assigneeId: 'user-engineer-1',
      createdAt: daysAgo(2),
    }),
    base({
      id: 'req-1047',
      number: 'SD-1047',
      subject: 'Доступ к общей папке отдела',
      status: 'resolved',
      typeId: 'type-access',
      assigneeId: 'user-engineer-3',
      requesterId: 'user-portal-2',
      createdAt: daysAgo(6),
    }),
    base({
      id: 'req-1048',
      number: 'SD-1048',
      subject: 'Принтер печатает с полосами',
      status: 'new',
      typeId: 'type-repair',
      assetId: 'asset-121322',
      assigneeId: 'user-engineer-2',
      createdAt: daysAgo(1),
    }),
    base({
      id: 'req-1049',
      number: 'SD-1049',
      subject: 'Вопрос по расписанию обучения',
      status: 'cancelled',
      assigneeId: 'user-engineer-3',
      requesterId: 'user-portal-2',
      criticality: 'low',
      createdAt: daysAgo(4),
    }),
    base({
      id: 'req-1050',
      number: 'SD-1050',
      subject: 'Не открывается корпоративный портал',
      status: 'in-progress',
      assigneeId: 'user-engineer-2',
      criticality: 'critical',
      createdAt: daysAgo(0),
    }),
  ];
}

export function createSeedDatabase(): MockDatabase {
  const assets: Asset[] = ASSET_SEED.map((asset, index) => ({
    warehouseId: undefined,
    locationId: undefined,
    departmentId: undefined,
    attributes: {},
    receivedAt: daysAgo(30 + index * 7),
    ...asset,
    id: `asset-${asset.inventoryId}`,
  }));
  const assetHistory: AssetHistoryEntry[] = assets.flatMap((asset) => {
    const entries: AssetHistoryEntry[] = [
      {
        id: `hist-${asset.id}-created`,
        assetId: asset.id,
        kind: 'created',
        description: `Актив создан со статусом «${ASSET_STATUS_LABELS[asset.status]}»`,
        createdAt: asset.receivedAt,
        authorId: 'user-admin',
      },
    ];
    if (asset.warehouseId) {
      entries.push({
        id: `hist-${asset.id}-moved`,
        assetId: asset.id,
        kind: 'moved',
        description: 'Актив размещён на складе',
        createdAt: asset.receivedAt,
        authorId: 'user-admin',
      });
    }
    return entries;
  });

  return {
    version: 3,
    roles: SEED_ROLES.map((role) => ({ ...role })),
    users: SEED_USERS.map((user) => ({ ...user })),
    assetClasses: SEED_ASSET_CLASSES.map((assetClass) => ({
      ...assetClass,
      attributes: assetClass.attributes.map((attribute) => ({ ...attribute })),
    })),
    assets,
    assetHistory,
    requestTypes: SEED_REQUEST_TYPES.map((type) => ({
      ...type,
      fields: type.fields.map((f) => ({ ...f })),
    })),
    requests: seedRequests(),
    dictionaries: SEED_DICTIONARIES.map((d) => ({ ...d, items: d.items.map((i) => ({ ...i })) })),
    attachments: [
      {
        id: 'att-1042-1',
        entityType: 'request',
        entityId: 'req-1042',
        fileName: 'printer-error.png',
        mimeType: 'image/png',
        size: 184320,
        uploadedById: 'user-portal',
        createdAt: daysAgo(1),
      },
      {
        id: 'att-1038-1',
        entityType: 'request',
        entityId: 'req-1038',
        fileName: 'cartridge-photo.jpg',
        mimeType: 'image/jpeg',
        size: 245760,
        uploadedById: 'user-engineer-1',
        createdAt: daysAgo(9),
      },
    ],
  };
}
