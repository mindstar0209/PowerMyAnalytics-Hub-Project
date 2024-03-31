import {AfterViewInit, Component, OnInit, ViewChild} from '@angular/core';
import {
  ConnectorUsage,
  OrganizationAccountUsage,
  OrganizationModel,
  OrganizationModelConnection,
} from '@pma/shared/types/organization';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap, first} from 'rxjs/operators';
import {max, uniq} from 'lodash';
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
import {getAllAccountUsage, isUsageEqual} from '@pma/shared/utils/usage/usage';
import {GetUsageHistoric, RemoveUsage, SetAccountTimezone} from '@core/store/organizations/organizations.actions';
import {UserModel} from '@pma/shared/types/user';
import {connectorsGoogle} from '@pma/shared/utils/connectors/connectors';
import {GetAccountScopes} from '@core/store/providers/providers.actions';
import {ScopesDialogComponent} from '@shared/components/scopes-dialog/scopes-dialog.component';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {getTimezoneNames} from '@pma/shared/utils/date/date';
import {time} from 'console';
import {ProgressComponent} from 'src/app/components/progress/progress.component';

export interface OrganizationModelConnectionUsage extends OrganizationModelConnection {
  accountId: string;
  provider: string;
  isError: boolean;
  lastUsed: Date;
  connectors: string[];
  usageCount: number;
  usageDetail: ConnectorUsage[];
}

