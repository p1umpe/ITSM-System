import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { forkJoin, map, Observable, of, tap } from 'rxjs';
import { CreateCommentInput, CreateRequestInput, ITSM_API } from '../api/api.interfaces';
import {
  Asset,
  Attachment,
  Dictionary,
  RequestType,
  Role,
  ServiceRequest,
  User,
} from '../models/domain.models';
import { PendingAttachment } from '../utils/attachments';
import { AuthService } from '../auth/auth.service';
import { DataStore } from './data-store';

export interface RequestsData {
  requests: ServiceRequest[];
  users: User[];
  roles: Role[];
  assets: Asset[];
  requestTypes: RequestType[];
  dictionaries: Dictionary[];
}

@Injectable({ providedIn: 'root' })
export class RequestsFacade extends DataStore<RequestsData> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        forkJoin({
          requests: this.api.requests.list(),
          users: this.api.users.list(),
          roles: this.api.users.listRoles(),
          assets: this.api.assets.list(),
          requestTypes: this.api.requestTypes.list(),
          dictionaries: this.api.dictionaries.list(),
        }),
      (value) => value.requests.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  create(input: CreateRequestInput): Observable<ServiceRequest> {
    return this.api.requests.create(input).pipe(tap(() => this.reload()));
  }

  uploadAttachments(
    requestId: string,
    files: PendingAttachment[],
    userId: string,
  ): Observable<Attachment[]> {
    if (files.length === 0) {
      return of([]);
    }
    return forkJoin(
      files.map((file) =>
        this.api.attachments.upload({
          entityType: 'request',
          entityId: requestId,
          fileName: file.fileName,
          mimeType: file.mimeType,
          size: file.size,
          uploadedById: userId,
        }),
      ),
    ).pipe(tap(() => this.reload()));
  }
}

@Injectable({ providedIn: 'root' })
export class PortalRequestsFacade extends DataStore<ServiceRequest[]> {
  private readonly api = inject(ITSM_API);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        this.api.requests.list().pipe(
          map((requests) =>
            requests
              .filter((request) => request.requesterId === this.auth.user()?.id)
              // Внутренние комментарии инженеров не покидают рабочий интерфейс.
              .map((request) => ({
                ...request,
                comments: request.comments.filter((comment) => !comment.internal),
              })),
          ),
        ),
      (value) => value.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}

export interface RequestCardData {
  request: ServiceRequest;
  users: User[];
  roles: Role[];
  assets: Asset[];
  requestTypes: RequestType[];
  dictionaries: Dictionary[];
  attachments: Attachment[];
}

@Injectable({ providedIn: 'root' })
export class RequestCardFacade extends DataStore<RequestCardData> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requestId = signal<string | null>(null);

  constructor() {
    super(
      () => {
        throw new Error('RequestCardFacade: сначала вызовите loadRequest(id)');
      },
      () => false,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  loadRequest(id: string): void {
    this.requestId.set(id);
    this.setLoader(() =>
      forkJoin({
        request: this.api.requests.getById(id),
        users: this.api.users.list(),
        roles: this.api.users.listRoles(),
        assets: this.api.assets.list(),
        requestTypes: this.api.requestTypes.list(),
        dictionaries: this.api.dictionaries.list(),
        attachments: this.api.attachments
          .list()
          .pipe(
            map((attachments) =>
              attachments.filter(
                (attachment) => attachment.entityType === 'request' && attachment.entityId === id,
              ),
            ),
          ),
      }),
    );
    this.reload();
  }

  updateRequest(patch: Partial<Omit<ServiceRequest, 'id' | 'number'>>): Observable<ServiceRequest> {
    const id = this.requireLoadedId();
    return this.api.requests.update(id, patch).pipe(tap(() => this.loadRequest(id)));
  }

  autoAssign(): Observable<ServiceRequest> {
    const id = this.requireLoadedId();
    return this.api.requests.autoAssign(id).pipe(tap(() => this.loadRequest(id)));
  }

  addComment(input: CreateCommentInput): Observable<import('../models/domain.models').Comment> {
    const id = this.requireLoadedId();
    return this.api.requests.addComment(id, input).pipe(tap(() => this.loadRequest(id)));
  }

  private requireLoadedId(): string {
    const id = this.requestId();
    if (!id) {
      throw new Error('Заявка не загружена');
    }
    return id;
  }
}

export interface PortalRequestCardData {
  request: ServiceRequest;
  users: User[];
  assets: Asset[];
  requestTypes: RequestType[];
  dictionaries: Dictionary[];
  attachments: Attachment[];
}

@Injectable({ providedIn: 'root' })
export class PortalRequestCardFacade extends DataStore<PortalRequestCardData | null> {
  private readonly api = inject(ITSM_API);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly requestId = signal<string | null>(null);

  constructor() {
    super(
      () => {
        throw new Error('PortalRequestCardFacade: сначала вызовите loadRequest(id)');
      },
      (value) => value === null,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  loadRequest(id: string): void {
    this.requestId.set(id);
    this.setLoader(() =>
      forkJoin({
        request: this.api.requests.getById(id),
        users: this.api.users.list(),
        assets: this.api.assets.list(),
        requestTypes: this.api.requestTypes.list(),
        dictionaries: this.api.dictionaries.list(),
        attachments: this.api.attachments
          .list()
          .pipe(
            map((attachments) =>
              attachments.filter(
                (attachment) => attachment.entityType === 'request' && attachment.entityId === id,
              ),
            ),
          ),
      }).pipe(
        map((data): PortalRequestCardData | null => {
          // Чужая заявка по прямой ссылке неотличима от несуществующей.
          if (data.request.requesterId !== this.auth.user()?.id) {
            return null;
          }
          return {
            ...data,
            request: {
              ...data.request,
              comments: data.request.comments.filter((comment) => !comment.internal),
            },
          };
        }),
      ),
    );
    this.reload();
  }

  addComment(body: string): Observable<import('../models/domain.models').Comment> {
    const id = this.requireLoadedId();
    const authorId = this.auth.user()?.id;
    if (!authorId) {
      throw new Error('Пользователь не авторизован');
    }
    return this.api.requests
      .addComment(id, { authorId, body, internal: false })
      .pipe(tap(() => this.loadRequest(id)));
  }

  uploadAttachments(files: PendingAttachment[]): Observable<Attachment[]> {
    const id = this.requireLoadedId();
    const userId = this.auth.user()?.id;
    if (!userId) {
      throw new Error('Пользователь не авторизован');
    }
    if (files.length === 0) {
      return of([]);
    }
    return forkJoin(
      files.map((file) =>
        this.api.attachments.upload({
          entityType: 'request',
          entityId: id,
          fileName: file.fileName,
          mimeType: file.mimeType,
          size: file.size,
          uploadedById: userId,
        }),
      ),
    ).pipe(tap(() => this.loadRequest(id)));
  }

  private requireLoadedId(): string {
    const id = this.requestId();
    if (!id) {
      throw new Error('Заявка не загружена');
    }
    return id;
  }
}

@Injectable({ providedIn: 'root' })
export class RequestTypesFacade extends DataStore<RequestType[]> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () => this.api.requestTypes.list(),
      (value) => value.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}
