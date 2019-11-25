import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { HttpErrorsService } from '@core/services/http-errors/http-errors.service';
import { TranslocoService } from '@ngneat/transloco';
import { Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { CustomValidators } from '@shared/utils/custom-validators';
import { InviteOrganizationMember } from '@store/organizations/organizations.actions';
import { of } from 'rxjs';
import { catchError, takeUntil, tap } from 'rxjs/operators';
import { UserRole } from '../../../../../../../shared/interfaces/user.interface';

@Component({
  selector: 'app-invite-member-dialog',
  templateUrl: './invite-member-dialog.component.html',
  styleUrls: ['./invite-member-dialog.component.scss']
})
export class InviteMemberDialogComponent extends BaseComponent {

  /**
   * TODO docs
   */
  availableRoles: UserRole[] = [UserRole.Editor, UserRole.Viewer];

  /**
   * TODO docs
   */
  form: FormGroup = new FormGroup({
    email: new FormControl(null, [Validators.required, Validators.email]),
    role: new FormControl(null, [Validators.required, CustomValidators.in(this.availableRoles)])
  });

  /**
   * TODO docs
   */
  isLoading = false;

  constructor(private store: Store,
              private transloco: TranslocoService,
              private snackBar: MatSnackBar,
              private httpErrorsService: HttpErrorsService,
              private dialogRef: MatDialogRef<InviteMemberDialogComponent>) {
    super();
  }

  /**
   * TODO docs
   */
  submit() {
    const email = this.form.get('email').value;
    const role = this.form.get('role').value;

    this.isLoading = true;

    this.store.dispatch(new InviteOrganizationMember(email, role)).pipe(
      tap(this.handleInvitationSuccess.bind(this)),
      catchError(this.handleInvitationError.bind(this)),
      tap(() => console.log(2)),
      tap(() => this.isLoading = false),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  /**
   * TODO docs
   */
  private handleInvitationSuccess() {
    const translationPath = 'organizations.organization.members-and-billing.dialogs.invite.response.success';
    const message = this.transloco.translate(translationPath, {
      receiver: this.form.get('email').value
    });

    this.snackBar.open(message, null, {
      duration: 5000
    });

    this.dialogRef.close();
  }

  /**
   * TODO docs
   * @param error HttpErrorResponse
   */
  private handleInvitationError(error: HttpErrorResponse) {
    const message = this.httpErrorsService.translateError(error);

    this.snackBar.open(message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(error);
  }
}
