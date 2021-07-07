import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {SignInWithGoogle, SignOut} from '@store/auth/auth.actions';
import {AuthStateModel} from '@store/auth/auth.state';
import {Observable} from 'rxjs';
import {BaseComponent} from '@shared/components/base/base.component';
import {Router} from '@angular/router';

import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {Navigate} from '@ngxs/router-plugin';
import {SelectOrganization} from '@store/organizations/organizations.actions';
import {IconName} from '@fortawesome/free-brands-svg-icons';

@Component({
  selector: 'app-auth-nav-items',
  templateUrl: './auth-nav-items.component.html',
  styleUrls: ['./auth-nav-items.component.scss']
})
export class AuthNavItemsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth) authState$: Observable<AuthStateModel>;
  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  organizationId = '';
  organizationValue: OrganizationModel;

  menuItems = [
    {
      titleKey: 'hub.settings',
      route: 'profile',
      icon: 'cog' as IconName,
    },
    {
      titleKey: 'hub.members',
      route: 'members',
      icon: 'users' as IconName,
    },
    {
      titleKey: 'hub.usage',
      route: 'usage',
      icon: 'sync-alt' as IconName,
    },
    {
      titleKey: 'hub.billing',
      route: 'billing',
      icon: 'money-bill' as IconName,
    }
  ];

  constructor(private store: Store,
              private router: Router) {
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
    this.router.navigate(['/profile']);
  }

  switchOrganization(organization: OrganizationModel) {
    const lastId = this.store.selectSnapshot<string>(state => state.organizations.selectedId);
    const redirectTo = location.pathname.replace(lastId, organization.id);

    return this.store.dispatch([
      new Navigate([redirectTo]),
      new SelectOrganization(organization.id)
    ]);
  }
}
