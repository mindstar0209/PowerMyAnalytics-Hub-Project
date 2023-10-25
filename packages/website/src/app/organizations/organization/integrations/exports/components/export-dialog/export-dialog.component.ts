import {Component, Inject, OnDestroy, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {MatDialog, MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, startWith, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {ExportsStateModel} from '@core/store/exports/exports.state';
import {ConfirmDialogComponent} from 'src/app/shared/components/confirm-dialog/confirm-dialog.component';
import {TranslocoService} from '@ngneat/transloco';
import {ReportsStateModel} from '@core/store/reports/reports.state';
import {ExportDestinationAccount, ExportDestination, ExportModel} from '@pma/shared/types/exports';
import {ReportDefinitionModel, ReportGroupModel} from '@pma/shared/types/reports';
import {
  AddExport,
  GetDestinationConfig,
  InitializeDestinationConfig,
  UpdateExport,
} from '@core/store/exports/exports.actions';
import {ConnectorsProvidersService} from '@core/services/conntectors-providers/connectors-providers.service';
import {isEqual} from 'lodash';
import {
  schedulePeriods,
  scheduleWeekDays,
  scheduleMonthDays,
  scheduleHours,
  parseExportSchedule,
  buildExportSchedule,
  ExportScheduleParsed,
} from '@shared/utils/schedule';
import {ProvidersStateModel} from '@core/store/providers/providers.state';
import {ExportsService} from '@core/services/exports/exports.service';
import {Router} from '@angular/router';
import {ConnectorProviderModel} from '@pma/shared/types/connector-provider';

interface DialogData {
  exportEdit: ExportModel;
  destinationType: string;
}

interface ReportGroupWithCount extends ReportGroupModel {
  countInfo: string;
}

@Component({
  selector: 'app-export-dialog',
  templateUrl: './export-dialog.component.html',
  styleUrls: ['./export-dialog.component.scss'],
})
export class ExportDialogComponent extends BaseComponent implements OnInit, OnDestroy {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.connectorsProviders) providersState$: Observable<ProvidersStateModel>;
  @Select(state => state.exports) exports$: Observable<ExportsStateModel>;
  @Select(state => state.reports) reportsData$: Observable<ReportsStateModel>;
  destinations$: Observable<ExportDestination[]>;

  translationPathRoot = 'organizations.organization.integrations.exports.dialog.';

  // Organization
  organizationId: string;

  // Export to edit
  exportEdit: ExportModel;
  exportEditIsInitialized: boolean;
  form: FormGroup = new FormGroup({});
  configGroup: FormGroup = new FormGroup({}); // Export destination account config

  // Export destination types and accounts
  destinationType;
  destinationTypes: ExportDestination[] = [];
  destinationAccounts: ExportDestinationAccount[] = [];
  destinationAccountsFiltered: ExportDestinationAccount[] = [];

  // Reports and report groups
  reportGroups: ReportGroupWithCount[] = [];
  reports: ReportDefinitionModel[] = [];

  // Schedule
  schedulePeriods: any[];
  scheduleMonthDays: any[];
  scheduleWeekDays: any[];
  scheduleHours: any[];
  timezoneName = 'Timezone';

  constructor(
    @Inject(MAT_DIALOG_DATA) private data: DialogData,
    private dialogRef: MatDialogRef<ExportDialogComponent>,
    private router: Router,
    private store: Store,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    private transloco: TranslocoService,
    private providersService: ConnectorsProvidersService,
    private exportsService: ExportsService
  ) {
    super();

    this.exportEditIsInitialized = false;
    this.exportEdit = this.data.exportEdit;
    this.destinationType = this.data.destinationType;
    // console.log('Dialog data:', this.data);

    this.form = new FormGroup({
      destination: new FormGroup({
        destinationType: new FormControl(undefined, [Validators.required]),
        destinationAccount: new FormControl(undefined, [Validators.required]),
        destinationConfig: this.configGroup,
      }),
      report: new FormGroup({
        reportOrGroup: new FormControl(undefined, [Validators.required]),
        report: new FormControl(undefined, [Validators.required]),
      }),
      schedule: new FormGroup({
        schedulePeriod: new FormControl(undefined, [Validators.required]),
        schedulePeriodValue: new FormControl(undefined),
        schedulePeriodHour: new FormControl(undefined),
      }),
    });

    this.schedulePeriods = schedulePeriods;
    this.scheduleMonthDays = scheduleMonthDays;
    this.scheduleWeekDays = scheduleWeekDays;
    this.scheduleHours = scheduleHours;
    this.timezoneName = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  ngOnInit() {
    // Clear previous editing state
    this.store.dispatch(new InitializeDestinationConfig());

    // Get destinations
    this.destinations$ = this.exportsService.listDestinations().pipe(
      filter(Boolean),
      distinctUntilChanged(),
      tap((destinations: ExportDestination[]) => {
        this.destinationTypes = destinations;

        // Set destination type
        if (this.destinationType) {
          this.form.get('destination.destinationType').patchValue(this.destinationType, {emitEvent: true});
        }
      }),
      takeUntil(this.ngUnsubscribe)
    );

    this.destinations$.subscribe();

    // Get destination accounts
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged((prev: OrganizationModel, curr: OrganizationModel) => {
          // Compare connections
          const prevConnections: string[] = [];
          const currentConnections: string[] = [];

          prev.connections.forEach((connection, accountId) => {
            prevConnections.push(accountId);
          });

          curr.connections.forEach((connection, accountId) => {
            currentConnections.push(accountId);
          });

          const connectionsIsEqual =
            prev && prev.id === curr.id && isEqual(prevConnections.sort(), currentConnections.sort());
          // console.log('distinctUntilChanged connections:', connectionsIsEqual, prevConnections, currentConnections);
          return prev && prev.id === curr.id && connectionsIsEqual;
        }),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;

          // Set accounts
          this.destinationAccounts = [];

          organization.connections.forEach((connection, accountId) => {
            this.destinationAccounts.push({
              organizationId: organization.id,
              accountId,
              account: connection.data,
              provider: connection.type,
              createdAt: connection.createdAt,
            });
          });
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get report groups
    this.reportsData$
      .pipe(
        filter((state: ReportsStateModel) => state && state.isInitialized && state.isInitializedGroups),
        tap((state: ReportsStateModel) => {
          this.reports = [];
          this.reportGroups = [];
          const reportGroupCounts = {};

          // Get a count of reports in each group
          state.reports.map(report => {
            this.reports.push(Object.assign({}, report));

            if (!reportGroupCounts[report.groupId]) {
              reportGroupCounts[report.groupId] = 1;
            } else {
              reportGroupCounts[report.groupId]++;
            }
          });

          state.reportGroups.map(group => {
            if (reportGroupCounts[group.id]) {
              const groupWithReports = Object.assign({}, group) as ReportGroupWithCount;
              groupWithReports.countInfo = ' (' + reportGroupCounts[group.id].toString() + ' reports)';
              this.reportGroups.push(groupWithReports);
            }
          });

          // Sort reports and groups
          this.reports.sort((a, b) => (a.name.toLowerCase() > b.name.toLowerCase() ? 1 : -1));
          this.reportGroups.sort((a, b) => (a.groupName.toLowerCase() > b.groupName.toLowerCase() ? 1 : -1));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Edit the export
    if (this.exportEdit) {
      // When editing, patch the form state after the destination accounts and reports are loaded
      combineLatest([this.organization$, this.reportsData$, this.destinations$])
        .pipe(
          filter(([organization, reportState, destinations]) =>
            Boolean(
              organization &&
                reportState &&
                reportState.isInitialized &&
                reportState.isInitializedGroups &&
                destinations
            )
          ),
          tap(
            ([organization, reportState, destinations]: [
              OrganizationModel,
              ReportsStateModel,
              ExportDestination[]
            ]) => {
              // Patch form values except for destination config which will be patched later
              // console.log('Patch form, core');

              // Destination, get config
              this.form.get('destination.destinationType').patchValue(this.exportEdit.destination, {emitEvent: false});
              this.form
                .get('destination.destinationAccount')
                .patchValue(this.exportEdit.destinationAccount, {emitEvent: false});
              this.filterDestinationAccounts();
              this.store.dispatch(
                new GetDestinationConfig(
                  this.exportEdit.destination,
                  organization.id,
                  this.exportEdit.destinationAccount
                )
              );

              // Report
              this.form.get('report.reportOrGroup').patchValue(this.exportEdit.reportOrGroup);
              this.form.get('report.report').patchValue(this.exportEdit.report);

              // Schedule
              const scheduleParsed: ExportScheduleParsed = parseExportSchedule(this.exportEdit.schedule);
              this.form.get('schedule.schedulePeriod').patchValue(scheduleParsed.schedulePeriod);
              this.form.get('schedule.schedulePeriodHour').patchValue(scheduleParsed.scheduleHour);
              if (scheduleParsed.schedulePeriodValue) {
                this.form.get('schedule.schedulePeriodValue').patchValue(scheduleParsed.schedulePeriodValue);
              }
            }
          ),
          takeUntil(this.ngUnsubscribe)
        )
        .subscribe();
    }

    // Get destination accounts when destination provider changes
    this.form
      .get('destination.destinationType')
      .valueChanges.pipe(
        distinctUntilChanged(),
        tap(provider => {
          // Clear destination account config
          // console.log('Account provider changed:', provider);
          Object.keys(this.configGroup.controls).forEach(c => this.configGroup.removeControl(c));
          this.store.dispatch(new InitializeDestinationConfig());

          this.filterDestinationAccounts();
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get destination configuration when destination account changes
    this.form
      .get('destination.destinationAccount')
      .valueChanges.pipe(
        distinctUntilChanged(),
        tap(accountId => {
          // Clear destination account config
          // console.log('Account changed, get account config:', accountId);
          Object.keys(this.configGroup.controls).forEach(c => this.configGroup.removeControl(c));

          // Get destination account config
          if (accountId) {
            const destinationType = this.form.get('destination.destinationType').value;
            this.store.dispatch(new GetDestinationConfig(destinationType, this.organizationId, accountId));
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Set destination account config when editing
    this.exports$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        filter((exports: ExportsStateModel) => Boolean(exports.isInitialized && exports.destinationConfig)),
        tap((exports: ExportsStateModel) => {
          // Patch destination account config in form when editing
          if (this.exportEdit && !this.exportEditIsInitialized) {
            this.exportEditIsInitialized = true;
            // console.log('Patch form, destination account config:', this.exportEdit.destinationConfig, exports.destinationConfig);

            // Delay to allow form to initialize
            setTimeout(() => {
              this.configGroup.patchValue(this.exportEdit.destinationConfig);
            }, 500);
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }
  onDestinationAccountRemoved(accountId: string) {
    this.destinationAccounts = this.destinationAccounts.filter(d => d.accountId !== accountId);
    this.filterDestinationAccounts();
  }
  filterDestinationAccounts() {
    // Filter accounts on provider of selected destination type
    const type = this.form.get('destination.destinationType').value;
    const provider = this.destinationTypes.find(d => d.type === type).provider;

    // console.log('Destination accounts unfiltered:', this.destinationAccounts);
    this.destinationAccountsFiltered = this.destinationAccounts.filter(d => d.provider === provider);
    this.destinationAccountsFiltered.sort((a, b) =>
      a.account.displayName.toLowerCase() > b.account.displayName.toLowerCase() ? 1 : -1
    );
    // console.log('Destination accounts filtered:', provider, this.destinationAccountsFiltered);
  }

  addAccount() {
    const type = this.form.get('destination.destinationType').value;
    if (type) {
      // Clear destination account and its config
      this.form.get('destination.destinationAccount').reset();
      this.form.get('destination.destinationAccount').markAsPristine();
      this.store.dispatch(new InitializeDestinationConfig());

      // Show provider dialog
      const provider = this.destinationTypes.find(d => d.type === type).provider;
      console.log('Add account for provider:', provider);
      this.providersService.addAccount(provider);
    }
  }

  addReport() {
    this.dialogRef.close();
    this.router.navigate(['organizations', this.organizationId, 'integrations', 'explorer']);
  }

  isScheduleValid(): boolean {
    const schedulePeriod = this.form.get('schedule.schedulePeriod').value;
    const schedulePeriodValue = this.form.get('schedule.schedulePeriodValue').value;
    const schedulePeriodHour = this.form.get('schedule.schedulePeriodHour').value;

    if (!schedulePeriod) {
      return false;
    }

    if ((schedulePeriod === 'month' || schedulePeriod === 'week') && (!schedulePeriodValue || !schedulePeriodHour)) {
      return false;
    }

    if (schedulePeriod === 'day' && !schedulePeriodHour) {
      return false;
    }

    return true;
  }

  isConfigFormValid(): boolean {
    // The config form is not valid if it has no controls
    return Object.keys(this.configGroup.controls).length > 0;
  }

  isFormValid(): boolean {
    return this.form.valid && this.isScheduleValid();
  }

  findInvalidControlsRecursive(formToInvestigate: FormGroup): string[] {
    const invalidControls: string[] = [];

    const recursiveFunc = (form: FormGroup) => {
      Object.keys(form.controls).forEach(field => {
        const control = form.get(field);

        if (control.invalid) {
          invalidControls.push(field);
        }

        if (control instanceof FormGroup) {
          recursiveFunc(control);
        }
      });
    };

    recursiveFunc(formToInvestigate);
    return invalidControls;
  }

  submit() {
    // Test validity
    const invalidControls = this.findInvalidControlsRecursive(this.form);
    // console.log('Form validity:', this.form.valid, this.configGroup.valid, invalidControls);

    // Define schedule
    const schedulePeriod = this.form.get('schedule.schedulePeriod').value;
    const schedulePeriodValue = this.form.get('schedule.schedulePeriodValue').value;
    const schedulePeriodHour = this.form.get('schedule.schedulePeriodHour').value;
    const schedule = buildExportSchedule(schedulePeriod, schedulePeriodValue, schedulePeriodHour);

    // Reset error status if the error was due to a deleted report or destination
    let status = this.exportEdit ? this.exportEdit.status : 'active';
    let statusMessage = this.exportEdit ? this.exportEdit.statusMessage : '';

    if (status === 'error' && this.exportEdit.statusMessage.toLowerCase().indexOf('deleted') > -1) {
      status = 'active';
      statusMessage = '';
    }

    const type = this.form.get('destination.destinationType').value;
    const provider = this.destinationTypes.find(d => d.type === type).provider;

    const theExport: Partial<ExportModel> = {
      destination: type,
      destinationProvider: provider,
      destinationAccount: this.form.get('destination.destinationAccount').value,
      destinationConfig: this.configGroup.value,
      reportOrGroup: this.form.get('report.reportOrGroup').value,
      report: this.form.get('report.report').value,
      schedule,
      timezone: this.timezoneName,
      status,
      statusMessage,
      isRunning: false,
    };

    // Add or update export
    console.log('Export add/update:', theExport);
    const confirmTitle = this.transloco.translate(
      this.translationPathRoot + (this.exportEdit ? 'exportUpdateConfirm' : 'exportAddConfirm')
    );
    const confirmMessage = '';

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title: confirmTitle, content: confirmMessage}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => {
          if (this.exportEdit) {
            return this.store.dispatch(new UpdateExport(this.exportEdit.id, theExport));
          } else {
            return this.store.dispatch(new AddExport(this.organizationId, theExport));
          }
        }),
        tap(() => {
          const messageNotify = this.transloco.translate(
            this.translationPathRoot + (this.exportEdit ? 'exportUpdated' : 'exportAdded')
          );
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => {
          dialogRef.close();
          this.dialogRef.close();
        }),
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

  close() {
    return this.dialogRef.close();
  }

  ngOnDestroy() {
    super.ngOnDestroy();
  }
}
