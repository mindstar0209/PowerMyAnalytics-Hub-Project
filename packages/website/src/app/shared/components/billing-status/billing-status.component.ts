import {Component, Input, OnInit} from '@angular/core';
import {OrganizationModelBilling} from '@pma/shared/types/organization';

@Component({
  selector: 'app-billing-status',
  templateUrl: './billing-status.component.html',
  styleUrls: ['./billing-status.component.scss']
})
export class BillingStatusComponent implements OnInit {
  @Input() organizationId: string;
  @Input() isBillingRoute: boolean;
  @Input() billing: OrganizationModelBilling;

  constructor() {
  }

  ngOnInit(): void {
  }

  isBillingExpired(billing: OrganizationModelBilling) {
    return ['expired', 'trial_expired'].indexOf(billing.status) > -1;
  }

  isBillingUnpaid(billing: OrganizationModelBilling) {
    return ['dunning', 'unpaid'].indexOf(billing.status) > -1;
  }

  isBillingCancelled(billing: OrganizationModelBilling) {
    return ['cancelled', 'cancelled_from_dunning'].indexOf(billing.status) > -1;
  }
}
