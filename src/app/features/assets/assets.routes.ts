import { Routes } from '@angular/router';
import { AssetCardPageComponent } from './asset-card-page.component';
import { AssetsPageComponent } from './assets-page.component';

export const ASSETS_ROUTES: Routes = [
  {
    path: '',
    component: AssetsPageComponent,
  },
  {
    path: ':id',
    component: AssetCardPageComponent,
  },
];
