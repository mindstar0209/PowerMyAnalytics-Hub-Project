import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {IntegrationsComponent} from './integrations.component';

const routes: Routes = [
  {
    path: '',
    component: IntegrationsComponent,
    children: [
      {
        path: '',
        redirectTo: 'google-looker-studio',
        pathMatch: 'full',
      },
      {
        path: 'google-looker-studio',
        loadChildren: () =>
          import('./google-looker-studio/google-looker-studio.module').then(mod => mod.GoogleLookerStudioModule),
      },
      {
        path: 'google-analytics',
        loadChildren: () => import('./google-analytics/google-analytics.module').then(mod => mod.GoogleAnalyticsModule),
      },
      {
        path: 'google-sheets',
        loadChildren: () => import('./google-sheets/google-sheets.module').then(mod => mod.GoogleSheetsModule),
      },
      {
        path: 'excel',
        loadChildren: () => import('./excel/excel.module').then(mod => mod.ExcelModule),
      },
      {
        path: 'sql',
        loadChildren: () => import('./sql/sql.module').then(mod => mod.SqlIntegrationModule),
      },
      {
        path: 'explorer',
        loadChildren: () => import('./hub/hub.module').then(mod => mod.HubSheetsModule),
      },
      {
        path: 'api',
        loadChildren: () => import('./api/api.module').then(mod => mod.ApiModule),
      },
      {
        path: 'exports/ftp',
        loadChildren: () => import('./exports/exports.module').then(mod => mod.ExportsModule),
      },
      {
        path: 'exports/google_bigquery',
        loadChildren: () => import('./exports/exports.module').then(mod => mod.ExportsModule),
      },
      {
        path: 'exports/mysql',
        loadChildren: () => import('./exports/exports.module').then(mod => mod.ExportsModule),
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class IntegrationsRoutingModule {}
