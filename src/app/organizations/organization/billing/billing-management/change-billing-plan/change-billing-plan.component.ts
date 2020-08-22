import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../../shared/types/organization';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {ChangeOrganizationBillingCode} from '@store/organizations/organizations.actions';
import {MatSnackBar} from '@angular/material/snack-bar';
import {BaseComponent} from '@shared/components/base/base.component';

@Component({
  selector: 'app-change-billing-plan',
  templateUrl: './change-billing-plan.component.html',
  styleUrls: ['./change-billing-plan.component.scss']
})
export class ChangeBillingPlanComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private dialogRef: MatDialogRef<ChangeBillingPlanComponent>,
              private dialog: MatDialog,
              private store: Store,
              private snackBar: MatSnackBar) {
    super();
  }

  ngOnInit(): void {
  }

  changePlan(planCode: string) {
    this.store.dispatch(new ChangeOrganizationBillingCode(planCode));
    this.dialogRef.close();

    const message = 'Next payment amount can take up to 1 minute to update';
    this.snackBar.open(message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });
  }
}
