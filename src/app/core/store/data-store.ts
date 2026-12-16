import { signal, Signal } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { ViewStatus } from '../../features/shared/view-status';

/**
 * Базовое хранилище одного ресурса: держит данные, статус загрузки
 * (loading/ready/empty/error) и ошибку, выполняет загрузку через
 * переданный Observable API.Retry = повторная загрузка.
 */
export class DataStore<T> {
  readonly status: Signal<ViewStatus>;
  readonly data: Signal<T | null>;
  readonly error: Signal<string | null>;

  private readonly statusSignal = signal<ViewStatus>('loading');
  private readonly dataSignal = signal<T | null>(null);
  private readonly errorSignal = signal<string | null>(null);
  private subscription: Subscription | null = null;

  protected constructor(
    private loader: () => Observable<T>,
    private readonly isEmpty: (value: T) => boolean = () => false,
  ) {
    this.status = this.statusSignal.asReadonly();
    this.data = this.dataSignal.asReadonly();
    this.error = this.errorSignal.asReadonly();
  }

  /** Замена загрузчика (например, для карточки по параметру id). */
  protected setLoader(loader: () => Observable<T>): void {
    this.loader = loader;
  }

  load(): void {
    if (this.statusSignal() === 'loading' && this.subscription) {
      return;
    }
    this.start();
  }

  reload(): void {
    this.start();
  }

  destroy(): void {
    this.subscription?.unsubscribe();
    this.subscription = null;
  }

  private start(): void {
    this.subscription?.unsubscribe();
    this.statusSignal.set('loading');
    this.errorSignal.set(null);
    this.subscription = this.loader().subscribe({
      next: (value) => {
        this.dataSignal.set(value);
        this.statusSignal.set(this.isEmpty(value) ? 'empty' : 'ready');
      },
      error: (err: unknown) => {
        this.errorSignal.set(err instanceof Error ? err.message : 'Неизвестная ошибка');
        this.statusSignal.set('error');
      },
    });
  }
}
