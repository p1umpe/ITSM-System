import { Component } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-shell',
  imports: [MatIconModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `<div class="app-frame">
    <aside class="sidebar">
      <a class="brand" routerLink="/dashboard"
        ><img src="/itsm-logo.png" alt="Логотип ITSM-системы" /><span>ITSM</span></a
      >
      <nav>
        <a routerLink="/dashboard" routerLinkActive="active"
          ><mat-icon>home_outlined</mat-icon><span>Меню</span></a
        ><a routerLink="/assets" routerLinkActive="active"
          ><mat-icon>precision_manufacturing</mat-icon><span>Оборудование</span></a
        ><a routerLink="/requests" routerLinkActive="active"
          ><mat-icon>account_circle</mat-icon><span>Заявки</span></a
        ><a href="#reports"><mat-icon>fact_check</mat-icon><span>Отчеты</span></a>
      </nav>
      <a class="logout" routerLink="/login"><mat-icon>logout</mat-icon><span>Выход</span></a>
    </aside>
    <section class="workarea">
      <header class="topbar">
        <div class="search-ghost"></div>
        <div class="profile"><span>Администратор</span><i>А</i></div>
      </header>
      <main><router-outlet /></main>
    </section>
  </div>`,
  styles: `
    .app-frame {
      display: grid;
      min-height: 100dvh;
      grid-template-columns: 252px 1fr;
      background: #f1f3f6;
    }
    .sidebar {
      position: relative;
      display: flex;
      flex-direction: column;
      padding: 28px 28px 24px;
      background: #fff;
      border-right: 1px solid #e7ebf0;
    }
    .sidebar nav {
      display: grid;
      gap: 20px;
      margin-top: 58px;
    }
    .brand {
      gap: 9px !important;
      color: #1c2532 !important;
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
      color: #606d82;
      font-size: 15px;
      text-decoration: none;
    }
    .sidebar mat-icon {
      width: 20px;
      height: 20px;
      font-size: 20px;
    }
    .sidebar a.active {
      color: #1769e8;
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
      background: #fff;
    }
    .search-ghost {
      width: 352px;
      height: 40px;
      border: 1px solid #eef1f5;
      border-radius: 4px;
    }
    .profile {
      display: flex;
      align-items: center;
      gap: 20px;
      color: #1c2532;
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
  `,
})
export class AppShellComponent {}
