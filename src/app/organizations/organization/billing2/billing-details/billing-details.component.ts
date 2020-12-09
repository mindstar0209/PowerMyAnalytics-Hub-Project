import {Component, Input, OnInit} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {FormControl, FormGroup} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';

import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '../../../../../../shared/types/user';
import {OrganizationModel, OrganizationModelBilling, OrganizationModelBillingDetails} from '../../../../../../shared/types/organization';
import {UpdateOrganizationBillingDetails} from '@core/store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';

import {FetchOrganizationBillingUrl} from '@store/organizations/organizations.actions';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';

@Component({
  selector: 'app-billing-details',
  templateUrl: './billing-details.component.html',
  styleUrls: ['./billing-details.component.scss']
})
export class BillingDetailsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.organizations.billingUrl) billingUrl$: Observable<string>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  form: FormGroup = new FormGroup({});
  fields = ['companyName', 'streetAddress', 'city', 'state', 'country', 'zip', 'phoneNumber', 'VAT'];

  sanitizedBillingUrl$: Observable<SafeUrl>;


  
  constructor(private router: Router,
              private route: ActivatedRoute,
              private store: Store,
              private sanitizer: DomSanitizer) {
    super();

    // Billing address form
    
    this.fields.forEach(field => {
      this.form.registerControl(field, new FormControl(''));
    });
  }

  ngOnInit() {
    // Billing address form

    this.organization$.pipe(
      filter(Boolean),
      map((organization: OrganizationModel) => organization.details),
      distinctUntilChanged(),
      tap(details => {
        if (!details) {
          this.form.reset();
        } else {
          console.log('Billing details form details:', details);
          this.form.patchValue(details);
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Billing payment iFrame

    this.store.dispatch(new FetchOrganizationBillingUrl());

    this.sanitizedBillingUrl$ = this.billingUrl$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url))
    );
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

  isBillingExpired(billing: OrganizationModelBilling) {
    return ['expired', 'trial_expired'].indexOf(billing.status) > -1;
  }

  isBillingCancelled(billing: OrganizationModelBilling) {
    return ['cancelled', 'cancelled_from_dunning'].indexOf(billing.status) > -1;
  }

  navigateBillingExplain() {
    console.log('Route parent:', this.route.parent.parent.url);
    this.router.navigate(['billing-explain'], {relativeTo: this.route.parent.parent});
  }

  save() {
    this.store.dispatch(new UpdateOrganizationBillingDetails(this.form.value as OrganizationModelBillingDetails));
  }
}
