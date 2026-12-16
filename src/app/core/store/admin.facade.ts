import { DestroyRef, inject, Injectable } from '@angular/core';
import { forkJoin, Observable, tap } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import { Asset, Dictionary, RequestType, ServiceRequest, User } from '../models/domain.models';
import { DataStore } from './data-store';

@Injectable({ providedIn: 'root' })
export class RequestTypesAdminFacade extends DataStore<RequestType[]> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () => this.api.requestTypes.list(),
      (value) => value.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  upsert(requestType: RequestType): Observable<RequestType> {
    return this.api.requestTypes.upsert(requestType).pipe(tap(() => this.reload()));
  }
}

export interface DictionariesAdminData {
  dictionaries: Dictionary[];
  assets: Asset[];
  requests: ServiceRequest[];
  users: User[];
}

@Injectable({ providedIn: 'root' })
export class DictionariesAdminFacade extends DataStore<DictionariesAdminData> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(() =>
      forkJoin({
        dictionaries: this.api.dictionaries.list(),
        assets: this.api.assets.list(),
        requests: this.api.requests.list(),
        users: this.api.users.list(),
      }),
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  upsert(dictionary: Dictionary): Observable<Dictionary> {
    return this.api.dictionaries.upsert(dictionary).pipe(tap(() => this.reload()));
  }

  deleteDictionary(id: string): Observable<void> {
    return this.api.dictionaries.delete(id).pipe(tap(() => this.reload()));
  }

  deleteItem(id: string, itemId: string): Observable<void> {
    return this.api.dictionaries.deleteItem(id, itemId).pipe(tap(() => this.reload()));
  }
}
