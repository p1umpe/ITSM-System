import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthenticatedUser, ITSM_API, LoginCredentials } from '../api/api.interfaces';
import { RoleCode } from '../models/domain.models';

const SESSION_STORAGE_KEY = 'itsm-auth-session-v1';

/** Домашняя страница роли: портал — на портал, остальные — в рабочий интерфейс. */
export function homePathForRole(roleCode: RoleCode | null): string {
  return roleCode === 'portal-user' ? '/portal/requests' : '/dashboard';
}

function restoreSession(): AuthenticatedUser | null {
  try {
    const raw =
      typeof localStorage !== 'undefined' ? localStorage.getItem(SESSION_STORAGE_KEY) : null;
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as AuthenticatedUser;
    if (parsed?.user?.id && parsed?.role?.code) {
      return parsed;
    }
  } catch {
    // Невалидная сессия в хранилище — считаем пользователя неавторизованным.
  }
  return null;
}

/**
 * Клиентская сессия: текущий пользователь и роль, вход/выход через API,
 * сохранение сессии в localStorage (демо; для HTTP заменяется на токен).
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ITSM_API);

  private readonly sessionSignal = signal<AuthenticatedUser | null>(restoreSession());

  readonly session = this.sessionSignal.asReadonly();
  readonly user = computed(() => this.sessionSignal()?.user ?? null);
  readonly role = computed(() => this.sessionSignal()?.role ?? null);
  readonly roleCode = computed<RoleCode | null>(() => this.sessionSignal()?.role.code ?? null);
  readonly isAuthenticated = computed(() => this.sessionSignal() !== null);

  login(credentials: LoginCredentials): Observable<AuthenticatedUser> {
    return this.api.auth.login(credentials).pipe(
      tap((authenticated) => {
        this.sessionSignal.set(authenticated);
        try {
          localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(authenticated));
        } catch {
          // Хранилище недоступно — сессия живёт только в памяти.
        }
      }),
    );
  }

  logout(): void {
    this.sessionSignal.set(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // noop
    }
    this.api.auth.logout().subscribe({ error: () => undefined });
  }

  hasRole(...roles: RoleCode[]): boolean {
    const code = this.roleCode();
    return code !== null && roles.includes(code);
  }

  homePath(): string {
    return homePathForRole(this.roleCode());
  }

  /** Безопасный маршрут после входа: отклоняем внешние/протокольные URL. */
  resolveReturnUrl(returnUrl: string | null): string {
    if (returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//')) {
      return returnUrl;
    }
    return this.homePath();
  }
}
