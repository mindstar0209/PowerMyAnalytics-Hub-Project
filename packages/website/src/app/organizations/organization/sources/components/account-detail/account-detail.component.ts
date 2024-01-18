import {Component, EventEmitter, Input, OnInit, Output} from '@angular/core';
import {ActivatedRoute, Router} from '@angular/router';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {Observable, of} from 'rxjs';
import {catchError, filter, switchMap, takeUntil, tap, map} from 'rxjs/operators';
import {OrganizationsState} from '@core/store/organizations/organizations.state';
import {ConnectorUsage, OrganizationModel} from '@pma/shared/types/organization';
import {OrganizationModelConnectionUsage} from '../../sources.component';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {UpdateAccountUsageActive, RemoveAccountUsage} from '@store/providers/providers.actions';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {BaseComponent} from '@shared/components/base/base.component';
import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {EntityLogModel} from '@pma/shared/types/logs';
import {ResetLogs, StreamLogs} from '@core/store/logs/logs.actions';
import {LogsStateModel} from '@core/store/logs/logs.state';
import {UsageHistoryDialogComponent} from '@shared/components/usage-history-dialog/usage-history-dialog.component';
import {GetBackfillHistory, GetConnectorReportTypes} from '@core/store/connectors/connectors.actions';
import {connectorsNotBackfillable} from '@pma/shared/utils/connectors/connectors';
import {UserModel} from '@pma/shared/types/user';

