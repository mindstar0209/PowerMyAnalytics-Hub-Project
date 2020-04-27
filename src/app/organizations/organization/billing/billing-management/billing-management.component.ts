import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable, of} from 'rxjs';
import {OrganizationBillingPlanType, OrganizationModel} from '../../../../../../shared/types/organization';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {ActivatedRoute, Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {ManageBillingComponent} from '../manage-billing/manage-billing.component';
import {UserModel} from '../../../../../../shared/types/user';
import {CancelPlan, ChangeOrganizationBillingType} from '@store/organizations/organizations.actions';
import {ConfirmDialogComponent} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import {RemoveProviderAccount} from '../../../../core/store/providers/providers.actions';
import {MatSnackBar} from '@angular/material/snack-bar';

@Component({
  selector: 'app-billing-management',
  templateUrl: './billing-management.component.html',
  styleUrls: ['./billing-management.component.scss']
})
export class BillingManagementComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  planTypes: OrganizationBillingPlanType[] = ['monthly', 'agency', 'yearly'];

  constructor(private router: Router,
              private route: ActivatedRoute,
              private dialog: MatDialog,
              private store: Store,
              private snackBar: MatSnackBar
  ) {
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

  cancelPlan() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new CancelPlan())),
      tap(console.log),
      tap(() => dialogRef.close()),
      catchError(this.handleCancelPlanError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private handleCancelPlanError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
