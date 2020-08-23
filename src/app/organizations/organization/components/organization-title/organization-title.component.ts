import {Component, HostListener, Input, OnDestroy} from '@angular/core';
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
export class OrganizationTitleComponent implements OnDestroy {

  orgNameControl = this.formBuilder.control('', [Validators.required]);

  organizationValue: OrganizationModel;

  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;

  isEdit = false;
  boundWindowClick = this.onWindowClick.bind(this);

  constructor(private store: Store, private formBuilder: FormBuilder) {
  }

  @Input()
  set organization(organization: OrganizationModel) {
    this.organizationValue = organization;
    this.orgNameControl.setValue(organization.name);
  }

  get organization() {
    return this.organizationValue;
  }

  toggleEdit() {
    this.isEdit = !this.isEdit;

    if (this.isEdit) { // Add event listeners
      window.addEventListener('click', this.boundWindowClick);
    } else {
      window.removeEventListener('click', this.boundWindowClick);
    }
  }

  @HostListener('click', ['$event'])
  onClick(e: MouseEvent) {
    if (this.isEdit) {
      e.stopPropagation();
    }
  }

  onWindowClick() {
    this.toggleEdit();
    this.orgNameControl.setValue(this.organization.name);
  }

  ngOnDestroy(): void {
    if (this.isEdit) {
      this.toggleEdit();
    }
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
    if (status === 'cancelled' || status === 'trial_expired') {
      return 'warn';
    }
    return 'accent';
  }
}
