import {AfterViewInit, Component, EventEmitter, Input, OnInit, Output, ViewChild} from '@angular/core';
import {MatSort} from '@angular/material/sort';
import {MatTableDataSource} from '@angular/material/table';
import {ConnectorUsage, OrganizationModel, OrganizationModelConnection} from '@pma/shared/types/organization';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {RemoveProviderAccount} from '@store/providers/providers.actions';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {TranslocoService} from '@ngneat/transloco';
import {BaseComponent} from '@shared/components/base/base.component';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {Router} from '@angular/router';
//import {AccountDialogComponent} from '@shared/components/account-dialog/account-dialog.component';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {isEqual, uniq, omit, pick} from 'lodash';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';

interface OrganizationModelConnectionUsage extends OrganizationModelConnection {
  connectors: string[];
  usageDetail: ConnectorUsage[];
  usageCount: number;
};

@Component({
  selector: 'app-sources',
  templateUrl: './sources.component.html',
  styleUrls: ['./sources.component.scss']
})
export class SourcesComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;

  @ViewChild(MatSort, {static: false}) sort;
  dataSource: MatTableDataSource<OrganizationModelConnection>;
  displayedColumns: string[] = ['connections', 'lastUsed', 'counts', 'actions'];

  constructor(private dialog: MatDialog,
              private snackBar: MatSnackBar,
              private transloco: TranslocoService,
              private router: Router,
              private store: Store) {
    super();
  }

  ngOnInit(): void {
    this.organization$.pipe(
      filter(Boolean),
      distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
        // Compare only connection usage keys, ignoring usage dates
        let prevUsage: string[] = [];
        let currUsage: string[] = [];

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
        // Build account usage
        const connectorUsage: ConnectorUsage[] = [];

        organization.connections.forEach((connection, accountId) => {
          Object.entries(connection.usage).forEach(([connector, usage]) => {
            Object.entries(usage).forEach(([k, date]) => {

              connectorUsage.push({
                organizationId: organization.id,
                accountId,
                account: connection.data,
                provider: connection.type,
                connector,
                lastUsed: new Date(date),
                usageKey: k,
                usageName: connection.usageNames && connector in connection.usageNames ? connection.usageNames[connector][k] : null
              });
            });
          });
        });
        // console.log('Account usage:', connectorUsage);

        // Add usage detail to each connection
        const connectionsWithUsage: OrganizationModelConnectionUsage[] = Array.from(organization.connections.values()).map(c => {
          const usageDetail = connectorUsage.filter(u => u.accountId === c.id);
          
          return {
            ...c,
            ...usageDetail[0],
            connectors: uniq(usageDetail.map(c => c.connector)),
            usageCount: (usageDetail.length > 1) ? usageDetail.length : 0,
            usageDetail: (usageDetail.length > 1) ? usageDetail : []
          } as OrganizationModelConnectionUsage;
        });
        // console.log('Account usage detail:', connectionsWithUsage);
        console.log('Account usage test:', connectionsWithUsage.filter(c => c.data.displayName === 'Morgan Jones'));
    
        // Set table datasource
        this.dataSource = new MatTableDataSource<OrganizationModelConnection>(connectionsWithUsage);
        this.dataSource.sort = this.sort;
        this.dataSource.sortingDataAccessor = this.getSortingDataAccessor;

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
    //this.addAccount.emit();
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

  addSubAccounts(account: OrganizationModelConnection) {
    /*
    const dialogData = {
      provider: account.type,
      accountId: account.id
    };

    console.log('Dialog data:', dialogData);

    const dialogRef = this.dialog.open(AccountDialogComponent, {
      panelClass: ['account-dialog', 'main-dialog'],
      data: dialogData
    });

    dialogRef.afterClosed().pipe(
      tap(() => this.router.navigate([])),
      takeUntil(this.ngUnsubscribe)
    ).subscribe();
    */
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