@Component({
  selector: 'app-sources',
  templateUrl: './sources.component.html',
  styleUrls: ['./sources.component.scss'],
})
export class SourcesComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(state => state.organizations.usageHistoric) usageHistoric$: Observable<any[]>;

  loaderDialog: MatDialogRef<ProgressComponent>;

  organizationId: string;
  isAdmin = false;

  // Connections with usage details
  connectionsWithUsage: OrganizationModelConnectionUsage[];
  isSourcesLoaded = false;
  isSortErrorsFirst = false;
  connectionsErrorCount = 0;

  // Historic usage
  isUsageHistoric = false;
  usageHistoricDate: Date;

  // Connections table
  @ViewChild(MatSort, {static: false}) sort;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'lastUsed', 'timezone', 'actions'];

  // Connections table filtering
  filterSearch = '';
  filterConnectorType = '';
  filterAccountId = '';
  filterStatus = 'connected';
  filterStatuses: any[] = [
    {name: '-- ALL --', value: ''},
    {name: 'Connected', value: 'connected'},
    {name: 'Disconnected', value: 'disconnected'},
  ];

  connectorsFiltered: ConnectorModel[] = [];
  connectorsProvider = {};

  // Account usage detail
  isShowingAccountDetail = false;
  accountId = '';
  accountConnector = '';
  accountUsageKey = '';
  account: OrganizationModelConnectionUsage;

  // Selected sub-accounts
  isAccountSelectionAllowed = false;
  usageSelected: any[] = [];

  // Account timezone selection
  timezones: string[] = [];
  timezonesFiltered: string[] = [];
  timezoneDefault = 'UTC';
  timezoneEditAccountId = '';
  timezoneSelected = '';

  // Account scopes
  scopesAccountId = '';

  // Support
  urlSupportAccounts =
    'https://support.powermyanalytics.com/portal/en/kb/articles/why-can-t-i-see-all-of-my-accounts-in-my-hub';

  constructor(
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
    private transloco: TranslocoService,
    private store: Store,
    private router: Router,
    private route: ActivatedRoute
  ) {
    super();
  }

  ngOnInit(): void {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      panelClass: 'custom-loading-dialog',
    });
    this.getData();
    this.onQueryParams();

    this.timezones = getTimezoneNames();
    this.timezonesFiltered = this.timezones;
    this.loaderDialog.close();
    // console.log('Timezones:', this.timezones);
  }

  toggleAccountDetail(accountInfo: string[]) {
    // [accountConnector, accountId, accountUsageKey]
    this.isShowingAccountDetail = accountInfo.length === 3;

    if (this.isShowingAccountDetail) {
      // Set account detail data
      this.accountConnector = accountInfo[0];
      this.accountId = accountInfo[1];
      this.accountUsageKey = accountInfo[2];

      this.account = this.connectionsWithUsage.find(c => c.accountId === this.accountId);
      // console.log('toggleAccountDetail:', this.account);
    }

    this.usageSelectionClear();
  }

  ngAfterViewInit(): void {
    // Initialize the datasource when the data is actually available, connecting sort and paginator
    if (!this.isSourcesLoaded) {
      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>([]);
    }

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;
  }

  private onQueryParams() {
    // Listen to changes in query params to handle link from banner notification or notification list
    this.route.queryParams
      .pipe(
        distinctUntilChanged(),
        filter(Boolean),
        tap((params: any) => {
          if (this.isSourcesLoaded) {
            if (params.notification) {
              // Highlight the specific account
              this.filterAccountId = params.accountId ? params.accountId : '';
              this.filterSearch = '';
              this.filterConnectorType = '';
              this.filterStatus = '';

              this.isShowingAccountDetail = false;
              this.updateDataSource();
              this.sortByInitial();

              // Optionally reconnect the account
              if (params.reconnect && params.reconnect === 'yes') {
                const account = this.connectionsWithUsage.find(c => c.accountId === this.filterAccountId);
                if (account) {
                  this.refreshToken(account.provider).catch(err => {
                    console.log('Error refreshToken: ', err);
                  });
                }
              }
            }

            // Handle direct link to account detail
            if (params.accountId) {
              this.accountId = params.accountId;
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  private getData() {
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.isAdmin = Boolean(user.isAdmin);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get provider for each connector for filtering
    this.connectors$
      .pipe(
        filter(state => state && state.isInitialized),
        map(state => state.collection),
        tap((connectors: ConnectorModel[]) => {
          // Get active connectors sorted alphabetically
          this.connectorsFiltered = connectors
            .filter(c => c.provider !== 'google' || connectorsGoogle.findIndex(g => g === c.type) > -1)
            .sort((a, b) => (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1));

          connectors.forEach(c => {
            this.connectorsProvider[c.type] = c.provider;
          });
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Account scopes
    this.providersState$
      .pipe(
        filter(state => state && state.isInitialized && Boolean(state.accountScopes)),
        map(state => state.accountScopes),
        tap((scopes: Dictionary<any>) => {
          this.scopesAccountId = '';

          this.dialog.open(ScopesDialogComponent, {
            panelClass: 'info-dialog',
            data: {
              title: 'scopes',
              scopesDictionary: this.sortAccountScopes(scopes),
            },
          });
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
          return isUsageEqual(prev, curr);
        }),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;

          // First get all account usage
          // const connectorUsage: ConnectorUsage[] = getAllAccountUsageOld(organization);
          const connectorUsage: ConnectorUsage[] = getAllAccountUsage(organization);
          this.connectionsErrorCount = 0;

          // Then get unique connection each with its usage detail
          this.connectionsWithUsage = Array.from(organization.connections.values()).map(c => {
            // Determine if any account is in error
            if (c.data.isTokenValid !== undefined && !c.data.isTokenValid) {
              this.connectionsErrorCount++;
            }

            // Get usage for the unique connection
            const usageDetail = connectorUsage.filter(u => u.accountId === c.id);

            return {
              ...c,
              accountId: c.id,
              provider: c.type,
              isError: c.data.isTokenValid !== undefined && !c.data.isTokenValid,
              lastUsed: max(usageDetail.map(conn => conn.lastUsed)),
              connectors: uniq(usageDetail.map(conn => conn.connector)),
              usageCount: usageDetail.length,
              usageDetail,
            } as OrganizationModelConnectionUsage;
          });

          // Sort connections by user displayName
          this.connectionsWithUsage.sort((a, b) => (a.data.displayName < b.data.displayName ? -1 : 1));

          // Remove connections for providers that no longer exist
          this.connectionsWithUsage = this.connectionsWithUsage.filter(c => c.provider !== 'activecampaign');

          this.updateDataSource();
          this.sortByInitial();
        })
      )
      .subscribe();

    this.usageHistoric$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((connectorUsageHistoric: any[]) => {
          // console.log('Usage historic raw:', connectorUsageHistoric);
          this.connectionsWithUsage = [];

          // Get unique connections
          const connetionsUnqiue = uniq(connectorUsageHistoric.map(u => u.accountId));

          // Get unique connection each with its usage detail
          this.connectionsWithUsage = connetionsUnqiue.map(accountId => {
            // Get usage for the unique connection
            const usageDetail = connectorUsageHistoric.filter(u => u.accountId === accountId);
            const usageDetailFirst = usageDetail[0];

            return {
              accountId,
              data: {
                displayName: usageDetailFirst.account.displayName,
                email: usageDetailFirst.account.email,
                photoURL: usageDetailFirst.account.photoURL,
                timezone: usageDetailFirst.account.timezone,
              },
              provider: usageDetailFirst.connector,
              isError: false,
              lastUsed: max(usageDetail.map(conn => conn.lastUsed)),
              connectors: uniq(usageDetail.map(conn => conn.connector)),
              usageCount: usageDetail.length,
              usageDetail,
            } as any;
          });
          // console.log('Usage historic prepared:', this.connectionsWithUsageHistoric);

          this.connectionsWithUsage.sort((a, b) => (a.data.displayName < b.data.displayName ? -1 : 1));
          this.updateDataSource();
          this.sortByInitial();
        })
      )
      .subscribe();
  }

  getHistoricUsage() {
    // Get historic usage on the selected date
    this.store.dispatch(new GetUsageHistoric(this.organizationId, this.usageHistoricDate));
    this.isSourcesLoaded = false;
    this.isUsageHistoric = true;
  }

  updateDataSource() {
    // Filter on connector and search string
    const filterSearchClean = this.filterSearch.toLowerCase();
    // console.log('Filters connector:', this.filterConnectorType);
    // console.log('Filter status:', this.filterStatus);
    // console.log('Filter account:', this.filterAccountId);
    // console.log('Filter search:', filterSearchClean);

    if (
      this.filterConnectorType === '' &&
      this.filterStatus === '' &&
      this.filterAccountId === '' &&
      filterSearchClean === ''
    ) {
      // No filters to apply
      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>(this.connectionsWithUsage);
    } else {
      // Apply filters
      const connectionsFiltered = [];

      if (this.filterAccountId !== '') {
        // Apply accountId filter to show only a specific account
        const connection = this.connectionsWithUsage.find(c => c.accountId === this.filterAccountId);
        if (connection) {
          connectionsFiltered.push(connection);
        }
      } else {
        this.connectionsWithUsage.forEach(connection => {
          // console.log('Filter connection:', connection.id);

          // Apply status filter
          if (
            (this.filterStatus === 'connected' && connection.isError) ||
            (this.filterStatus === 'disconnected' && !connection.isError)
          ) {
            return;
          }

          // Apply connector and search filters
          if (connection.usageDetail.length === 0) {
            // There is no usage for this connection so match on connector provider and user data
            // console.log('Filter connection:', connection.id, 'no subaccounts');

            if (
              (this.filterConnectorType === '' ||
                connection.type === this.connectorsProvider[this.filterConnectorType]) &&
              (this.filterSearch === '' ||
                [connection?.provider, connection?.data?.displayName, connection?.data?.email || ''].some(s =>
                  s != undefined ? s.toLowerCase().indexOf(filterSearchClean) > -1 : false
                ))
            ) {
              connectionsFiltered.push(connection);
              // console.log('Filter connection:', connection.id, 'no subaccounts but main account matched (provider or user)');
            } else {
              // console.log('Filter connection:', connection.id, 'no subaccounts and main account DID NOT match (provider or user)');
            }
          } else {
            // There is usage for this connection so match on subaccount name/connector and user data
            // console.log('Filter connection:', connection.id, 'subaccounts');

            const usageDetailFiltered = connection.usageDetail.filter(
              u =>
                (this.filterConnectorType === '' || u.connector === this.filterConnectorType) &&
                (this.filterSearch === '' ||
                  [
                    connection.provider,
                    connection.data.displayName,
                    connection.data.email || '',
                    u.usageName || '',
                  ].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1))
            );

            if (usageDetailFiltered.length === 0) {
              // console.log('Filter connection:', connection.id, 'subaccounts but none matched');
            } else {
              // console.log('Filter connection:', connection.id, 'subaccounts matched', usageDetailFiltered.length);
              connectionsFiltered.push({
                ...connection,
                lastUsed: max(usageDetailFiltered.map(conn => conn.lastUsed)),
                connectors: uniq(usageDetailFiltered.map(conn => conn.connector)),
                usageCount: usageDetailFiltered.length,
                usageDetail: usageDetailFiltered,
              });
            }
          }
        });
      }

      // console.log('Connections filtered:', connectionsFiltered);
      this.dataSource = new MatTableDataSource<OrganizationModelConnectionUsage>(connectionsFiltered);
    }

    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;

    // The data is available
    this.isSourcesLoaded = true;
  }

  sortBy(column: string) {
    setTimeout(() => {
      // Avoid error ExpressionChangedAfterItHasBeefsortingDataAccessor nCheckedError
      if (this.sort) {
        // Sort control doesn't exist when showing account-detail
        this.sort.active = column;
        this.sort.direction = 'asc';
        this.sort.sortChange.emit();
      }
    }, 100);
  }

  sortByInitial() {
    // Optionally sort on connections with errors, otherwise sort by connections (user displayName)
    let sortColumn = 'connections';

    if (this.connectionsErrorCount > 0 && this.isSortErrorsFirst) {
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

  clearFilters() {
    this.filterSearch = '';
    this.filterAccountId = '';
    this.filterConnectorType = '';
    this.filterStatus = '';

    if (this.isUsageHistoric) {
      // Switch to current usage
      this.isUsageHistoric = false;
      this.connectionsWithUsage = this.connectionsWithUsage;
    }

    this.updateDataSource();
    this.sortByInitial();
  }

  async refreshToken(providerType: string) {
    return this.router.navigate(['organizations', this.organizationId, 'providers'], {
      queryParams: {
        provider: providerType,
      },
    });
  }

  async addAccount() {
    await this.router.navigate(['organizations', this.organizationId, 'providers']);
  }

  async removeAccount(account: OrganizationModelConnection, title: string, message: string = '') {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});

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

  isTimezoneNote(account: OrganizationModelConnectionUsage): boolean {
    if (account.provider === 'pinterest' || account.provider === 'pinterestv5' || account.provider === 'facebook') {
      return true;
    }

    if (account.connectors.indexOf('google_youtube') !== -1) {
      return true;
    }

    return false;
  }

  getTimezoneNotes(account: any): string {
    // Some providers have a fixed timezone
    if (account.provider === 'pinterest' || account.provider === 'pinterestv5') {
      return '* Fixed at midnight UTC';
    }

    if (account.provider === 'facebook') {
      return '* Fixed at midnight Pacific time';
    }

    // Some connectors have a fixed timezeone
    if (account.connectors.indexOf('google_youtube') !== -1) {
      return '* YouTube: midnight Pacific time';
    }
  }

  editTimezone(account: any) {
    this.timezoneEditAccountId = account.id;
    this.timezoneSelected = account.data.timezone || this.timezoneDefault;
    // console.log('editTimezone:', this.timezoneEditAccountId, this.timezoneSelected, Intl.DateTimeFormat().resolvedOptions().timeZone);
  }

  selectLocalTimezone(account: any) {
    const timezoneLocal = Intl.DateTimeFormat().resolvedOptions().timeZone;
    // console.log('Timezone local:', timezoneLocal, this.timezones.includes(timezoneLocal));

    if (this.timezones.includes(timezoneLocal)) {
      this.timezoneSelected = timezoneLocal;
      this.setTimezone(account);
    }
  }

  editTimezoneCancel() {
    this.timezoneEditAccountId = '';
  }

  timeZoneOnKey(search: string) {
    this.timezonesFiltered = this.timezones.filter(t => t.toLowerCase().startsWith(search));
  }

  setTimezone(account: any) {
    // console.log('setTimezone:', this.timezoneEditAccountId, this.timezoneSelected);
    this.store
      .dispatch(new SetAccountTimezone(this.timezoneEditAccountId, this.timezoneSelected))
      .pipe(
        tap(() => {
          account.data.timezone = this.timezoneSelected;
          this.timezoneEditAccountId = '';

          const message = this.transloco.translate('organizations.organization.sources.timezoneUpdated');
          this.snackBar.open(message, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        takeUntil(this.ngUnsubscribe)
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

  getAccountScopes(account: any) {
    this.scopesAccountId = account.id;
    this.store.dispatch(new GetAccountScopes(this.organizationId, account.id));
  }

  sortAccountScopes(scopes: Dictionary<any>): Dictionary<any> {
    const sorted: Dictionary<any> = {};

    const keysSorted = Object.keys(scopes).sort((a, b) => (a.toLowerCase() > b.toLowerCase() ? 1 : -1));
    keysSorted.forEach(k => (sorted[k] = scopes[k]));

    return sorted;
  }

  toggleUsageSelectionMode() {
    this.isAccountSelectionAllowed = !this.isAccountSelectionAllowed;
    if (!this.isAccountSelectionAllowed) {
      this.usageSelectionClear();
    }
  }

  usageSelectionClear() {
    this.usageSelected = [];
  }

  selectUsageForAccount(accountUsageSelected: {accountId: string; usageSelected: any}) {
    // Set the usage selected for the specific account
    this.usageSelected = this.usageSelected.filter(u => u.accountId !== accountUsageSelected.accountId);
    this.usageSelected = this.usageSelected.concat(accountUsageSelected.usageSelected);
  }

  removeUsageSelected() {
    const title = this.transloco.translate('organizations.organization.usage.removeUsageConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});
    console.log('Remove usage:', this.usageSelected);

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveUsage(this.usageSelected))),
        catchError(() => of()),
        tap(() => {
          dialogRef.close();
          this.usageSelectionClear();

          const messageNotify = this.transloco.translate('organizations.organization.usage.removeUsageDone');
          this.snackBar.open(messageNotify, null, {
            duration: 3000,
          });
        }),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }
}
