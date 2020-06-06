import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel, SubscriptionPlan} from '../../../../../../../shared/types/organization';
import {MatDialogRef} from '@angular/material/dialog';
import {ChangeOrganizationBillingCode} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-change-billing-plan',
  templateUrl: './change-billing-plan.component.html',
  styleUrls: ['./change-billing-plan.component.scss']
})
export class ChangeBillingPlanComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private dialogRef: MatDialogRef<ChangeBillingPlanComponent>, private store: Store) {
  }

  ngOnInit(): void {
  }

  changePlan(planCode: string) {
    this.store.dispatch(new ChangeOrganizationBillingCode(planCode));
    this.dialogRef.close()
  }
}
