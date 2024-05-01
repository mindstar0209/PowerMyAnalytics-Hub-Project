import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {TranslocoModule} from '@ngneat/transloco';
import {HomeRoutingModule} from './home-routing.module';
import {HomeComponent} from './home.component';
import {SharedModule} from '@shared/shared.module';
import {ReCaptchaModule} from 'angular-recaptcha3';
import {environment} from 'src/environments/environment';

@NgModule({
  declarations: [HomeComponent],
  imports: [
    CommonModule,
    HomeRoutingModule,
    SharedModule,
    TranslocoModule,
    ReCaptchaModule.forRoot({
      invisible: {
        sitekey: environment.recaptcha.siteKey,
      },
      normal: {
        sitekey: environment.recaptcha.siteKey,
      },
    }),
  ],
})
export class HomeModule {}
