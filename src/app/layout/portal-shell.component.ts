import { Component, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth/auth.service';

@Component({
  selector: 'app-portal-shell',
  imports: [MatIconModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `<div class="portal">
    <header>
      <a class="brand" routerLink="/portal/requests"
        ><img src="/itsm-logo.png" alt="Логотип ITSM-системы" /><span>Портал</span></a
      >
      <nav>
        <a routerLink="/portal/requests" routerLinkActive="active"
          ><mat-icon>assignment</mat-icon><span>Мои заявки</span></a
        ><a routerLink="/portal/new" routerLinkActive="active"
          ><mat-icon>add_circle_outline</mat-icon><span>Новая заявка</span></a
        >
      </nav>
      <a class="logout" href="/login" (click)="logout($event)"
        ><mat-icon>logout</mat-icon><span>Выход</span></a
      >
    </header>
    <main><router-outlet /></main>
  </div>`,
  styles: `
    .portal {
      min-height: 100dvh;
      background: var(--itsm-color-canvas);
    }
    header {
      display: flex;
      align-items: center;
      gap: 20px;
      min-height: 72px;
      padding: 12px 20px;
      background: var(--itsm-color-surface);
      border-bottom: 1px solid var(--itsm-color-border-soft);
    }
    .brand,
    nav a,
    .logout {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--itsm-color-text-muted);
      font-size: var(--itsm-text-md);
      text-decoration: none;
    }
    .brand {
      gap: 9px;
      color: var(--itsm-color-text-strong);
      font-size: 17px;
      font-weight: 700;
    }
    .brand img {
      width: 38px;
      height: 38px;
      object-fit: contain;
    }
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 18px;
    }
    nav a.active,
    .logout:hover,
    nav a:hover {
      color: var(--itsm-color-primary);
    }
    nav a:focus-visible,
    .brand:focus-visible,
    .logout:focus-visible {
      outline: 2px solid var(--itsm-color-primary);
      outline-offset: 3px;
    }
    mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }
    .logout {
      margin-left: auto;
    }
    main {
      padding: 20px;
    }
    @media (max-width: 420px) {
      header {
        flex-wrap: wrap;
        gap: 12px;
        padding: 12px;
      }
      nav {
        order: 3;
        width: 100%;
      }
      main {
        padding: 12px;
      }
    }
  `,
})
export class PortalShellComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected logout(event: Event): void {
    event.preventDefault();
    this.auth.logout();
    void this.router.navigateByUrl('/login');
  }
}
