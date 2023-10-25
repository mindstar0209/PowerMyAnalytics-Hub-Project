import {Component, EventEmitter, Input, Output, ViewEncapsulation} from '@angular/core';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {Store} from '@ngxs/store';
import {BaseComponent} from '@shared/components/base/base.component';
import {of} from 'rxjs';

@Component({
  selector: 'app-remove-account-button',
  templateUrl: './remove-account-button.component.html',
  styleUrls: ['./remove-account-button.component.scss'],
  encapsulation: ViewEncapsulation.None,
})
export class RemoveAccountButtonComponent extends BaseComponent {
  @Input() id: string;
  @Input() type: string;
  @Input() displayName: string;
  @Output() remove: EventEmitter<any> = new EventEmitter();

  constructor(
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService,
    private store: Store
  ) {
    super();
  }

  /**
   * TODO docs
   */
  private notifyAccountRemoved() {
    const translationPath = 'organizations.organization.providers.dialogs.provider.snackbars.accountRemoved';
    const translationParams = {name: this.displayName};
    const translation = this.transloco.translate(translationPath, translationParams);

    return this.snackBar.open(translation, null, {duration: 3000});
  }

  private handleAccountRemovalError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  async removeAccount(event: MouseEvent) {
    event.stopPropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveProviderAccount(this.id, this.type, this.displayName))),
        tap(() => this.notifyAccountRemoved()),
        tap(() => this.remove.emit()),
        tap(() => dialogRef.close()),
        catchError(this.handleAccountRemovalError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    dialogRef
      .afterClosed()
      .pipe(
        tap(() => sub.unsubscribe()),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
}
