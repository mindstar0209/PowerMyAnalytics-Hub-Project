import {AfterViewInit, Component, EventEmitter, Input, OnInit, Output, ViewChild} from '@angular/core';
import {MatSort} from '@angular/material/sort';
import {MatTableDataSource} from '@angular/material/table';
import {ConnectorProvider} from '@pma/shared/types/connector-provider';
import {OrganizationModelConnection} from '@pma/shared/types/organization';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {OpenConnectorInLookerStudio, RemoveProviderAccount} from '@store/providers/providers.actions';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {ConnectorsStateModel} from '@store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {Router} from '@angular/router';

@Component({
  selector: 'app-provider-accounts',
  templateUrl: './provider-accounts.component.html',
  styleUrls: ['./provider-accounts.component.scss'],
})
export class ProviderAccountsComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  relevantConnectors$: Observable<ConnectorModel[]>;

  @ViewChild(MatSort, {static: false}) sort;
  @Input() provider: ConnectorProvider;

  dataSource: MatTableDataSource<OrganizationModelConnection>;
  // displayedColumns: string[] = ['connections', 'createdAt', 'actions'];
  displayedColumns: string[] = ['connections', 'integrations', 'actions'];

  isAccountError = false;
  supportsGoogleAnalytics = false;
  @Output() addAccount: EventEmitter<any> = new EventEmitter();

  constructor(
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService,
    private router: Router,
    private dialogRef: MatDialogRef<ProviderAccountsComponent>,
    private store: Store
  ) {
    super();
  }

  @Input()
  set connections(value: OrganizationModelConnection[]) {
    // Check for account errors
    for (const connection of value) {
      if (connection.data.isTokenValid !== undefined && !connection.data.isTokenValid) {
        this.isAccountError = true;
        break;
      }
    }

    this.dataSource = new MatTableDataSource<OrganizationModelConnection>(value);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;
  }

  ngOnInit(): void {
    this.relevantConnectors$ = this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      map((state: ConnectorsStateModel) => state.collection.filter(c => c.provider === this.provider.type)),
      tap((connectors: ConnectorModel[]) => {
        this.supportsGoogleAnalytics = Boolean(connectors.find(c => c.integrations.googleAnalytics));
      }),
      takeUntil(this.ngUnsubscribe)
    );
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;

    setTimeout(() => {
      // Avoid error ExpressionChangedAfterItHasBeenCheckedError
      // Sort on accounts with errors, otherwise sort alphabetically on displayName
      if (this.isAccountError) {
        this.sort.active = 'actions';
      } else {
        this.sort.active = 'connections';
      }

      this.sort.direction = 'asc';
      this.sort.sortChange.emit();
    }, 100);
  }

  async refreshToken() {
    this.addAccount.emit();
  }

  async removeAccount(account: OrganizationModelConnection) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent);

    const sub = dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() =>
          this.store.dispatch(new RemoveProviderAccount(account.id, account.type, account.data.displayName))
        ),
        tap(() => this.notifyAccountRemoved(account)),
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

  openLookerStudio(connector: ConnectorModel) {
    this.store.dispatch(new OpenConnectorInLookerStudio(connector));
  }

  navigateToNewGAImport(account: OrganizationModelConnection) {
    const organizationId = this.store.selectSnapshot(store => store.organizations.selectedId);
    this.dialogRef.close();
    return this.router.navigate(['organizations', organizationId, 'integrations', 'google-analytics'], {
      queryParams: {
        'new-import': '',
        accountId: account.id,
        type: account.type,
      },
    });
  }

  /**
   * TODO docs
   * @param connection PublicOrganizationConnectionData
   * @param sortHeaderId string
   */
  private getSortingDataAccessor(connection: OrganizationModelConnection, sortHeaderId: string) {
    switch (sortHeaderId) {
      case 'connections':
        return connection.data.displayName;
      case 'actions':
        return connection.data.isTokenValid !== undefined && !connection.data.isTokenValid ? 'a' : 'z';
      default:
        return connection[sortHeaderId];
    }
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
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }
}
