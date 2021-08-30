import {AfterViewInit, Component, OnInit, ViewChild} from '@angular/core';
import {ConnectorUsage, OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {isEqual, uniq, max, cloneDeep} from 'lodash';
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
import {ConnectorModel} from '../../../../../../shared/types/connector/connector.model';
import {ActivatedRoute, Router} from '@angular/router';

export interface OrganizationModelConnectionUsage extends OrganizationModelConnection {
  accountId: string;
  provider: string;
  isError: boolean;
  connectors: string[];
  usageCount: number;
  usageDetail: ConnectorUsage[];
}

@Component({
  selector: 'app-sources',
  templateUrl: './sources.component.html',
  styleUrls: ['./sources.component.scss']
})
export class SourcesComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;

  organizationId: string;

  // Connections with usage details
  connectionsWithUsage: OrganizationModelConnectionUsage[];
  isSourcesLoaded = false;
  isAccountError = false;

  // Connections table
  @ViewChild(MatSort, {static: false}) sort;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'lastUsed', 'empty', 'actions'];

  // Connections table filtering
  filterSearch = '';
  filterConnectorType = '';
  connectorsGoogle = ['google_ads', 'google_mybusiness', 'google_analytics', 'google_searchconsole', 'google_youtube'];
  connectorsFiltered: ConnectorModel[] = [];
  connectorsProvider = {};

  // Account usage detail
  isShowingAccountDetail = false;
  accountId = '';
  accountUsageKey = '';
  account: OrganizationModelConnectionUsage;

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private store: Store,
              private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit(): void {
    this.getData();
    this.onQueryParams();
  }

  toggleAccountDetail(accountInfo: string[]) { // [accountId, accountUsageKey]
    this.isShowingAccountDetail = accountInfo.length === 2;

    if (this.isShowingAccountDetail) {
      // Set account detail data
      this.accountId = accountInfo[0];
      this.accountUsageKey = accountInfo[1];

      this.account = this.connectionsWithUsage.find(c => c.accountId === this.accountId);
      // console.log('toggleAccountDetail:', this.account);
    }
  }

  ngAfterViewInit(): void {
    // Initialize the datasource until the data is actually available, connecting sort and paginator
    if (!this.isSourcesLoaded) {
      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>([]);
    }

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;
  }

  private onQueryParams() {
    // Listen to changes in query params to handle banner notification
    this.route.queryParams.pipe(
      distinctUntilChanged(),
      filter(Boolean),
      tap((params: any) => {
        if (this.isSourcesLoaded) {
          // Handle link from banner notification
          if (params.notification) {
            // Clear filters and sort so that accounts with errors are at the top of the list
            this.filterSearch = '';
            this.filterConnectorType = '';
            this.isShowingAccountDetail = false;

            this.updateDataSource();
            this.sortByInitial();
          }

          // Handle direct link to account detail
          if (params.accountId) {
            this.accountId = params.accountId;
          }
        }
      }),
      takeUntil((this.ngUnsubscribe))
    ).subscribe();
  }

  private getData() {
    // Get provider for each connector for filtering
    this.connectors$.pipe(
      filter(state => state && state.isInitialized),
      map(state => state.collection),
      tap((connectors: ConnectorModel[]) => {
        // Get active connectors sorted alphabetically
        this.connectorsFiltered = connectors
          .filter(c => c.provider !== 'google' || this.connectorsGoogle.findIndex(g => g === c.type) > -1)
          .sort((a, b) => a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1);

        connectors.forEach(c => {
          this.connectorsProvider[c.type] = c.provider;
        });
      }),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();

    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
        // Compare connections (because not all connections have usage)
        const prevConnections: string[] = [];
        const currentConnections: string[] = [];

        // Compare connection usage keys, ignoring usage dates
        const prevUsage: string[] = [];
        const currUsage: string[] = [];

        prev.connections.forEach((connection, accountId) => {
          prevConnections.push(accountId);

          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {
              prevUsage.push([accountId, connector, k].join(','));
            });
          });
        });

        curr.connections.forEach((connection, accountId) => {
          currentConnections.push(accountId);

          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {
              currUsage.push([accountId, connector, k].join(','));
            });
          });
        });

        const connectionsIsEqual = prev && prev.id === curr.id && isEqual(prevConnections.sort(), currentConnections.sort());
        const connectionUsageIsEqual = prev && prev.id === curr.id && isEqual(prevUsage.sort(), currUsage.sort());
        // console.log('distinctUntilChanged connections:', connectionsIsEqual, prevConnections, currentConnections);
        // console.log('distinctUntilChanged usage:', connectionUsageIsEqual, prevUsage, currUsage);

        return (prev && prev.id === curr.id) && connectionsIsEqual && connectionUsageIsEqual;
      }),
      tap((organization: OrganizationModel) => {
        // Get account usage
        this.organizationId = organization.id;
        const connectorUsage: ConnectorUsage[] = [];

        organization.connections.forEach((connection, accountId) => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {

              // Handle bad usage keys for now
              let usageName = null;
              if (connection.usageNames && connector in connection.usageNames) {
                // console.log('Usage name type:', typeof(connection.usageNames[connector][k]));

                if (typeof(connection.usageNames[connector][k]) === 'string') {
                  usageName = connection.usageNames[connector][k];
                } else {
                  usageName = Object.keys(connection.usageNames[connector])[0];
                }
              }

              connectorUsage.push({
                organizationId: organization.id,
                accountId,
                account: connection.data,
                provider: connection.type,
                connector: connector === 'google_search_console' ? 'google_searchconsole' : connector,
                lastUsed: new Date(date),
                usageKey: k,
                usageName
                // usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
              });
            });
          });
        });
        // console.log('Account usage:', connectorUsage);

        // Get connections with usage detail
        this.connectionsWithUsage = Array.from(organization.connections.values()).map(c => {
          // Determine if any account is in error
          if (c.data.isTokenValid !== undefined && !c.data.isTokenValid) {
            this.isAccountError = true;
          }

          // Get usage for the connection
          const usageDetail = connectorUsage.filter(u => u.accountId === c.id);

          return {
            ...c,
            accountId: c.id,
            provider: c.type,
            isError: c.data.isTokenValid !== undefined && !c.data.isTokenValid,
            lastUsed: max(usageDetail.map(conn => conn.lastUsed)),
            connectors: uniq(usageDetail.map(conn => conn.connector)),
            usageCount: usageDetail.length,
            usageDetail
          } as OrganizationModelConnectionUsage;
        });
        // console.log('Account usage detail:', this.connectionsWithUsage);
        // console.log('Account usage test:', this.connectionsWithUsage.filter(c => c.usageCount == 0));
        // console.log('Account usage test:', this.connectionsWithUsage.filter(c => c.id == 'activecampaign-europeanspermbank'));

        // Sort connections natively by user displayName
        this.connectionsWithUsage.sort((a, b) => a.data.displayName < b.data.displayName ? -1 : 1);

        // What is wrong with this ?!
        this.connectionsWithUsage = this.connectionsWithUsage.filter(c => c.id !== 'activecampaign-europeanspermbank');

        this.updateDataSource();
        this.sortByInitial();
      })
    ).subscribe();
  }

  updateDataSource() {
    // Filter on connector and search string
    const filterSearchClean = this.filterSearch.toLowerCase();
    // console.log('Filters connector:', this.filterConnectorType);
    // console.log('Filter search:', filterSearchClean);

    if (this.filterConnectorType === '' && filterSearchClean === '') {
      // No filters to apply
      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>(this.connectionsWithUsage);
    } else {
      // Apply filters
      const connectionsFiltered = [];

      this.connectionsWithUsage.forEach(connection => {
        // console.log('Filter connection:', connection.id);

        if (connection.usageDetail.length === 0) {
          // There is no usage for this connection so match on connector provider and user data
          // console.log('Filter connection:', connection.id, 'no subaccounts');

          if (
            (this.filterConnectorType === '' || connection.type === this.connectorsProvider[this.filterConnectorType]) &&
            (this.filterSearch === '' || [connection.provider, connection.data.displayName, connection.data.email || ''].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1))) {
            connectionsFiltered.push(connection);
            // console.log('Filter connection:', connection.id, 'no subaccounts but main account matched (provider or user)');
          } else {
            // console.log('Filter connection:', connection.id, 'no subaccounts and main account DID NOT match (provider or user)');
          }
        } else {
          // There is usage for this connection so match on subaccount name/connector and user data
          // console.log('Filter connection:', connection.id, 'subaccounts');

          const usageDetailFiltered = connection.usageDetail.filter(u =>
            (this.filterConnectorType === '' || u.connector === this.filterConnectorType) &&
            (this.filterSearch === '' || [connection.provider, connection.data.displayName, connection.data.email || '', u.usageName || ''].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1)));

          if (usageDetailFiltered.length === 0) {
            // console.log('Filter connection:', connection.id, 'subaccounts but none matched');
          } else {
            // console.log('Filter connection:', connection.id, 'subaccounts matched', usageDetailFiltered.length);
            connectionsFiltered.push({
              ...connection,
              lastUsed: max(usageDetailFiltered.map(conn => conn.lastUsed)),
              connectors: uniq(usageDetailFiltered.map(conn => conn.connector)),
              usageCount: usageDetailFiltered.length,
              usageDetail: usageDetailFiltered
            });
          }
        }
      });

      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>(connectionsFiltered);
    }

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;

    // The data is available
    this.isSourcesLoaded = true;
  }

  sortBy(column: string) {
    setTimeout(() => { // Avoid error ExpressionChangedAfterItHasBeefsortingDataAccessor nCheckedError
      this.sort.active = column;
      this.sort.direction = 'asc';
      this.sort.sortChange.emit();
    }, 100);
  }

  sortByInitial() {
    // Initially sort on connections with errors, otherwise sort by connections (user displayName)
    let sortColumn = 'connections';
    if (this.isAccountError) {
      sortColumn = 'actions';
    }

    this.sortBy(sortColumn);
  }

  private getSortingDataAccessor(connection: OrganizationModelConnectionUsage, sortHeaderId: string) {
    switch (sortHeaderId) {
      case 'connections':
        return connection.data.displayName;
      case 'actions':
        return connection.isError ? 'a' : 'z';
      default:
        return connection[sortHeaderId];
    }
  }

  async refreshToken(providerType: string) {
    this.router.navigate(['organizations', this.organizationId, 'providers'], {
      queryParams: {
        provider: providerType
      }
    });
  }

  async addAccount() {
    await this.router.navigate(['organizations', this.organizationId, 'providers']);
  }

  async removeAccount(account: OrganizationModelConnection, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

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
