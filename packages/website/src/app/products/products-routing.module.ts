import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';


const routes: Routes = [
  {
    path: '/',
    redirectTo: 'data-studio'
  },
  {
    path: 'data-studio',
    loadChildren: () => import('./data-studio/data-studio.module').then(mod => mod.DataStudioProductModule)
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ProductsRoutingModule {
}
