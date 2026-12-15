import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-login-page',
  template: `<main>
    <div class="brand"><img src="/itsm-logo.png" alt="Логотип ITSM-системы" /></div>
    <section class="login-card">
      <h1>Войдите в систему</h1>
      <label>Логин<input value="wqalkjhgfdS@mail.ru" /></label
      ><label class="password-label"
        >Пароль<a href="#recovery">Восстановить</a>
        <div [class.invalid]="invalid()" class="password">
          <input
            [type]="visible() ? 'text' : 'password'"
            placeholder="Введите пароль"
            (input)="invalid.set(false)"
          /><button type="button" (click)="visible.set(!visible())">
            {{ visible() ? '◉' : '◌' }}
          </button>
        </div></label
      >
      @if (invalid()) {
        <p class="error">Неверный пароль или имя пользователя</p>
      }
      <button class="submit" (click)="submit()">Вход</button>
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
      background: #fff;
    }
    .brand {
      display: grid;
      width: 218px;
      height: 262px;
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
      border-radius: 14px;
      background: #fff;
      box-shadow: 0 20px 44px rgba(50, 65, 90, 0.1);
    }
    h1 {
      margin: 0 0 21px;
      color: #192333;
      font-size: 22px;
      line-height: 1.3;
    }
    label {
      display: grid;
      gap: 6px;
      margin-top: 12px;
      color: #40506a;
      font-size: 12px;
    }
    input {
      width: 100%;
      height: 37px;
      padding: 0 11px;
      border: 1px solid #d9e0eb;
      border-radius: 6px;
      outline: 0;
      color: #43516a;
      font: 12px Roboto;
    }
    input:focus {
      border: 2px solid #cbe5ff;
    }
    .password-label {
      grid-template-columns: 1fr auto;
    }
    .password-label > a {
      color: #1469e8;
      font-size: 12px;
      text-decoration: none;
    }
    .password {
      grid-column: 1/-1;
      display: flex;
      border: 1px solid #d9e0eb;
      border-radius: 6px;
    }
    .password:focus-within {
      border: 2px solid #cbe5ff;
    }
    .password input {
      border: 0;
    }
    .password button {
      width: 38px;
      border: 0;
      background: #fff;
      color: #8fa0b6;
      font-size: 17px;
    }
    .password.invalid {
      border-color: #ff3d47;
    }
    .error {
      margin: 7px 0 -2px;
      color: #ff3d47;
      font-size: 11px;
      text-align: center;
    }
    .submit {
      height: 39px;
      margin-top: 24px;
      border: 0;
      border-radius: 5px;
      background: #1f70e8;
      color: #fff;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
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
  `,
})
export class LoginPageComponent {
  protected readonly visible = signal(false);
  protected readonly invalid = signal(false);
  protected submit(): void {
    this.invalid.set(true);
  }
}
