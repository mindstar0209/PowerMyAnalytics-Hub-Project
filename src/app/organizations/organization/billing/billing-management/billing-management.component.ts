import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationBillingPlanType, OrganizationModel} from '../../../../../../shared/types/organization';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {ActivatedRoute, Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {ManageBillingComponent} from '../manage-billing/manage-billing.component';
import {UserModel} from '../../../../../../shared/types/user';
import {ChangeOrganizationBillingType} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-billing-management',
  templateUrl: './billing-management.component.html',
  styleUrls: ['./billing-management.component.scss']
})
export class BillingManagementComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  planTypes: OrganizationBillingPlanType[] = ['monthly', 'agency', 'yearly'];

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog, private store: Store) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
  }

  private onQueryParams() {
    this.route.queryParams.pipe(
      map(params => 'manage' in params),
      distinctUntilChanged(),
      filter(Boolean),
      tap(() => this.openManageBillingDialog()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private openManageBillingDialog() {
    const dialogRef = this.dialog.open(ManageBillingComponent, {
      panelClass: ['main-dialog', 'billing-dialog']
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  setPlanType(type: OrganizationBillingPlanType) {
    this.store.dispatch(new ChangeOrganizationBillingType(type))
  }

}
