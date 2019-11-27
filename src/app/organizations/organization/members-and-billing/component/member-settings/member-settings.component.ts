import { Component, Input, OnInit } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { TranslocoService } from '@ngneat/transloco';
import { Store } from '@ngxs/store';
import { BaseComponent } from '@shared/components/base/base.component';
import { ConfirmDialogComponent } from '@shared/components/confirm-dialog/confirm-dialog.component';
import { RemoveOrganizationMember } from '@store/organizations/organizations.actions';
import { of } from 'rxjs';
import { catchError, filter, first, switchMap, takeUntil, tap } from 'rxjs/operators';
import { PublicUserData } from '../../../../../../../shared/types/user';

@Component({
  selector: 'app-member-settings',
  templateUrl: './member-settings.component.html',
  styleUrls: ['./member-settings.component.scss']
})
export class MemberSettingsComponent extends BaseComponent implements OnInit {

  @Input() member: PublicUserData;

  constructor(private dialog: MatDialog,
              private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService) {
    super();
  }

  ngOnInit() {

  }

  changeRole() {
    //
  }

  remove() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveOrganizationMember(this.member.uid)).pipe(first()).toPromise()),
      tap(this.notifyMemberRemoved.bind(this)),
      tap(() => dialogRef.close()),
      catchError(err => this.handleRemovalError(err, dialogRef)),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    dialogRef.afterClosed().pipe(
      tap(() => sub.unsubscribe()),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  /**
   * TODO docs
   * @param error Error
   * @param dialogRef MatDialogRef<ConfirmDialogComponent>
   */
  private handleRemovalError(error: Error, dialogRef: MatDialogRef<ConfirmDialogComponent>) {
    const translation = this.transloco.translate('api.errors.unknown');

    dialogRef.componentInstance.isLoading = false;

    this.snackBar.open(translation, null, {
      duration: 3000
    });

    return of(error);
  }

  /**
   * TODO docs
   */
  private notifyMemberRemoved() {
    const translationPath = 'organizations.organization.members-and-billing.members.snackbars.memberRemoved';
    const translationParams = {name: this.member.displayName};
    const translation = this.transloco.translate(translationPath, translationParams);

    return this.snackBar.open(translation, null, {
      duration: 3000
    });
  }

}
