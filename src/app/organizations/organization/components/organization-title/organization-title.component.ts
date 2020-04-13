import {Component, Input} from '@angular/core';
import {Navigate} from '@ngxs/router-plugin';
import {Select, Store} from '@ngxs/store';
import {SelectOrganization, SetOrganizationName} from '@store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../shared/types/organization';
import {FormBuilder, Validators} from '@angular/forms';

@Component({
  selector: 'app-organization-title',
  templateUrl: './organization-title.component.html',
  styleUrls: ['./organization-title.component.scss']
})
export class OrganizationTitleComponent {

  orgNameControl = this.formBuilder.control('', [Validators.required]);

  _organization: OrganizationModel;

  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;

  isEdit = false;

  constructor(private store: Store, private formBuilder: FormBuilder) {
  }

  @Input()
  set organization(organization: OrganizationModel) {
    this._organization = organization;
    this.orgNameControl.setValue(organization.name);
  }

  get organization() {
    return this._organization
  }

  toggleEdit() {
    this.isEdit = !this.isEdit;
  }

  setOrganizationName() {
    this.store.dispatch(new SetOrganizationName(this.orgNameControl.value));
    this.toggleEdit();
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
