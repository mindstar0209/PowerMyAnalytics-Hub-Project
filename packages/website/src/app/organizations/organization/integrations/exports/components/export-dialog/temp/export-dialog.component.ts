import {Component, ElementRef, Inject, OnDestroy, OnInit, ViewChild} from '@angular/core';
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
import {TemplateStateModel} from '@pma/sheets/src/app/store/template/template.state';
import {SetTemplateApiDataConfigAction} from '@pma/sheets/src/app/store/template/template.actions';
import {SetConfigAction} from '@pma/sheets/src/app/store/report/report.actions';
import {EventEmitter, Input, Output} from '@angular/core';
import {ConfigItem} from '@pma/shared/types/connector';
import {ActivatedRoute} from '@angular/router';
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
  @Select(state => state.data.config) config$: Observable<any[]>;
  @Select(state => state.report.connector) connector$: Observable<string>;
  @Select(state => state.report.config) configValue$: Observable<any>;
  @Select(state => state.template) template$: Observable<any>;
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
  config: any[] = null;
  value: any = {};
  template: TemplateStateModel;

  // A single multiple-select control will have the ability to search and select/unselect all (for account selection)
  selectMultipleConfigName = '';
  selectMultipleOptionsAll = [];
  selectMultipleOptionsFiltered: Observable<any[]>;
  selectMultipleSelectedValues = [];
  selectMultipleControl = new FormControl();
  selectMultipleControlSearch = new FormControl();
  @ViewChild('search') selectMultipleSearchElement: ElementRef;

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
    // Set existing configuration value
    this.configValue$.subscribe((configValue: any) => {
      // console.log('Config value existing:', configValue);

      if (configValue !== null) {
        this.value = Object.assign({}, configValue); // Copy the read-only state object

        // console.log('selectMultipleConfigName:', this.selectMultipleConfigName);
        if (this.selectMultipleConfigName in this.value) {
          this.selectMultipleSelectedValues = this.value[this.selectMultipleConfigName];
          this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);
          // console.log('Set selected values on load:', this.selectMultipleSelectedValues);
        }
      } else {
        this.value = {};
        this.selectMultipleSelectedValues = [];
        this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);
      }
    });

    // Get configuration options for the connector
    this.config$.subscribe((config: any) => {
      this.config = config; // Added for template to allow null
      // console.log('Config:', this.config);

      if (config) {
        this.config = [];

        // The first multiple-select configuration item will have the ability to search and select/unselect all
        this.selectMultipleOptionsAll = [];
        this.selectMultipleConfigName = '';

        for (const row of config) {
          if (row.type === 'SELECT_SINGLE' || row.type === 'SELECT_MULTIPLE') {
            row.options.forEach(opt => {
              if (opt.value === '') {
                // Default option
                this.value[row.name] = opt.value;
              }

              // Identify the single multiple-select configuration item
              if (
                row.type === 'SELECT_MULTIPLE' &&
                (this.selectMultipleConfigName === '' || this.selectMultipleConfigName === row.name)
              ) {
                this.selectMultipleConfigName = row.name;
                this.selectMultipleOptionsAll.push(opt);
              }
            });
          }

          // Mutate config row to add additional properties
          const rowMutate = Object.assign({}, row);

          // Extract link from info text
          if (row.type === 'INFO' && row.displayName.indexOf('http') > -1) {
            rowMutate.url = this.extractUrl(row.displayName);
            rowMutate.displayName = row.displayName.replace(rowMutate.url, '');
          }

          this.config.push(rowMutate);
        }

        if (this.template && this.template.templateReportIndex > -1) {
          this.store.dispatch(new SetTemplateApiDataConfigAction(this.config));
          // console.log('Template set apiData config:', this.template.templateReportIndex);
        }
      }
    });

    // Handle multi-connector template
    this.template$.subscribe(template => {
      this.template = template;
    });

    // Handle searching for values in the single primary multi-select control
    this.selectMultipleOptionsFiltered = this.selectMultipleControlSearch.valueChanges.pipe(
      startWith<string>(''),
      map(name => this.getFilteredOptions(name))
    );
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
  extractUrl(message: string): string {
    // Extract link from message
    const alertUrlStart = message.indexOf('http');

    let alertUrlEnd = message.indexOf(' ', alertUrlStart + 1);
    if (alertUrlEnd === -1) {
      alertUrlEnd = message.length - 1;
    }

    const url = message.substr(alertUrlStart, alertUrlEnd - alertUrlStart + 1);
    return url;
  }

  getFilteredOptions(name: string): string[] {
    // Get filtered options for the single multi-select control
    const filterValue = name.toLowerCase();
    const filteredList = this.selectMultipleOptionsAll.filter(
      option => option.label.toLowerCase().indexOf(filterValue) > -1
    );
    // console.log('Filter:', filterValue, this.selectMultipleOptionsAll, filteredList);

    // Each time the search value changes and the 'selectMultipleOptionsFiltered' observable emits a new set of options, the
    // select control rebuilds itself with the new set of options. In order to retain the selection state of the control, it is
    // necessary to re-patch its state with the selected values
    this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);

    // Handle optional configuration item, excluding the item when no values are selected
    const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
    if (
      configItem &&
      configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
      this.selectMultipleSelectedValues.length === 0
    ) {
      delete this.value[this.selectMultipleConfigName];
    } else {
      this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
    }

    return filteredList;
  }

  selectionChange(event) {
    // Add or remove a selected option for the single multi-select control
    if (event.isUserInput) {
      this.selectMultipleSelectedValues = Array.from(this.selectMultipleSelectedValues);

      if (event.source.selected) {
        this.selectMultipleSelectedValues.push(event.source.value);
      } else {
        const index = this.selectMultipleSelectedValues.indexOf(event.source.value);
        this.selectMultipleSelectedValues.splice(index, 1);
      }

      // Handle optional configuration item, excluding the item when no values are selected
      const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
      if (
        configItem &&
        configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
        this.selectMultipleSelectedValues.length === 0
      ) {
        delete this.value[this.selectMultipleConfigName];
      } else {
        this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
        // console.log('Update selected values:', this.selectMultipleSelectedValues);
      }
    }
  }

  toggleAllSelectionPrimary() {
    // Select/unselect all for the primary multi-select control
    const selectedBefore = this.selectMultipleControl.value.filter(o => o !== ''); // Ignore blank value used for 'Select/Unselect All' option

    if (selectedBefore.length === 0) {
      this.selectMultipleSelectedValues = this.selectMultipleOptionsAll.map(o => o.value);
    } else {
      this.selectMultipleSelectedValues = [];
    }

    // console.log('toggleAllSelection:', this.selectMultipleControl.value, selectedBefore, this.selectMultipleSelectedValues);
    this.selectMultipleControl.patchValue(this.selectMultipleSelectedValues);

    // Handle optional configuration item, excluding the item when no values are selected
    const configItem = this.config.find(c => c.name === this.selectMultipleConfigName);
    if (
      configItem &&
      configItem.displayName.toLowerCase().indexOf('optional') !== -1 &&
      this.selectMultipleSelectedValues.length === 0
    ) {
      delete this.value[this.selectMultipleConfigName];
    } else {
      this.value[this.selectMultipleConfigName] = this.selectMultipleSelectedValues;
    }
  }

  toggleAllSelection(row: any) {
    // Select/unselect all for secondary multi-select control
    if (this.value[row.name] && this.value[row.name].filter(o => o !== '').length > 0) {
      // Ignore blank value used for 'Select/Unselect All' option
      // Handle optional configuration item, excluding the item when no values are selected
      if (row.displayName.toLowerCase().indexOf('optional') !== -1) {
        delete this.value[row.name];
      } else {
        this.value[row.name] = [];
      }
    } else {
      this.value[row.name] = row.options.map(o => o.value);
    }
  }

  openedChange(e) {
    // Clear search textbox for the single multi-select control when it opens
    this.selectMultipleControlSearch.patchValue('');

    // Focus on search textbox
    if (e === true) {
      this.selectMultipleSearchElement.nativeElement.focus();
    }
  }

  clearSearch(event) {
    event.stopPropagation();
    this.selectMultipleControlSearch.patchValue('');
  }

  getOptionLabel(options: any[], optionValue: string) {
    const option = options.find(o => o.value === optionValue);
    if (option) {
      return option.label;
    } else {
      return '';
    }
  }

  isValid() {
    if (!this.config) {
      return false;
    }

    let valid = true;

    // Handle either-or requirement. E.G. For GMB: "Select Accounts **OR** Individual Locations"
    let selectedCountRequired = 0; // Required number of config items (excluding optional ones)
    let selectedCount = 0;
    this.config.forEach(row => {
      if (row.type === 'INFO' && row.displayName.indexOf('**OR**') > -1) {
        selectedCountRequired = 1;
      }
    });

    this.config.forEach(row => {
      // Some configuration items are optional
      if (row.displayName.toLowerCase().indexOf('optional') === -1) {
        if (row.type === 'TEXTINPUT') {
          if (!(row.name in this.value)) {
            valid = false;
          }
        } else if (row.type === 'SELECT_SINGLE') {
          if (!(row.name in this.value)) {
            valid = false;
          } else {
            selectedCount++;
          }
        } else if (row.type === 'SELECT_MULTIPLE') {
          if (!(row.name in this.value) || this.value[row.name].length === 0) {
            valid = false;
          } else {
            selectedCount++;
          }
        }
      }
    });

    if (selectedCountRequired > 0) {
      // Enforce required number of selected config items
      // console.log('Selected count requirement:', selectedCountRequired, selectedCount);
      valid = false;
      if (selectedCount === selectedCountRequired) {
        valid = true;
      }
    }

    return valid;
  }

  setConfig() {
    // console.log('setConfig', this.value);
    this.store.dispatch(new SetConfigAction(this.value));
  }

  connectorImage(logoName: string) {
    return `https://hub.powermyanalytics.com/assets/images/providers/${logoName}.svg`;
  }
}
