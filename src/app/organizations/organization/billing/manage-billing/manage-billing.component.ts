import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {distinctUntilChanged, filter, map} from 'rxjs/operators';
import {Observable} from 'rxjs';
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
    );
  }
}
