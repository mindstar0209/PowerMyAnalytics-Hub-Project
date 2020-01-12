import {Component, OnInit, Sanitizer, SecurityContext} from '@angular/core';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {environment} from '@environments/environment';
import {OrganizationModel} from '../../../../../../../shared/types/organization';
import {Observable} from 'rxjs';
import {ConfigItem} from '../../../../../../../shared/types/connector';
import {FetchOrganizationBillingUrl} from '@store/organizations/organizations.actions';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';

@Component({
  selector: 'app-manage-billing',
  templateUrl: './manage-billing.component.html',
  styleUrls: ['./manage-billing.component.scss']
})
export class ManageBillingComponent implements OnInit {
  @Select(state => state.organizations.billingUrl) billingUrl$: Observable<string>;

  sanitizedBillingUrl$: Observable<SafeUrl>;

  constructor(private store: Store, private sanitizer: DomSanitizer) {
  }

  ngOnInit() {
    this.store.dispatch(new FetchOrganizationBillingUrl());

    this.sanitizedBillingUrl$ = this.billingUrl$.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      map((url: string) => this.sanitizer.bypassSecurityTrustResourceUrl(url))
    )
  }
}
