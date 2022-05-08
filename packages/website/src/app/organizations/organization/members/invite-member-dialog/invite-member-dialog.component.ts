import {Component, Inject} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {HttpErrorsService} from '@core/services/http-errors/http-errors.service';
import {TranslocoService} from '@ngneat/transloco';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {InviteOrganizationMember} from '@store/organizations/organizations.actions';
import {first, takeUntil, tap} from 'rxjs/operators';
import {UserRole} from '@pma/shared/types/user';
import {OrganizationsService} from '@core/services/organizations/organizations.service';

interface DialogData {
  organizationId: string;
}

@Component({
  selector: 'app-invite-member-dialog',
  templateUrl: './invite-member-dialog.component.html',
  styleUrls: ['./invite-member-dialog.component.scss']
})
export class InviteMemberDialogComponent extends BaseComponent {
  // For now only allow Editor role
  // availableRoles: UserRole[] = [UserRole.Editor, UserRole.Viewer];
  availableRoles: UserRole[] = [UserRole.Editor];

  form: FormGroup = new FormGroup({
    email: new FormControl(null, [Validators.required, Validators.email]),
    // role: new FormControl(null, [Validators.required, CustomValidators.in(this.availableRoles)])
  });

  isLoading = false;

  isGoogleAccount = true;
  isGoogleAccountOverrideAllowed = false;
  isGoogleAccountOverride = false;

  constructor(private store: Store,
              private transloco: TranslocoService,
              private snackBar: MatSnackBar,
              private organizationsService: OrganizationsService,
              private httpErrorsService: HttpErrorsService,
              private dialogRef: MatDialogRef<InviteMemberDialogComponent>,
              @Inject(MAT_DIALOG_DATA) private data: DialogData) {
    super();
  }

  async submit() {
    const email = this.form.get('email').value;
    const role = UserRole.Editor; // this.form.get('role').value;

    // Ensure the email is a Google account
    this.isLoading = true;
    const response = await this.organizationsService.isGoogleEmail(this.data.organizationId, email);
    // console.log('isGoogle:', email, response.isGoogle);

    if (!response.isGoogle && !this.isGoogleAccountOverride) {
      // Allow override
      this.isGoogleAccountOverrideAllowed = true;
      this.isGoogleAccountOverride = false;

      this.form.controls.email.setErrors({emailNotGoogle: true});
      this.isLoading = false;
    } else {
      this.store.dispatch(new InviteOrganizationMember(this.data.organizationId, email, role)).pipe(
        tap(this.handleInvitationSuccess.bind(this)),
        tap(() => this.isLoading = false),
        takeUntil(this.ngUnsubscribe)
      ).subscribe();
    }
  }

  changeIsOverride() {
    this.form.controls.email.setErrors(null);
  }

  private handleInvitationSuccess() {
    const translationPath = 'organizations.organization.members.dialogs.invite.response.success';
    const message = this.transloco.translate(translationPath, {
      receiver: this.form.get('email').value
    });

    this.snackBar.open(message, null, {
      duration: 5000
    });

    this.dialogRef.close();
  }

  close() {
    this.dialogRef.close();
  }
}
