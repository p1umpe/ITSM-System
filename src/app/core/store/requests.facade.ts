import { DestroyRef, inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { CreateRequestInput, ITSM_API } from '../api/api.interfaces';
import { Asset, RequestType, Role, ServiceRequest, User } from '../models/domain.models';
import { DataStore } from './data-store';

export interface RequestsData {
  requests: ServiceRequest[];
  users: User[];
  roles: Role[];
  assets: Asset[];
}

function portalUserId(users: User[], roles: Role[]): string | null {
  const portalRole = roles.find((role) => role.code === 'portal-user');
  if (!portalRole) {
    return null;
  }
  return users.find((user) => user.roleId === portalRole.id)?.id ?? null;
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
        }),
      (value) => value.requests.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  create(input: CreateRequestInput): Observable<ServiceRequest> {
    return this.api.requests.create(input);
  }
}

@Injectable({ providedIn: 'root' })
export class PortalRequestsFacade extends DataStore<ServiceRequest[]> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        forkJoin({
          requests: this.api.requests.list(),
          users: this.api.users.list(),
          roles: this.api.users.listRoles(),
        }).pipe(
          map(({ requests, users, roles }) => {
            const ownUserId = portalUserId(users, roles);
            return ownUserId ? requests.filter((request) => request.requesterId === ownUserId) : [];
          }),
        ),
      (value) => value.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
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
