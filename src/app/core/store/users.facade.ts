import { DestroyRef, inject, Injectable } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { ITSM_API } from '../api/api.interfaces';
import { User } from '../models/domain.models';
import { DataStore } from './data-store';

@Injectable({ providedIn: 'root' })
export class CurrentUserFacade extends DataStore<User> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () => this.api.users.getCurrentUser(),
      () => false,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}

/**
 * Демо-пользователь портала до появления сессии (задача №3):
 * первый пользователь с ролью «Пользователь портала».
 */
@Injectable({ providedIn: 'root' })
export class PortalUserFacade extends DataStore<User> {
  private readonly api = inject(ITSM_API);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    super(
      () =>
        forkJoin({
          users: this.api.users.list(),
          roles: this.api.users.listRoles(),
        }).pipe(
          map(({ users, roles }) => {
            const portalRole = roles.find((role) => role.code === 'portal-user');
            const user = users.find((item) => item.roleId === portalRole?.id);
            if (!user) {
              throw new Error('Демо-пользователь портала не найден');
            }
            return user;
          }),
        ),
      () => false,
    );
    this.destroyRef.onDestroy(() => this.destroy());
  }
}