@Component({
  selector: 'app-account-detail',
  templateUrl: './account-detail.component.html',
  styleUrls: ['./account-detail.component.scss'],
})
export class AccountDetailComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.connectors.backfillReportTypes) backfillReportTypes$: Observable<string[]>;
  @Select(state => state.logs) logs$: Observable<LogsStateModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;

  @Input() organizationId: string;
  @Input() account: OrganizationModelConnectionUsage;
  @Input() accountConnector: string;
  @Input() accountUsageKey: string;
  @Input() accountTimezone: string;
  @Output() toggleAccountDetail = new EventEmitter<string[]>();

  // Backfill either single sub-account or all used sub-accounts
  isMainAccount = true;
  backfillTarget = 'main';
  backfillAllKey = 'allUsage';
  backfillReportTypes: string[] = [];
  backfillReportTypesSelected: string[] = [];

  // Logs
  isLogsAvailable = false;
  logsFiltered: EntityLogModel[] = [];
  logTypes = [
    'account.usageUpdated',
    'account.accountConnected',
    'account.tokenRefreshed',
    'tokenRefreshFailed',
    'taskError',
  ]; // Exclue organization added/removed

  connectorUsage: ConnectorUsage;

  isAdmin = false;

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
    this.connectorUsage = this.account.usageDetail.find(
      u => u.connector === this.accountConnector && u.usageKey === this.accountUsageKey
    );
    // console.log('Detail usage:', this.account.usageDetail, this.accountConnector, this.accountUsageKey, this.connectorUsage, this.connectorUsage.usageName);

    // When this is NOT the "Main Account" then provide backfill target options
    if (this.connectorUsage.usageName) {
      this.isMainAccount = false;
      this.backfillTarget = 'main';
    }

    // Stream logs for the account
    const entityPath = 'accounts/' + this.account.id;
    this.store.dispatch(new StreamLogs(entityPath));

    this.logs$
      .pipe(
        filter((state: LogsStateModel) => state && state.isInitialized),
        tap((state: LogsStateModel) => {
          this.logsFiltered = state.collection.filter(l => this.logTypes.indexOf(l.type) !== -1);
          // console.log('Logs:', this.logsFiltered);
          this.isLogsAvailable = true;

          // Stop streaming logs
          this.store.dispatch(new ResetLogs());
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get connector report types to backingfill specific types (tables)
    this.store.dispatch(new GetConnectorReportTypes(this.accountConnector));

    this.backfillReportTypes$
      .pipe(
        filter(Boolean),
        filter((reportTypes: []) => reportTypes.length > 0),
        tap((reportTypes: string[]) => {
          this.backfillReportTypes = Array.from(reportTypes).sort((a, b) => (a > b ? 1 : -1));
          // console.log('Backfill report types:', this.backfillReportTypes);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    this.user$
      .pipe(
        filter(Boolean),
        map((user: UserModel) => Boolean(user.isAdmin)),
        tap(isAdmin => (this.isAdmin = isAdmin))
      )
      .subscribe();
  }

  async removeUsage(usage: ConnectorUsage, title: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    const sub = dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() =>
          this.store.dispatch(
            new RemoveAccountUsage(
              this.organizationId,
              usage.accountId,
              usage.connector,
              usage.usageKey,
              usage.usageName
            )
          )
        ),
        tap(() => this.notifyUsageRemoved(usage)),
        tap(() => dialogRef.close()),
        catchError(this.handleUsageRemovalError.bind(this)),
        tap(() => {
          dialogRef.close();
          // Go back to sources
          this.toggleAccountDetail.emit(['']);
        }),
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

  async updateUsageActive(usage: ConnectorUsage, isActive: boolean, title: string) {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    const sub = dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() =>
          this.store.dispatch(
            new UpdateAccountUsageActive(
              this.organizationId,
              usage.accountId,
              usage.connector,
              usage.usageKey,
              usage.usageName,
              isActive
            )
          )
        ),
        tap(() => this.notifyUsageActive(usage, isActive)),
        tap(() => dialogRef.close()),
        catchError(this.handleUsageRemovalError.bind(this)),
        tap(() => {
          dialogRef.close();
          this.connectorUsage.usageIsActive = isActive;
        }),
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

  private getSortingDataAccessor() {
    return (data: ConnectorUsage, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'account':
          return data.account.displayName;
        default:
          return data[sortHeaderId];
      }
    };
  }

  private notifyUsageRemoved(usage: ConnectorUsage) {
    const translationPath = 'organizations.organization.accountDetail.successfullyRemoved';
    const translation = this.transloco.translate(translationPath, usage);

    return this.snackBar.open(translation, null, {duration: 3000});
  }

  private notifyUsageActive(usage: ConnectorUsage, isActive: boolean) {
    const translationPath =
      'organizations.organization.accountDetail.' + (isActive ? 'successfullyUnBlocked' : 'successfullyBlocked');
    const translation = this.transloco.translate(translationPath, usage);

    return this.snackBar.open(translation, null, {duration: 3000});
  }

  private handleUsageRemovalError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  async backfillHistory(usage: ConnectorUsage) {
    // Stream all logs for entity
    console.log('Backfill history for:', usage);
    this.store.dispatch(new GetBackfillHistory(usage.accountId, usage.connector, usage.usageKey));

    // Open Dialog
    this.dialog.open(UsageHistoryDialogComponent, {
      panelClass: ['main-dialog', 'usage-history-dialog'],
      data: {accountTimezone: this.accountTimezone},
    });
  }

  canBackfillAccount(usage: ConnectorUsage): boolean {
    if (connectorsNotBackfillable.includes(usage.connector)) {
      return false;
    }
    return true;
  }

  unselectBackfillReportTypes() {
    this.backfillReportTypesSelected = [];
  }
  copyToClipboardOrganizationAccountAndSubAccountIDs(connectorUsage: ConnectorUsage) {
    const accountAndSubAccountIDs = `Organization ID: ${this.organizationId},
    Account ID: ${connectorUsage.accountId},
    Sub-Account ID: ${connectorUsage.usageKey}.`;
    navigator.clipboard
      .writeText(accountAndSubAccountIDs)
      .then(r => {
        this.snackBar.open('Copied to clipboard', null, {duration: 3000});
      })
      .catch(e => {
        this.snackBar.open('Failed to copy to clipboard', null, {duration: 3000});
      });
  }
}
