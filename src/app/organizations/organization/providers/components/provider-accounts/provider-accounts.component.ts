import {AfterViewInit, Component, Input, ViewChild} from '@angular/core';
import {MatSort} from '@angular/material/sort';
import {MatTableDataSource} from '@angular/material/table';
import {ConnectorProvider} from '../../../../../../../shared/types/connector-provider';
import {OrganizationModelConnection} from '../../../../../../../shared/types/organization';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, filter, switchMap, takeUntil, tap} from 'rxjs/operators';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {BaseComponent} from '@shared/components/base/base.component';
import {Store} from '@ngxs/store';
import {HttpErrorResponse} from '@angular/common/http';
import {of} from 'rxjs';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss']
})
export class ProviderAccountsComponent extends BaseComponent implements AfterViewInit {

  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'createdAt', 'actions'];

  @ViewChild(MatSort, {static: false}) sort;
  @Input() provider: ConnectorProvider;

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private store: Store) {
    super();
  }

  @Input()
  set connections(value: OrganizationModelConnection[]) {
    this.dataSource = new MatTableDataSource<OrganizationModelConnection>(value);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
  }

  /**
   * TODO docs
   * @param connection PublicOrganizationConnectionData
   * @param sortHeaderId string
   */
  private getSortingDataAccessor(connection: OrganizationModelConnection, sortHeaderId: string) {
    return sortHeaderId === 'connections'
      ? connection.data.displayName
      : connection[sortHeaderId];
  }


  async removeAccount(account: OrganizationModelConnection) {
    const organizationId = this.store.snapshot().organizations.selectedId;
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action.pipe(
      filter(Boolean),
      tap(() => dialogRef.componentInstance.isLoading = true),
      switchMap(() => this.store.dispatch(new RemoveProviderAccount(account.id))),
      tap(() => this.notifyAccountRemoved(account)),
      tap(() => dialogRef.close()),
      catchError(this.handleAccountRemovalError.bind(this)),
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
   */
  private notifyAccountRemoved(account: OrganizationModelConnection) {
    const translationPath = 'organizations.organization.providers.dialogs.provider.snackbars.accountRemoved';
    const translationParams = {name: account.data.displayName};
    const translation = this.transloco.translate(translationPath, translationParams);

    return this.snackBar.open(translation, null, {duration: 3000});
  }

  private handleAccountRemovalError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'danger-background',
      duration: 5000
    });

    return of(e);
  }
}
