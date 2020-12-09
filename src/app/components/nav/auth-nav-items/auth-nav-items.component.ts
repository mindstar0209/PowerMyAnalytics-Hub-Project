import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {SignInWithGoogle, SignOut} from '@store/auth/auth.actions';
import {AuthStateModel} from '@store/auth/auth.state';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap, catchError, switchMap} from 'rxjs/operators';

//import {OrganizationModel} from '@sharedRoot/types/organization';
//import {OrganizationsState} from '@store/organizations/organizations.state';

import {BaseComponent} from '@shared/components/base/base.component';
import {Router, ActivatedRoute} from '@angular/router';

@Component({
  selector: 'app-auth-nav-items',
  templateUrl: './auth-nav-items.component.html',
  styleUrls: ['./auth-nav-items.component.scss']
})
export class AuthNavItemsComponent extends BaseComponent implements OnInit {

  @Select(state => state.auth) authState$: Observable<AuthStateModel>;
  //@Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private store: Store,
              private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit() {
    /*
    console.log('Nav auth ngOnInit');
    
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        console.log('Nav auth organization:', organization);

      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
    */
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
