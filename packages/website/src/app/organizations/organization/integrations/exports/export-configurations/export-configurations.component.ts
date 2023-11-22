import {AfterViewInit, Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {TranslocoService} from '@ngneat/transloco';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {distinctUntilChanged, filter, takeUntil, tap, map, switchMap, catchError} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {ActivatedRoute, Router} from '@angular/router';
import {MatTableDataSource} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatDialog} from '@angular/material/dialog';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {UserModel} from '@pma/shared/types/user';
import {ExportsStateModel} from '@core/store/exports/exports.state';
import {ExportModel} from '@pma/shared/types/exports';
import {ExportDialogComponent} from '../components/export-dialog/export-dialog.component';
import {ReportsStateModel} from '@core/store/reports/reports.state';
import {RemoveExport, UpdateExportStatus, RunExportTask} from '@core/store/exports/exports.actions';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ExportScheduleParsed, parseExportSchedule} from '@shared/utils/schedule';
import {ExportsService} from '../../../../../core/services/exports/exports.service';

@Component({
  selector: 'app-export-configuration',
  templateUrl: './export-configurations.component.html',
  styleUrls: ['./export-configurations.component.scss'],
})
export class ExportConfigurationsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(state => state.exports) exportsData$: Observable<ExportsStateModel>;
  @Select(state => state.reports) reportsData$: Observable<ReportsStateModel>;

  translationPathRoot = 'organizations.organization.integrations.exports.';

  // Organization and user
  organizationId;
  isPlanEnterprise = false;
  user: UserModel;
  userIsOwner = false;

  // Exports
  exports: ExportModel[] = [];
  exportsFiltered: ExportModel[] = [];
  destinationType = 'all';

  // Exports table
  @ViewChild(MatSort, {static: false}) sort;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  dataSource: MatTableDataSource<ExportModel>;
  displayedColumns: string[] = [
    'destination',
    'destinationConfig',
    'report',
    'schedule',
    'status',
    'createdAt',
    'actions',
  ];

  // Filters
  filterSearch = '';
  filterType = '';

  constructor(
    private store: Store,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private transloco: TranslocoService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private exportsService: ExportsService
  ) {
    super();
  }

  ngOnInit() {
    // Get destination type from route
    this.activatedRoute.paramMap
      .pipe(
        tap(params => {
          if (params.has('id')) {
            this.destinationType = params.get('id');
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    const urlPieces = this.router.url.split('/');
    this.destinationType = urlPieces[urlPieces.length - 1];

    // Get current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get organization info
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((a: OrganizationModel, b: OrganizationModel) => a.id === b.id),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.isPlanEnterprise = organization.billing.planCode.indexOf('ENT') > -1;

          if (this.user && this.user.uid in organization.users) {
            if (organization.users[this.user.uid] === 'owner') {
              this.userIsOwner = true;
            }
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get exports, adding friendly data (report name, account name, etc)
    combineLatest([this.exportsData$, this.organization$, this.reportsData$])
      .pipe(
        filter(([exportState, organization, reportState]) =>
          Boolean(exportState && organization && exportState.isInitialized && reportState && reportState.isInitialized)
        ),
        distinctUntilChanged(),
        tap(([exportState, organization, reportState]: [ExportsStateModel, OrganizationModel, ReportsStateModel]) => {
          // console.log('Exports state:', exportState);
          // console.log('Reports state:', reportState);

          // Get organization account names
          const accounts: any = [];
          organization.connections.forEach((connection, accountId) => {
            accounts.push({
              accountId,
              accountName: connection.data.displayName,
              accountEmail: connection.data.email,
            });
          });

          // Prepare exports list
          this.exports = [];
          exportState.exports.map(e => {
            const exportFriendly = Object.assign({}, e);

            // Set destination account name
            exportFriendly.destinationAccountName = '';
            const account = accounts.find(a => a.accountId === e.destinationAccount);
            if (account) {
              exportFriendly.destinationAccountName = account.accountName;
              exportFriendly.destinationAccountEmail = account.accountEmail;
            }

            // Set destination config
            exportFriendly.destinationConfigFriendly = this.parseDestinationConfig(exportFriendly.destinationConfig);

            // Set report or group name
            exportFriendly.reportName = '';
            if (exportFriendly.reportOrGroup === 'group') {
              const group = reportState.reportGroups.find(r => r.id === exportFriendly.report);
              if (group) {
                exportFriendly.reportName = group.groupName;
              }
            } else {
              const report = reportState.reports.find(r => r.id === exportFriendly.report);
              if (report) {
                exportFriendly.reportName = report.name;
              }
            }

            // Set schedule
            const scheduleParsed: ExportScheduleParsed = parseExportSchedule(exportFriendly.schedule);
            exportFriendly.scheduleFriendly = scheduleParsed.scheduleFriendly;

            // Set status
            exportFriendly.statusName = readableName(exportFriendly.status);
            if (exportFriendly.status === 'error') {
              exportFriendly.statusName += ' See logs for details';
            }

            this.exports.push(exportFriendly);
          });

          this.filterExports();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  parseDestinationConfig(destinationConfig: any): string {
    // Create readable configuration string
    let configFriendly = '';

    Object.keys(destinationConfig)
      .sort((a, b) => (a > b ? 1 : -1))
      .forEach((key, index) => {
        configFriendly += readableName(key) + ' = ' + destinationConfig[key];
        if (index < Object.keys(destinationConfig).length - 1) {
          configFriendly += '\n';
        }
      });

    return configFriendly;
  }

  filterExports() {
    // Filter by destination type
    this.exportsFiltered = this.exports.filter(
      e => this.destinationType === 'all' || e.destination === this.destinationType
    );
    // console.log('Destination type:', this.destinationType);

    // Filter on search string
    if (this.filterSearch !== '') {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.exportsFiltered = this.exportsFiltered.filter(e =>
        [e.reportName, e.destinationAccountName].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1)
      );
    }

    // Build table datasource
    this.dataSource = new MatTableDataSource(this.exportsFiltered);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
    // console.log('Datasource:', this.dataSource, this.dataSource.sort);

    // Sort, assigning the sort control after a delay and the DOM is rendered
    this.sortBy('destination');
  }

  sortBy(column: string) {
    // Assign the sort control after a delay and the DOM is rendered
    setTimeout(() => {
      this.dataSource.sort = this.sort;

      this.sort.active = column;
      this.sort.direction = 'asc';
      this.sort.sortChange.emit();
    }, 100);
  }

  private getSortingDataAccessor() {
    return (data: ExportModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'id':
          return data.id;
        case 'report':
          return data.reportName;
        case 'destination':
          return data.destinationAccountName;
        case 'destinationConfig':
          return data.destinationConfigFriendly;
        case 'schedule':
          return data.scheduleFriendly;
        case 'status':
          return data.statusName;
        case 'createdAt':
          return data.createdAt;
        case 'updatedAt':
          return data.updatedAt;
        default:
          return data[sortHeaderId];
      }
    };
  }

  exportEdit(exportEdit?: ExportModel) {
    const dialogRef = this.dialog.open(ExportDialogComponent, {
      data: {exportEdit, destinationType: this.destinationType},
      panelClass: ['export-dialog', 'main-dialog'],
      autoFocus: false,
    });

    dialogRef
      .afterClosed()
      .pipe(
        tap(() => this.router.navigate([])),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  exportPause(e: ExportModel) {
    const title = this.transloco.translate(this.translationPathRoot + 'exportPauseConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});
    // if (e.isRunning === true) {
    //   this.exportsService.updateExportRunningFlag(e.id, false).catch(err => {
    //     console.log('Error updating export running flag:', err);
    //   });
    // }
    console.log('Export is running:', e.isRunning, 'e.id: ', e.id);
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new UpdateExportStatus(e.id, 'paused'))),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'exportPauseDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe(() => {
        // Check property value and set it to false
        if (e.isRunning) {
          this.exportsService.updateExportRunningFlag(e.id, false).catch(err => {
            console.log('Error updating export running flag:', err);
          });
        }
      });
  }

  exportResume(e: ExportModel) {
    const title = this.transloco.translate(this.translationPathRoot + 'exportResumeConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new UpdateExportStatus(e.id, 'active'))),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'exportResumeDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  exportDelete(e: ExportModel) {
    const title = this.transloco.translate(this.translationPathRoot + 'exportDeleteConfirm');
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});

    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveExport(e.id))),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'exportDeleteDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  exportTaskRun(e: ExportModel) {
    return this.store
      .dispatch(new RunExportTask(e.id))
      .pipe(tap(this.handleSuccess.bind(this)), takeUntil(this.ngUnsubscribe))
      .subscribe();
  }

  private handleSuccess() {
    const messageNotify = this.transloco.translate(this.translationPathRoot + 'exportTaskRunning');
    this.snackBar.open(messageNotify, null, {duration: 3000});
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }
}
