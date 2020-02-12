import {Component, OnInit} from '@angular/core';
import {Store} from '@ngxs/store';
import {SignInWithGoogle} from '@store/auth/auth.actions';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {ActivatedRoute, Route} from '@angular/router';
import {BaseComponent} from '@shared/components/base/base.component';
import {map, takeUntil, tap} from 'rxjs/operators';

const textOptions = {
  '': {
    pageTitle: 'Sign In',
    title: 'Data Connectors',
    above: 'for Google Data Studio & Google Analytics',
    below: 'Manage your accounts, billing, and team members.'
  },
  trial: {
    pageTitle: 'Free Trial',
    title: 'Start a 14-day free trial',
    above: '',
    below: 'No credit card required. Click sign in to gain access.'
  }
};

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent extends BaseComponent implements OnInit {

  texts: Dictionary<string> = textOptions[''];

  constructor(private store: Store, private route: ActivatedRoute) {
    super();
    // Sign in automatically if came to be redirected from here
    if (sessionStorage.getItem('afterLogin')) {
      this.signInWithGoogle(false);
    }
  }

  ngOnInit() {
    this.route.params.pipe(
      map(params => params.type in textOptions ? params.type : ''),
      tap(type => this.texts = textOptions[type]),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  signInWithGoogle(popup = true) {
    this.store.dispatch(new SignInWithGoogle(popup));
  }
}
