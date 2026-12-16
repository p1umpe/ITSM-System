import { DestroyRef, inject, Injectable } from '@angular/core';
import { forkJoin, map, Observable } from 'rxjs';
import { CreateRequestInput, ITSM_API } from '../api/api.interfaces';
import { Asset, RequestType, Role, ServiceRequest, User } from '../models/domain.models';
import { AuthService } from '../auth/auth.service';
import { DataStore } from './data-store';

export interface RequestsData {
  requests: ServiceRequest[];
  users: User[];
  roles: Role[];
  assets: Asset[];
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
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        this.api.requests
          .list()
          .pipe(
            map((requests) =>
              requests.filter((request) => request.requesterId === this.auth.user()?.id),
            ),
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
