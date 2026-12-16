import { DestroyRef, inject, Injectable } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import { Asset, AssetClass } from '../models/domain.models';
import { DataStore } from './data-store';

export interface AssetsData {
  assets: Asset[];
  assetClasses: AssetClass[];
}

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
        }),
      (value) => value.assets.length === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}
