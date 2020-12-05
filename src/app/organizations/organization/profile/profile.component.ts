import {Component, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap, catchError, switchMap} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {PublicUserData, UserModel} from '../../../../../shared/types/user';
import {OrganizationModel} from '@sharedRoot/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';

import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';

import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {CancelPlan} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent extends BaseComponent {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  organization: OrganizationModel;
  user: UserModel;
  accountEmail = '';

  translationPathRoot = 'organizations.organization.billing.';
  form: FormGroup;


  constructor(private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private dialog: MatDialog) {
    super();
  }

  ngOnInit() {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((organization: OrganizationModel) => {
        this.organization = organization;
        console.log('Organization:', this.organization);

        // Get subscription owner email

        if (organization.usersData) {
          for (const userData of organization.usersData) {
            if (organization.users[userData.uid] === 'owner') {
              this.accountEmail = userData.email;
            }
          }
        }
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Current user

    this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((user: UserModel) => {
        this.user = user;
        console.log('User:', this.user);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Form cancel subscription

    this.form = new FormGroup({
      email: new FormControl(null, {validators: [Validators.required] })
    },
    { validators: this.formCancelValidator.bind(this) });
  }

  formCancelValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    const fieldEmail = control.get('email');

    if (this.accountEmail == '' || fieldEmail.value != this.accountEmail) {
      return { error: 'Error' };
    }
    else {
      return null;
    }
  }


  cancelPlan(title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new CancelPlan())),
      tap(console.log),
      tap(() => dialogRef.close()),
      catchError(this.handleCancelPlanError.bind(this)),
      tap(() => {
        // Success

        dialogRef.close();

        // Notify user of change

        const translationPathPlan = this.translationPathRoot + 'subscriptionCancelled';
        const message = this.transloco.translate(translationPathPlan);

        this.snackBar.open(message, null, {
          panelClass: 'danger-background',
          duration: 5000
        });     
      }),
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
