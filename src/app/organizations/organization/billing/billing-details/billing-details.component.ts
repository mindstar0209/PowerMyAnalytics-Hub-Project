import {Component, Input, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel, OrganizationModelBillingDetails} from '../../../../../../shared/types/organization';
import {FormControl, FormGroup} from '@angular/forms';
import {BaseComponent} from '@shared/components/base/base.component';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {UpdateOrganizationBillingDetails} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-billing-details',
  templateUrl: './billing-details.component.html',
  styleUrls: ['./billing-details.component.scss']
})
export class BillingDetailsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  fields = ['companyName', 'streetAddress', 'city', 'state', 'country', 'zip', 'phoneNumber', 'VAT'];

  constructor(private store: Store) {
    super();

    this.fields.forEach(field => {
      this.form.registerControl(field, new FormControl(''));
    });
  }

  form: FormGroup = new FormGroup({});
  @Input() integration: string = null;

  ngOnInit() {
    // Listen to value from organization model
    this.organization$.pipe(
      filter(Boolean),
      map((organization: OrganizationModel) => organization.details),
      distinctUntilChanged(),
      tap(details => {
        if (!details) {
          this.form.reset();
        } else {
          this.form.patchValue(details);
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  isDisabled(value: any, details: OrganizationModelBillingDetails) {
    if (!details) {
      return false;
    }
    for (const k of Object.keys(value)) {
      if (value[k] !== details[k]) {
        return false;
      }
    }
    return true;
  }

  save() {
    this.store.dispatch(new UpdateOrganizationBillingDetails(this.form.value as OrganizationModelBillingDetails));
  }
}
