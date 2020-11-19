import {Component, Input, OnInit, Output, EventEmitter} from '@angular/core';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {Store, Select} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {ChangeOrganizationMemberRole, RemoveOrganizationMember} from '@store/organizations/organizations.actions';
import {Observable, of} from 'rxjs';
import {catchError, filter, switchMap, takeUntil, tap, distinctUntilChanged} from 'rxjs/operators';
import {PublicUserData, UserModel, UserRole} from '../../../../../../shared/types/user';
import {OrganizationModel} from '../../../../../../shared/types/organization';

@Component({
  selector: 'app-member-settings',
  templateUrl: './member-settings.component.html',
  styleUrls: ['./member-settings.component.scss']
})
export class MemberSettingsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @Input() member: PublicUserData;
  @Input() organization: OrganizationModel;
  @Output() setBillingUsers = new EventEmitter<PublicUserData>();

  user: UserModel;

  constructor(private dialog: MatDialog,
              private store: Store,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService) {
    super();
  }

  ngOnInit() {
    // Get current user

    this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((user: UserModel) => {
        this.user = user;
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
  }

  changeRole() {
    // Make the given member the new 'owner' and change the role of the current user to 'editor'

    this.store.dispatch(new ChangeOrganizationMemberRole(this.member.uid, UserRole.Owner));
    this.store.dispatch(new ChangeOrganizationMemberRole(this.user.uid, UserRole.Editor));

    // Make the new 'owner' a billing contact

    const user = this.organization.usersData.find(u => u.uid === this.member.uid);
    if (user) {
      this.setBillingUsers.emit(user);
    }
  }

  remove() {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveOrganizationMember(this.member.uid))),
      tap(this.notifyMemberRemoved.bind(this)),
      tap(() => dialogRef.close()),
      catchError(err => this.handleRemovalError(err, dialogRef)),
      tap(() => dialogRef.close()),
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

    this.snackBar.open(translation, null, {duration: 3000});

    return of(error);
  }

  /**
   * TODO docs
   */
  private notifyMemberRemoved() {
    const translationPath = 'organizations.organization.members.snackbars.memberRemoved';
    const translationParams = {name: this.member.displayName};
    const translation = this.transloco.translate(translationPath, translationParams);

    return this.snackBar.open(translation, null, {
      duration: 3000
    });
  }

}
