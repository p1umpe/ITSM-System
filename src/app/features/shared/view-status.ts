import { inject, Signal, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';

export type ViewStatus = 'loading' | 'ready' | 'empty' | 'error';

export function parseViewStatus(value: string | null): ViewStatus {
  if (value === 'loading' || value === 'empty' || value === 'error') {
    return value;
  }
  return 'ready';
}

export function viewStatus(): Signal<ViewStatus> {
  const route = inject(ActivatedRoute, { optional: true });
  if (!route) {
    return signal<ViewStatus>('ready');
  }

  return toSignal(route.queryParamMap.pipe(map((params) => parseViewStatus(params.get('view')))), {
    initialValue: parseViewStatus(route.snapshot.queryParamMap.get('view')),
  });
}
