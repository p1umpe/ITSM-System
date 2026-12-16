import { DestroyRef, inject, Injectable } from '@angular/core';
import { ITSM_API } from '../api/api.interfaces';
import { DashboardSummary } from '../models/domain.models';
import { DataStore } from './data-store';

@Injectable({ providedIn: 'root' })
export class DashboardFacade extends DataStore<DashboardSummary> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () => this.api.dashboard.getSummary(),
      (value) => value.assetsTotal === 0 && value.requestsTotal === 0,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}
