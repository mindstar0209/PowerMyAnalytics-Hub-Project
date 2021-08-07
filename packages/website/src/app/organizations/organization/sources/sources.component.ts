import {AfterViewInit, Component, OnInit, ViewChild} from '@angular/core';
import {ConnectorUsage, OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {isEqual, uniq, max} from 'lodash';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ProvidersStateModel} from '@core/store/providers/providers.state';
import {BaseComponent} from '@shared/components/base/base.component';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {MatTableDataSource} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';

interface OrganizationModelConnectionUsage extends OrganizationModelConnection {
  provider: string;
  connectors: string[];
  usageDetail: ConnectorUsage[];
  usageCount: number;
}

@Component({
  selector: 'app-sources',
  templateUrl: './sources.component.html',
  styleUrls: ['./sources.component.scss']
})
export class SourcesComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connectorsProviders) providers$: Observable<ProvidersStateModel>;

  isSourcesLoaded = false;

  @ViewChild(MatSort, {static: false}) sort;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'lastUsed', 'empty', 'actions'];

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private store: Store) {
    super();
  }

  ngOnInit(): void {
    /*
    this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      tap(state => {
        console.log('Connectors:', state.entities);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.providers$.pipe(
      filter(state => state && state.isInitialized),
      tap(state => {
        console.log('Providers:', state.entities);
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
    */

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
        // Compare only connection usage keys, ignoring usage dates
        const prevUsage: string[] = [];
        const currUsage: string[] = [];

        prev.connections.forEach((connection, accountId) => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {
              prevUsage.push([accountId, connector, k].join(','));
            });
          });
        });

        curr.connections.forEach((connection, accountId) => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {
              currUsage.push([accountId, connector, k].join(','));
            });
          });
        });

        const orgIsEqual = prev && prev.id === curr.id && isEqual(prevUsage.sort(), currUsage.sort());
        // console.log('distinctUntilChanged usage:', orgIsEqual); //prevUsage, currUsage);
        return orgIsEqual;
      }),
      tap((organization: OrganizationModel) => {
        // Get account usage
        const connectorUsage: ConnectorUsage[] = [];

        organization.connections.forEach((connection, accountId) => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {

              connectorUsage.push({
                organizationId: organization.id,
                accountId,
                account: connection.data,
                provider: connection.type,
                connector: connector === 'google_search_console' ? 'google_searchconsole' : connector,
                lastUsed: new Date(date),
                usageKey: k,
                usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
              });
            });
          });
        });
        // console.log('Account usage:', connectorUsage);

        // Get all connections with usage detail
        let connectionsWithUsage: OrganizationModelConnectionUsage[] = Array.from(organization.connections.values()).map(c => {
          const usageDetail = connectorUsage.filter(u => u.accountId === c.id);

          return {
            ...c,
            provider: c.type,
            lastUsed: max(usageDetail.map(conn => conn.lastUsed)),
            connectors: uniq(usageDetail.map(conn => conn.connector)),
            usageCount: usageDetail.length,
            usageDetail
          } as OrganizationModelConnectionUsage;
        });
        // console.log('Account usage detail:', connectionsWithUsage);
        console.log('Account usage test:', connectionsWithUsage.filter(c => c.data.email === 'ecomiq@gmail.com'));
        // console.log('Account usage test:', connectionsWithUsage.filter(c => c.id == 'activecampaign-europeanspermbank'));

        connectionsWithUsage = connectionsWithUsage.filter(c => c.id !== 'activecampaign-europeanspermbank'); // What is wrong with this ?!

        // Set table datasource
        this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>(connectionsWithUsage);
        this.dataSource.paginator = this.paginator;
        this.dataSource.sort = this.sort;
        this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;

        this.isSourcesLoaded = true;

        // Sort table after delay
        this.sortBy('connections');
      })
    ).subscribe();
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
    this.sortBy('connections');
  }

  sortBy(column: string) {
    setTimeout(() => { // Avoid error ExpressionChangedAfterItHasBeenCheckedError
      this.sort.active = column;
      this.sort.direction = 'asc';
      this.sort.sortChange.emit();
    }, 100);
  }

  async refreshToken() {
    // this.addAccount.emit();
  }

  async removeAccount(account: OrganizationModelConnection) {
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

  private getSortingDataAccessor(connection: OrganizationModelConnection, sortHeaderId: string) {
    return sortHeaderId === 'connections'
      ? connection.data.displayName
      : connection[sortHeaderId];
  }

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
