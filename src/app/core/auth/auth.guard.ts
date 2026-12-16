import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { RoleCode } from '../models/domain.models';
import { AuthService } from './auth.service';

function rolesFromRoute(data: Readonly<Record<string, unknown>>): RoleCode[] | undefined {
  const roles = data['roles'];
  return Array.isArray(roles) ? (roles as RoleCode[]) : undefined;
}

/**
 * Защищённый маршрут: неавторизованного — на /login с returnUrl,
 * авторизованного без нужной роли — на домашнюю страницу его роли.
 */
export const authGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (!auth.isAuthenticated()) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const roles = rolesFromRoute(route.data);
  if (roles && !auth.hasRole(...roles)) {
    return router.createUrlTree([auth.homePath()]);
  }

  return true;
};

/** Гостевой маршрут (страница входа): авторизованного — на домашнюю страницу роли. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.isAuthenticated()) {
    return router.createUrlTree([auth.homePath()]);
  }

  return true;
};
