import { Routes } from '@angular/router';
import { RequestCardPageComponent } from './request-card-page.component';
import { RequestsPageComponent } from './requests-page.component';

export const REQUESTS_ROUTES: Routes = [
  {
    path: '',
    component: RequestsPageComponent,
  },
  {
    path: ':id',
    component: RequestCardPageComponent,
  },
];
