import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {MatTableDataSource} from '@angular/material/table';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {CancelPlan, ReactivateSubscription, RemoveOrganizationMember} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(OrganizationsState.list) organizations$: Observable<OrganizationModel[]>;

  user: UserModel;
  userOrganizations: any[] = [];

  dataSource: MatTableDataSource<any>;
  displayedColumns = ['name', 'subscriptionStatus', 'subscriptionId', 'customerId', 'actions'];

  translationPathRoot = 'organizations.organization.billing.';

  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    // Current user

    this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((user: UserModel) => {
        this.user = user;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Current user organizations

    this.organizations$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organizations: OrganizationModel[]) => {
        this.userOrganizations = organizations.map(organization => {
          let ownerEmail = '';

          if (organization.usersData) {
            for (const userData of organization.usersData) {
              if (organization.users[userData.uid] === 'owner') {
                ownerEmail = userData.email;
              }
            }
          }

          return {
            organizationId: organization.id,
            organizationName: organization.name,
            organizationOwnerEmail: ownerEmail,
            subscriptionStatus: organization.billing.status,
            subscriptionPaymentMethod: organization.billing.paymentMethod,
            subscriptionId: organization.billing.subscriptionId, // this.hyphenateId(organization.billing.subscriptionId),
            customerId: organization.billing.customerId // this.hyphenateId(organization.billing.customerId)
          };
        });

        // console.log('User organizations:', this.userOrganizations);
        this.dataSource = new MatTableDataSource(this.userOrganizations);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  hyphenateId(id: string): string {
    let hyphenated = '';

    for (let i = 0; i <= id.length; i++) {
      hyphenated += id.charAt(i);
      if (i % 5 === 0) {
        hyphenated += '-';
      }
    }

    return hyphenated;
  }

  cancelSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new CancelPlan(organizationId))),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'subscriptionCancelled');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  reactivateSubscription(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    console.log('reactivateSubscription ...');
    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new ReactivateSubscription(organizationId))),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'subscriptionReativated');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  removeMember(organizationId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveOrganizationMember(this.user.uid, organizationId))),
      tap(() => {
        // Notify user of change
        const messageNotify = this.transloco.translate(this.translationPathRoot + 'userRemoved');
        this.snackBar.open(messageNotify, null, {
          duration: 3000
        });
      }),
      catchError(this.handleError.bind(this)),
      tap(() => dialogRef.close()),
      takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
    ).subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
