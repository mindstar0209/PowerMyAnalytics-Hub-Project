import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {UserModel} from '@pma/shared/types/user';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';

interface APIEndpoint {
  type: 'GET' | 'POST';
  url: string;
  title: string;
}

@Component({
  selector: 'app-api',
  templateUrl: './api.component.html',
  styleUrls: ['./api.component.scss']
})
export class ApiComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) userState$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  organizationId;
  isPlanEnterprise = false;
  urlAPI = 'https://app.swaggerhub.com/apis/AmitMY/PowerMyAnalytics/1.0.1';

  constructor() {
    super();
  }

  ngOnInit() {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
      tap((organization: OrganizationModel) => {
        this.organizationId = organization.id;
        this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }
}
