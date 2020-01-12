import {Component, OnInit} from '@angular/core';
import {Select} from '@ngxs/store';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {OrganizationModel} from '../../../../../../../shared/types/organization';
import {distinctUntilChanged, filter, map, takeUntil, tap} from 'rxjs/operators';
import {ProviderType} from '../../../../../../../shared/types/connector-provider';
import {ActivatedRoute, Router} from '@angular/router';
import {MatDialog} from '@angular/material/dialog';
import {ProviderDialogComponent} from '../../../providers/components/provider-dialog/provider-dialog.component';
import {BaseComponent} from '@shared/components/base/base.component';
import {ManageBillingComponent} from '../manage-billing/manage-billing.component';

@Component({
  selector: 'app-billing',
  templateUrl: './billing.component.html',
  styleUrls: ['./billing.component.scss']
})
export class BillingComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private router: Router, private route: ActivatedRoute, private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.onQueryParams();
  }

  private onQueryParams() {
    this.route.queryParams.pipe(
      map(params => 'manage-billing' in params),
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

}
