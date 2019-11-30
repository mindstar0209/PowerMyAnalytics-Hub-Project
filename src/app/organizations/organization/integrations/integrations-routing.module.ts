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
        redirectTo: 'google-data-studio'
      },
      {
        path: 'google-data-studio',
        loadChildren: () => import('../providers/providers.module').then(mod => mod.ProvidersModule),
      },
      {
        path: 'google-analytics',
        loadChildren: () => import('./google-analytics/google-analytics.module').then(mod => mod.GoogleAnalyticsModule),
      },
      {
        path: 'google-sheets',
        loadChildren: () => import('../providers/providers.module').then(mod => mod.ProvidersModule),
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class IntegrationsRoutingModule {
}
