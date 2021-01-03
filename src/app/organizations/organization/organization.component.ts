import {Component, OnInit} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {ActivatedRoute, Router} from '@angular/router';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {SelectOrganization} from '@store/organizations/organizations.actions';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {Observable} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap} from 'rxjs/operators';
import {OrganizationModel} from '../../../../shared/types/organization';
import {OrganizationNameDialogComponent} from './components/organization-name-dialog/organization-name-dialog.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-organization',
  templateUrl: './organization.component.html',
  styleUrls: ['./organization.component.scss']
})
export class OrganizationComponent extends BaseComponent implements OnInit {

  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  constructor(private store: Store, private route: ActivatedRoute, private dialog: MatDialog, private router: Router) {
    super();
  }

  ngOnInit() {
    this.setOrganizationByParams();
    this.checkOrganizationName();
    this.checkOrganizationSubscriptionStatus();
  }

  checkOrganizationName() {
    return this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
      filter(organization => !organization.name),
      tap(this.openOrganizationNameDialog.bind(this)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  checkOrganizationSubscriptionStatus() {
    return this.organization$.pipe(
      filter(organization => Boolean(organization)),
      distinctUntilChanged((prev, curr) => prev.id === curr.id),
      filter((organization: OrganizationModel) =>
        !organization.billing.isActive && organization.billing.status !== 'cancelled' && organization.billing.status !== 'paused'),
      tap(this.promptPayment.bind(this)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  private promptPayment(organization: OrganizationModel) {
    const actions = [
      {
        primary: false,
        value: 'payLater',
        callback: () => {
          dialogRef.close();
        }
      },
      {
        primary: true,
        value: 'payNow',
        callback: () => {
          dialogRef.close();
          return this.router.navigate(
            ['organizations', organization.id, 'billing'],
            {queryParams: {manage: ''}});
        }
      }
    ];

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Your Trial has Expired!',
        content: 'To continue using PowerMyAnalytics please proceed to payment.',
        actions
      }
    });
  }

  /**
   * Set organization by a given parameter
   */
  private setOrganizationByParams() {
    this.store.dispatch(
      new SelectOrganization(this.route.snapshot.paramMap.get('id'))
    );
  }

  private openOrganizationNameDialog() {
    this.dialog.open(OrganizationNameDialogComponent, {
      disableClose: true
    });
  }

}
