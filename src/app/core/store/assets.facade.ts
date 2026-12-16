import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { forkJoin, map, Observable, tap } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import {
  Asset,
  AssetClass,
  AssetHistoryEntry,
  assetStatusOnCreate,
  Dictionary,
  ServiceRequest,
  User,
} from '../models/domain.models';
import { DataStore } from './data-store';

export interface AssetsData {
  assets: Asset[];
  assetClasses: AssetClass[];
  dictionaries: Dictionary[];
}

export type CreateAssetInput = Omit<Asset, 'id' | 'status'>;

@Injectable({ providedIn: 'root' })
export class AssetsFacade extends DataStore<AssetsData> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        forkJoin({
          assets: this.api.assets.list(),
          assetClasses: this.api.assets.listClasses(),
          dictionaries: this.api.dictionaries.list(),
        }),
      (value) => value.assets.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  createAsset(input: CreateAssetInput): Observable<Asset> {
    const asset: Omit<Asset, 'id'> = { ...input, status: assetStatusOnCreate(input) };
    return this.api.assets.create(asset).pipe(tap(() => this.reload()));
  }

  updateAsset(id: string, patch: Partial<Omit<Asset, 'id'>>): Observable<Asset> {
    return this.api.assets.update(id, patch).pipe(tap(() => this.reload()));
  }

  deleteAsset(id: string): Observable<void> {
    return this.api.assets.delete(id).pipe(tap(() => this.reload()));
  }
}

export interface AssetCardData {
  asset: Asset;
  assetClasses: AssetClass[];
  history: AssetHistoryEntry[];
  requests: ServiceRequest[];
  dictionaries: Dictionary[];
  users: User[];
}

@Injectable({ providedIn: 'root' })
export class AssetCardFacade extends DataStore<AssetCardData> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);
  private readonly assetId = signal<string | null>(null);

  constructor() {
    super(
      () => {
        throw new Error('AssetCardFacade: сначала вызовите loadAsset(id)');
      },
      () => false,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }

  loadAsset(id: string): void {
    this.assetId.set(id);
    this.setLoader(() =>
      forkJoin({
        asset: this.api.assets.getById(id),
        assetClasses: this.api.assets.listClasses(),
        history: this.api.assets.listHistory(id),
        requests: this.api.requests
          .list()
          .pipe(map((requests) => requests.filter((request) => request.assetId === id))),
        dictionaries: this.api.dictionaries.list(),
        users: this.api.users.list(),
      }),
    );
    this.reload();
  }

  updateAsset(patch: Partial<Omit<Asset, 'id'>>): Observable<Asset> {
    const id = this.assetId();
    if (!id) {
      throw new Error('Актив не загружен');
    }
    return this.api.assets.update(id, patch).pipe(tap(() => this.loadAsset(id)));
  }

  deleteAsset(): Observable<void> {
    const id = this.assetId();
    if (!id) {
      throw new Error('Актив не загружен');
    }
    return this.api.assets.delete(id);
  }
}
