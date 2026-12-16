export type RoleCode = 'administrator' | 'engineer' | 'manager' | 'portal-user';

export interface Role {
  id: string;
  code: RoleCode;
  name: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  roleId: string;
  departmentId?: string;
}

export type AssetStatus = 'purchased' | 'in-stock' | 'in-use' | 'in-repair' | 'retired';

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  purchased: 'Закуплен',
  'in-stock': 'На складе',
  'in-use': 'В эксплуатации',
  'in-repair': 'В ремонте',
  retired: 'Списан',
};

/** Допустимые переходы жизненного цикла; из «Списан» переходов нет. */
export const ASSET_STATUS_TRANSITIONS: Record<AssetStatus, AssetStatus[]> = {
  purchased: ['in-stock', 'retired'],
  'in-stock': ['in-use', 'in-repair', 'retired'],
  'in-use': ['in-repair', 'in-stock', 'retired'],
  'in-repair': ['in-use', 'in-stock', 'retired'],
  retired: [],
};

/**
 * Стартовый статус при создании: с инвентарным ID и складом —
 * «На складе», без ID — «Закуплен».
 */
export function assetStatusOnCreate(input: {
  inventoryId: string;
  warehouseId?: string | null;
}): AssetStatus {
  return input.inventoryId.trim() && input.warehouseId ? 'in-stock' : 'purchased';
}

export type AssetAttributeFieldType =
  'text' | 'textarea' | 'number' | 'date' | 'dictionary' | 'checkbox';

export interface AssetAttributeDefinition {
  key: string;
  label: string;
  type: AssetAttributeFieldType;
  required?: boolean;
  unit?: string;
  dictionaryCode?: string;
}

export interface AssetClass {
  id: string;
  name: string;
  attributes: AssetAttributeDefinition[];
}

export interface Asset {
  id: string;
  /** Инвентарный номер, обязательный и уникальный в пределах системы. */
  inventoryId: string;
  name: string;
  assetClassId: string;
  vendor: string;
  model: string;
  status: AssetStatus;
  warehouseId?: string;
  locationId?: string;
  departmentId?: string;
  receivedAt: string;
  attributes: Record<string, string | number | boolean>;
}

export interface AssetHistoryEntry {
  id: string;
  assetId: string;
  kind: 'created' | 'updated' | 'moved' | 'status-changed';
  description: string;
  createdAt: string;
  authorId?: string;
}

export type RequestStatus = 'new' | 'in-progress' | 'resolved' | 'closed' | 'cancelled';

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  new: 'Новая',
  'in-progress': 'В обработке',
  resolved: 'Выполнено',
  closed: 'Закрыта',
  cancelled: 'Отменена',
};

/** Стандартные переходы статусов; закрытая и отменённая заявки терминальны. */
export const REQUEST_STATUS_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  new: ['in-progress', 'cancelled'],
  'in-progress': ['resolved', 'cancelled'],
  resolved: ['closed', 'in-progress'],
  closed: [],
  cancelled: [],
};

export type SlaKind = 'response' | 'resolution';

/** Базовый SLA 24/7 (календарные часы) по критичности. */
export const REQUEST_SLA_HOURS: Record<
  Criticality,
  { responseHours: number; resolutionHours: number }
> = {
  critical: { responseHours: 1, resolutionHours: 8 },
  high: { responseHours: 4, resolutionHours: 24 },
  medium: { responseHours: 8, resolutionHours: 48 },
  low: { responseHours: 24, resolutionHours: 96 },
};

export function dueAtFor(createdAt: string, criticality: Criticality, kind: SlaKind): string {
  const hours =
    kind === 'response'
      ? REQUEST_SLA_HOURS[criticality].responseHours
      : REQUEST_SLA_HOURS[criticality].resolutionHours;
  return new Date(new Date(createdAt).getTime() + hours * 60 * 60 * 1000).toISOString();
}

export type SlaState = 'ok' | 'warning' | 'breached' | 'done';

export function slaState(
  dueAt: string | undefined,
  createdAt: string,
  done: boolean,
  now: Date = new Date(),
): SlaState {
  if (done) {
    return 'done';
  }
  if (!dueAt) {
    return 'ok';
  }
  const due = new Date(dueAt).getTime();
  if (now.getTime() > due) {
    return 'breached';
  }
  const totalWindow = due - new Date(createdAt).getTime();
  const remaining = due - now.getTime();
  return totalWindow > 0 && remaining <= totalWindow * 0.25 ? 'warning' : 'ok';
}

/** Инженер с наименьшим числом открытых заявок (tie-break — порядок списка). */
export function pickLeastLoadedEngineer(
  engineers: Pick<User, 'id'>[],
  requests: Pick<ServiceRequest, 'id' | 'assigneeId' | 'status'>[],
  excludeRequestId?: string,
): Pick<User, 'id'> | null {
  let best: Pick<User, 'id'> | null = null;
  let bestOpenCount = Number.POSITIVE_INFINITY;
  for (const engineer of engineers) {
    const openCount = requests.filter(
      (request) =>
        request.id !== excludeRequestId &&
        request.assigneeId === engineer.id &&
        (request.status === 'new' || request.status === 'in-progress'),
    ).length;
    if (openCount < bestOpenCount) {
      best = engineer;
      bestOpenCount = openCount;
    }
  }
  return best;
}

export type Criticality = 'low' | 'medium' | 'high' | 'critical';

export const CRITICALITY_LABELS: Record<Criticality, string> = {
  low: 'Низкая',
  medium: 'Средняя',
  high: 'Высокая',
  critical: 'Критическая',
};

export type FormFieldType =
  'text' | 'textarea' | 'number' | 'date' | 'dictionary' | 'asset' | 'file' | 'checkbox';

export interface FormFieldDefinition {
  key: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  hint?: string;
  placeholder?: string;
  defaultValue?: string | number | boolean;
  dictionaryCode?: string;
}

export interface RequestType {
  id: string;
  code: string;
  name: string;
  description?: string;
  availableInPortal: boolean;
  fields: FormFieldDefinition[];
}

export interface Comment {
  id: string;
  requestId: string;
  authorId: string;
  body: string;
  internal: boolean;
  createdAt: string;
}

export interface Attachment {
  id: string;
  entityType: 'asset' | 'request';
  entityId: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedById: string;
  createdAt: string;
}

export interface ServiceRequest {
  id: string;
  number: string;
  subject: string;
  description: string;
  typeId: string;
  status: RequestStatus;
  criticality: Criticality;
  requesterId: string;
  assigneeId: string | null;
  assetId: string | null;
  createdAt: string;
  responseDueAt?: string;
  resolutionDueAt?: string;
  comments: Comment[];
  attachmentIds: string[];
  /** Значения настраиваемых полей формы типа заявки (задача №6). */
  fieldValues?: Record<string, string | number | boolean>;
}

export interface DictionaryItem {
  id: string;
  code: string;
  label: string;
  active: boolean;
}

export interface Dictionary {
  id: string;
  code: string;
  name: string;
  items: DictionaryItem[];
}

export interface DashboardSummary {
  assetsTotal: number;
  assetsByStatus: Record<AssetStatus, number>;
  requestsTotal: number;
  requestsByStatus: Record<RequestStatus, number>;
  openRequests: number;
  newRequests: number;
}
