import { Routes } from '@angular/router';
import { DictionariesAdminPageComponent } from './dictionaries-admin-page.component';
import { RequestTypesAdminPageComponent } from './request-types-admin-page.component';

export const ADMINISTRATION_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'request-types' },
  {
    path: 'request-types',
    component: RequestTypesAdminPageComponent,
  },
  {
    path: 'dictionaries',
    component: DictionariesAdminPageComponent,
  },
];
