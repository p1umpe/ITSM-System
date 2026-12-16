import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';
import { RoleCode } from '../core/models/domain.models';

@Component({
  selector: 'app-shell',
  imports: [MatIconModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `<div class="app-frame">
    <aside class="sidebar">
      <a class="brand" routerLink="/dashboard"
        ><img src="/itsm-logo.png" alt="Логотип ITSM-системы" /><span>ITSM</span></a
      >
      <nav>
        @if (can('administrator', 'engineer', 'manager')) {
          <a routerLink="/dashboard" routerLinkActive="active"
            ><mat-icon>home_outlined</mat-icon><span>Меню</span></a
          >
        }
        @if (can('administrator', 'engineer')) {
          <a routerLink="/assets" routerLinkActive="active"
            ><mat-icon>precision_manufacturing</mat-icon><span>Оборудование</span></a
          >
        }
        @if (can('administrator', 'engineer', 'manager')) {
          <a routerLink="/requests" routerLinkActive="active"
            ><mat-icon>account_circle</mat-icon><span>Заявки</span></a
          >
        }
        @if (can('administrator', 'manager')) {
          <a routerLink="/reports" routerLinkActive="active"
            ><mat-icon>fact_check</mat-icon><span>Отчеты</span></a
          >
        }
        @if (can('administrator')) {
          <a routerLink="/administration" routerLinkActive="active"
            ><mat-icon>tune</mat-icon><span>Администрирование</span></a
          >
        }
      </nav>
      <a class="logout" href="/login" (click)="logout($event)"
        ><mat-icon>logout</mat-icon><span>Выход</span></a
      >
    </aside>
    <section class="workarea">
      <header class="topbar">
        <div class="search-ghost"></div>
        <div class="profile">
          <span>{{ currentUserName() }}</span
          ><i>{{ currentUserInitial() }}</i>
        </div>
      </header>
      <main><router-outlet /></main>
    </section>
  </div>`,
  styles: `
    .app-frame {
      display: grid;
      min-height: 100dvh;
      grid-template-columns: 252px 1fr;
      background: var(--itsm-color-work);
    }
    .sidebar {
      position: relative;
      display: flex;
      flex-direction: column;
      padding: 28px 28px 24px;
      background: var(--itsm-color-surface);
      border-right: 1px solid var(--itsm-color-border-soft);
    }
    .sidebar nav {
      display: grid;
      gap: 20px;
      margin-top: 58px;
    }
    .brand {
      gap: 9px !important;
      color: var(--itsm-color-text-strong) !important;
      font-size: 17px !important;
      font-weight: 700;
    }
    .brand img {
      width: 38px;
      height: 38px;
      object-fit: contain;
    }
    .sidebar a {
      display: flex;
      align-items: center;
      gap: 15px;
      color: var(--itsm-color-text-muted);
      font-size: 15px;
      text-decoration: none;
    }
    .sidebar mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }
    .sidebar a:focus-visible {
      outline: 2px solid var(--itsm-color-primary);
      outline-offset: 3px;
    }
    .sidebar a.active {
      color: var(--itsm-color-primary);
      font-weight: 500;
    }
    .logout {
      margin-top: auto;
    }
    .workarea {
      min-width: 0;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 90px;
      padding: 0 28px;
      background: var(--itsm-color-surface);
    }
    .search-ghost {
      width: min(352px, 100%);
      height: 40px;
      border: 1px solid var(--itsm-color-border-soft);
      border-radius: var(--itsm-radius-sm);
    }
    .profile {
      display: flex;
      align-items: center;
      gap: 20px;
      color: var(--itsm-color-text-strong);
      font-size: 14px;
      font-weight: 600;
    }
    .profile i {
      display: grid;
      width: 36px;
      height: 36px;
      place-items: center;
      border-radius: 50%;
      background: linear-gradient(145deg, #442b23, #c69a83);
      color: #fff;
      font: 600 14px Arial;
      font-style: normal;
    }
    main {
      padding: 20px 29px;
    }
    @media (max-width: 760px) {
      .app-frame {
        grid-template-columns: 68px 1fr;
      }
      .sidebar {
        padding: 28px 20px 24px;
      }
      .sidebar span {
        display: none;
      }
      .sidebar nav {
        margin-top: 58px;
      }
      .topbar {
        padding: 0 18px;
      }
      .search-ghost {
        width: 160px;
      }
      .profile span {
        display: none;
      }
      main {
        padding: 16px;
      }
      .sidebar a {
        justify-content: center;
      }
    }
    @media (max-width: 420px) {
      .app-frame {
        grid-template-columns: 52px 1fr;
      }
      .sidebar {
        padding: 16px 8px;
      }
      .topbar {
        height: 64px;
        gap: 8px;
        padding: 0 10px;
      }
      .search-ghost {
        flex: 1;
        width: auto;
        min-width: 0;
      }
      .profile {
        gap: 0;
      }
      main {
        padding: 12px;
      }
    }
  `,
})
export class AppShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly currentUser = this.auth.user;

  protected readonly currentUserName = computed(() => this.currentUser()?.name ?? 'Пользователь');
  protected readonly currentUserInitial = computed(() => this.currentUserName().charAt(0) || 'П');

  protected can(...roles: RoleCode[]): boolean {
    return this.auth.hasRole(...roles);
  }

  protected logout(event: Event): void {
    event.preventDefault();
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
