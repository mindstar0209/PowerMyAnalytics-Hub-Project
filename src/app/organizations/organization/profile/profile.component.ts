import {Component, ViewChild} from '@angular/core';
import {FormControl, FormGroup, ValidationErrors, ValidatorFn, Validators} from '@angular/forms';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {distinctUntilChanged, filter, map, takeUntil, tap, catchError, switchMap, first} from 'rxjs/operators';
import {MatDialog} from '@angular/material/dialog';
import {BaseComponent} from '@shared/components/base/base.component';
import {PublicUserData, UserModel} from '@sharedRoot/types/user';
import {OrganizationModel} from '@sharedRoot/types/organization';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {CancelPlan, RemoveOrganizationMember} from '@store/organizations/organizations.actions';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent extends BaseComponent {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  translationPathRoot = 'organizations.organization.billing.';
  form: FormGroup;

  user: UserModel;
  userEmail = '';
  ownerEmail = '';
  organization: OrganizationModel;
  customerIdHyphenated = '';
  subscriptionIdHyphenated = '';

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
        this.customerIdHyphenated = this.hyphenate(this.organization.billing.customerId);
        this.subscriptionIdHyphenated = this.hyphenate(this.organization.billing.subscriptionId);

        // Get subscription owner email

        if (organization.usersData) {
          for (const userData of organization.usersData) {
            if (organization.users[userData.uid] === 'owner') {
              this.ownerEmail = userData.email;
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
        this.userEmail = user.email;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    // Form cancel subscription

    this.form = new FormGroup({
      email: new FormControl(null, {validators: [Validators.required] })
    },
    { validators: this.formCancelValidator.bind(this) });
  }

  hyphenate(id: string): string {
    let hyphenated = '';

    for (var i = 1; i <= id.length; i++) {
      hyphenated += id.charAt(i);
      if (i % 5 == 0) {
        hyphenated += '-';
      }
    }

    return hyphenated;
  }

  formCancelValidator: ValidatorFn = (control: FormGroup): ValidationErrors | null => {
    const fieldEmail = control.get('email');

    if (this.userEmail == '' || fieldEmail.value != this.userEmail) {
      return { error: 'Error' };
    }
    else {
      return null;
    }
  }

  cancelPlan(title: string, message: string = '') {
    // Remove member (when user is not an organization owner) or terminate hub (when user is an organization owner)

    let sub;
    let dialogRef;

    if (this.userEmail === this.ownerEmail && this.userEmail !== '') {
      dialogRef = this.dialog.open(ConfirmDialogComponent);
  
      sub = dialogRef.componentInstance.action.pipe(
        filter(Boolean),
        tap(() => dialogRef.componentInstance.isLoading = true),
        switchMap(() => this.store.dispatch(new RemoveOrganizationMember(this.user.uid))),
        tap(() => dialogRef.close()),
        catchError(this.handleError.bind(this)),
        tap(() => {
          // Success

          dialogRef.close();
          this.form.reset();

          // Notify user of change

          const translationPathPlan = this.translationPathRoot + 'userRemoved';
          const message = this.transloco.translate(translationPathPlan);

          this.snackBar.open(message, null, {
            panelClass: 'danger-background',
            duration: 5000
          });     
        }),
        takeUntil(this.ngUnsubscribe)
      ).subscribe();
    }
    else {
      dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

      sub = dialogRef.componentInstance.action.pipe(
        filter(Boolean),
        tap(() => dialogRef.componentInstance.isLoading = true),
        switchMap(() => this.store.dispatch(new CancelPlan())),
        tap(console.log),
        tap(() => dialogRef.close()),
        catchError(this.handleError.bind(this)),
        tap(() => {
          // Success

          dialogRef.close();
          this.form.reset();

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
    }

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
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
