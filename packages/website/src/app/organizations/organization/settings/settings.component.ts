import {Component, OnInit} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {UserModel} from '@pma/shared/types/user';
import {OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {CancelPlan, ReactivateSubscription, RemoveOrganizationMember, SetOrganizationName} from '@store/organizations/organizations.actions';
import { FormControl, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  styleUrls: ['./settings.component.scss']
})
export class SettingsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;

  form: FormGroup;
  translationPathRoot = 'organizations.organization.billing.';
  
  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    // Organization owners can rename the organization
    this.form = new FormGroup({
      organizationName: new FormControl(null, [Validators.required])
    });

    // Current organization
    this.organization$.pipe(
      filter(Boolean),
      tap((organization: OrganizationModel) => {
        // Allow editing hub name
        this.form.patchValue({organizationName: organization.name});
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

  setOrganizationName() {
    const name = this.form.get('organizationName').value;
    this.store.dispatch(new SetOrganizationName(name));
  }

  statusColor(status: string) {
    if (status === 'live') {
      return 'primary';
    }
    if (status === 'cancelled' || status === 'trial_expired') {
      return 'warn';
    }
    return 'accent';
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

  removeMember(organizationId: string, userId: string, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveOrganizationMember(userId, organizationId))),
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
