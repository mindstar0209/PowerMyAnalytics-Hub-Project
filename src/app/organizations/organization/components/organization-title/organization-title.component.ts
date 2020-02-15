import {Component, Input, OnInit} from '@angular/core';
import {Navigate} from '@ngxs/router-plugin';
import {Select, Store} from '@ngxs/store';
import {SelectOrganization} from '@store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../shared/types/organization';

@Component({
  selector: 'app-organization-title',
  templateUrl: './organization-title.component.html',
  styleUrls: ['./organization-title.component.scss']
})
export class OrganizationTitleComponent implements OnInit {

  @Input() organization: OrganizationModel;

  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;

  constructor(private store: Store) {
  }

  ngOnInit() {
  }

  switchOrganization(organization: OrganizationModel) {
    const lastId = this.store.selectSnapshot<string>(state => state.organizations.selectedId);
    const redirectTo = location.pathname.replace(lastId, organization.id);

    return this.store.dispatch([
      new Navigate([redirectTo]),
      new SelectOrganization(organization.id)
    ]);
  }

  statusColor(status: string) {
    if (status === 'live') {
      return 'primary';
    }
    if (status === 'canceled' || status === 'trial_expired') {
      return 'warn';
    }
    return 'accent';
  }
}
