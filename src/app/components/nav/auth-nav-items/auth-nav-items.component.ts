import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {SignInWithGoogle, SignOut} from '@store/auth/auth.actions';
import {AuthStateModel} from '@store/auth/auth.state';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap, catchError, switchMap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {Router, ActivatedRoute} from '@angular/router';

@Component({
  selector: 'app-auth-nav-items',
  templateUrl: './auth-nav-items.component.html',
  styleUrls: ['./auth-nav-items.component.scss']
})
export class AuthNavItemsComponent extends BaseComponent implements OnInit {

  @Select(state => state.auth) authState$: Observable<AuthStateModel>;

  constructor(private store: Store,
              private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit() {
  }

  signInWithGoogle() {
    this.store.dispatch(new SignInWithGoogle(true));
  }

  signOut() {
    this.store.dispatch(SignOut);
  }

  navigateProfile() {
    const url = this.router.url.split('/').slice(0, 3).join('/') + '/' + 'profile';
    console.log('Route:', this.router.url, url);
    this.router.navigate([url]);
  }
}
