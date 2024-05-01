import {Component, OnInit} from '@angular/core';
import {Store} from '@ngxs/store';
import {SignInWithGoogle} from '@store/auth/auth.actions';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ActivatedRoute} from '@angular/router';
import {BaseComponent} from '@shared/components/base/base.component';
import {map, takeUntil, tap} from 'rxjs/operators';
import {ReCaptchaService} from 'angular-recaptcha3';
import {FetchPricingInfo} from '@core/store/app/app.actions';

const textOptions = {
  '': {
    message: 'Login',
    messageAdditional: '',
  },
  trial: {
    message: 'Start a 14-day free trial',
    messageAdditional: 'No credit card required',
  },
};

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent extends BaseComponent implements OnInit {
  texts: Dictionary<string> = textOptions[''];
  isTrial = false;

  constructor(private store: Store, private route: ActivatedRoute, private recaptchaService: ReCaptchaService) {
    super();

    // Sign in automatically if came to be redirected from here
    const afterLogin = sessionStorage.getItem('afterLogin');
    if (afterLogin) {
      // Login automatically unless this is new user signup with a specfic plan
      const afterLoginData = JSON.parse(afterLogin);

      if (afterLoginData.params.signUpPlan) {
        sessionStorage.setItem('signUpPlan', afterLoginData.params.signUpPlan);
        this.store.dispatch(FetchPricingInfo);
        this.isTrial = true;
      } else {
        this.signInWithGoogle(false);
      }
    }
  }

  ngOnInit() {
    this.route.params
      .pipe(
        map(params => (params.type in textOptions ? params.type : '')),
        tap(type => (this.texts = textOptions[type])),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Handle new user signup with a specfic plan
    if (this.isTrial && textOptions.trial) {
      this.texts = textOptions.trial;
    }
  }

  signInWithGoogle(popup = true) {
    this.recaptchaService.execute({action: 'login'}).then(token => {
      if (token) this.store.dispatch(new SignInWithGoogle(popup));
    });
  }

  onCaptchaResponse(event) {
    this.recaptchaService.execute();
  }
}
