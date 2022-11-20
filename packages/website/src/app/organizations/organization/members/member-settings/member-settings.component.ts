import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {ChangeOrganizationMemberRole, RemoveOrganizationMember} from '@store/organizations/organizations.actions';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {PublicUserData, UserModel, UserRole} from '@pma/shared/types/user';
import {OrganizationModel} from '@pma/shared/types/organization';

@Component({
  selector: 'app-member-settings',
  templateUrl: './member-settings.component.html',
  styleUrls: ['./member-settings.component.scss'],
})
export class MemberSettingsComponent extends BaseComponent implements OnInit {
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @Input() member: PublicUserData;
  @Input() organization: OrganizationModel;
  @Output() setBillingUsers = new EventEmitter<PublicUserData>();

  user: UserModel;
  isAdmin = false;

  constructor(
    private dialog: MatDialog,
    private store: Store,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService
  ) {
    super();
  }

  ngOnInit() {
    // Get current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;
          this.isAdmin = Boolean(user.isAdmin);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  changeRole() {
    // Change the role of the current owner to editor
    const owners = Object.entries(this.organization.users).filter(([_, role]) => role === UserRole.Owner);
    if (owners.length > 0) {
      this.store.dispatch(new ChangeOrganizationMemberRole(owners[0][0], UserRole.Editor, this.organization.id));
    }

    // Make the given member the new owner
    this.store.dispatch(new ChangeOrganizationMemberRole(this.member.uid, UserRole.Owner, this.organization.id));

    // Make the new owner a billing contact
    const user = this.organization.usersData.find(u => u.uid === this.member.uid);
    if (user) {
      this.setBillingUsers.emit(user);
    }
  }

  remove() {
    const title = this.transloco.translate('organizations.organization.members.settings.removeConfirmTitle');
    const message = this.transloco.translate('organizations.organization.members.settings.removeConfirmMessage', {
      name: this.member.displayName,
    });
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

    const sub = dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveOrganizationMember(this.member.uid, this.organization.id))),
        tap(() => {
          const translation = this.transloco.translate('organizations.organization.members.settings.removeDone', {
            name: this.member.displayName,
          });
          this.snackBar.open(translation, null, {
            duration: 3000,
          });
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }
}
