import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { ITSM_API } from './core/api/api.interfaces';
import { MockItsmApi } from './core/api/mock/mock-itsm-api';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAnimationsAsync(),
    provideRouter(routes, withComponentInputBinding()),
    // Слой данных: замена mock на HTTP — одна строка (HttpItsmApi вместо MockItsmApi).
    { provide: ITSM_API, useFactory: () => new MockItsmApi() },
  ],
};
