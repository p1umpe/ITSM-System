import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Asset,
  AssetClass,
  AssetHistoryEntry,
  Attachment,
  Comment,
  DashboardSummary,
  Dictionary,
  Role,
  ServiceRequest,
  RequestType,
  User,
} from '../models/domain.models';

export type CreateAssetInput = Omit<Asset, 'id'>;
export type CreateRequestInput = Omit<
  ServiceRequest,
  'id' | 'number' | 'comments' | 'attachmentIds'
> & {
  comments?: Comment[];
  attachmentIds?: string[];
};
export type CreateCommentInput = Pick<Comment, 'authorId' | 'body' | 'internal'>;

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthenticatedUser {
  user: User;
  role: Role;
}

export interface AuthApi {
  login(credentials: LoginCredentials): Observable<AuthenticatedUser>;
  logout(): Observable<void>;
}

export interface AssetsApi {
  list(): Observable<Asset[]>;
  listClasses(): Observable<AssetClass[]>;
  getById(id: string): Observable<Asset>;
  create(input: CreateAssetInput): Observable<Asset>;
  update(id: string, patch: Partial<Omit<Asset, 'id'>>): Observable<Asset>;
  delete(id: string): Observable<void>;
  listHistory(assetId: string): Observable<AssetHistoryEntry[]>;
}

export interface RequestsApi {
  list(): Observable<ServiceRequest[]>;
  getById(id: string): Observable<ServiceRequest>;
  create(input: CreateRequestInput): Observable<ServiceRequest>;
  update(
    id: string,
    patch: Partial<Omit<ServiceRequest, 'id' | 'number'>>,
  ): Observable<ServiceRequest>;
  /** Назначить наименее загруженного инженера (mock-алгоритм). */
  autoAssign(id: string): Observable<ServiceRequest>;
  addComment(requestId: string, input: CreateCommentInput): Observable<Comment>;
}

export interface UsersApi {
  list(): Observable<User[]>;
  getById(id: string): Observable<User>;
  listRoles(): Observable<Role[]>;
}

export interface DictionariesApi {
  list(): Observable<Dictionary[]>;
  getByCode(code: string): Observable<Dictionary>;
  upsert(dictionary: Dictionary): Observable<Dictionary>;
  delete(id: string): Observable<void>;
  deleteItem(id: string, itemId: string): Observable<void>;
}

export interface RequestTypesApi {
  list(): Observable<RequestType[]>;
  getById(id: string): Observable<RequestType>;
  upsert(requestType: RequestType): Observable<RequestType>;
}

export interface DashboardApi {
  getSummary(): Observable<DashboardSummary>;
}

export type UploadAttachmentInput = Omit<Attachment, 'id' | 'createdAt'>;

export interface AttachmentsApi {
  list(): Observable<Attachment[]>;
  upload(input: UploadAttachmentInput): Observable<Attachment>;
}

/**
 * Контракт слоя данных. Компоненты и фасады зависят только от этого
 * интерфейса: замена mock-реализации на HTTP-клиент выполняется
 * сменой провайдера ITSM_API в app.config.ts.
 */
export interface ItsmApi {
  auth: AuthApi;
  assets: AssetsApi;
  requests: RequestsApi;
  users: UsersApi;
  dictionaries: DictionariesApi;
  requestTypes: RequestTypesApi;
  dashboard: DashboardApi;
  attachments: AttachmentsApi;
}

export const ITSM_API = new InjectionToken<ItsmApi>('ITSM_API');
