import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login-page',
  template: `<main>
    <div class="brand"><img src="/itsm-logo.png" alt="Логотип ITSM-системы" /></div>
    <section class="login-card">
      <h1>Войдите в систему</h1>
      <label
        >Логин<input
          class="ui-field"
          placeholder="Введите e-mail"
          autocomplete="username"
          [value]="email()"
          (input)="email.set(inputValue($event)); invalid.set(false)" /></label
      ><label class="password-label"
        >Пароль<a href="#recovery">Восстановить</a>
        <div class="ui-password" [class.is-invalid]="invalid()">
          <input
            class="ui-field"
            [type]="visible() ? 'text' : 'password'"
            placeholder="Введите пароль"
            autocomplete="current-password"
            [value]="password()"
            (input)="password.set(inputValue($event)); invalid.set(false)"
          /><button
            type="button"
            class="ui-icon-button"
            [attr.aria-label]="visible() ? 'Скрыть пароль' : 'Показать пароль'"
            (click)="visible.set(!visible())"
          >
            {{ visible() ? '◉' : '◌' }}
          </button>
        </div></label
      >
      @if (invalid()) {
        <p class="ui-error">Неверный пароль или имя пользователя</p>
      }
      <button
        type="submit"
        class="ui-btn ui-btn-primary ui-btn-block submit"
        [disabled]="submitting()"
        (click)="submit($event)"
      >
        {{ submitting() ? 'Вход…' : 'Вход' }}
      </button>
    </section>
  </main>`,
  styles: `
    main {
      display: grid;
      min-height: 100dvh;
      grid-template-columns: 1fr 1fr;
      place-items: center;
      gap: 48px;
      padding: 40px;
      background: var(--itsm-color-surface);
    }
    .brand {
      display: grid;
      width: min(218px, 70vw);
      height: min(262px, 42vh);
      place-items: center;
    }
    .brand img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .login-card {
      display: flex;
      flex-direction: column;
      width: min(400px, 100%);
      padding: 29px 53px 64px;
      border-radius: var(--itsm-radius-lg);
      background: var(--itsm-color-surface);
      box-shadow: var(--itsm-shadow-card);
    }
    h1 {
      margin: 0 0 21px;
      color: var(--itsm-color-text-strong);
      font-size: var(--itsm-text-xl);
      line-height: 1.3;
    }
    label {
      display: grid;
      gap: 6px;
      margin-top: 12px;
      color: var(--itsm-color-text-muted);
      font-size: 12px;
    }
    .password-label {
      grid-template-columns: 1fr auto;
    }
    .password-label > a {
      color: var(--itsm-color-primary);
      font-size: 12px;
      text-decoration: none;
    }
    .password-label > a:focus-visible {
      outline: 2px solid var(--itsm-color-primary);
      outline-offset: 2px;
    }
    .ui-password {
      grid-column: 1/-1;
    }
    .submit {
      margin-top: 24px;
    }
    @media (max-width: 700px) {
      main {
        grid-template-columns: 1fr;
        gap: 36px;
        padding: 40px 24px;
      }
      .brand {
        width: 150px;
        height: 180px;
      }
      .login-card {
        padding: 28px 32px;
      }
    }
    @media (max-width: 420px) {
      main {
        gap: 24px;
        padding: 24px 16px;
      }
      .brand {
        width: 112px;
        height: 132px;
      }
      .login-card {
        padding: 24px 16px 28px;
      }
    }
  `,
})
export class LoginPageComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly visible = signal(false);
  protected readonly invalid = signal(false);
  protected readonly submitting = signal(false);
  protected readonly email = signal('');
  protected readonly password = signal('');

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.submitting()) {
      return;
    }
    this.submitting.set(true);
    this.invalid.set(false);
    this.auth.login({ email: this.email(), password: this.password() }).subscribe({
      next: () => {
        this.submitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        void this.router.navigateByUrl(this.auth.resolveReturnUrl(returnUrl));
      },
      error: () => {
        this.submitting.set(false);
        this.invalid.set(true);
      },
    });
  }
}
