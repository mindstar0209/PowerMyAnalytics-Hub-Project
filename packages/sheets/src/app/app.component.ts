import {AfterViewInit, ChangeDetectorRef, Component, OnInit} from '@angular/core';
import {FormControl, FormGroup, Validators} from '@angular/forms';
import {environment} from '../environments/environment';
import {Observable} from 'rxjs';
import {switchMap, tap} from 'rxjs/operators';
import {Select, Store} from '@ngxs/store';

import {APIDataModel} from './store/api-data/api-data.state';
import {
  ClearDataAction,
  GetConnectorsAction,
  GetOrganizationsAction,
  Login,
  Logout,
} from './store/api-data/api-data.actions';

import {ReportModel} from './store/report/report.state';
import {SubTitlesModel} from './store/report/report.state';
import {
  ClearReportAction,
  ClearSubTitlesAction,
  CreateReportAction,
  SetAccountAction,
  SetActiveTab,
  SetConfigAction,
  SetConnectorAction,
  SetDateRangeAction,
  SetFieldNames,
  SetFieldsAction,
  SetFiltersAction,
  SetOptionsAction,
  SetOrganizationAction,
  SetReportEditMessage,
  TestReportAction,
  UpdateReportAction,
} from './store/report/report.actions';

import {TemplateStateModel} from './store/template/template.state';
import {
  AddTemplateReports,
  GetTemplateInfo,
  SetTemplateClear,
  SetTemplateDeleteExisting,
  SetTemplateEditing,
  SetTemplateReports,
  SetTemplateSkipConnector,
  SetTemplateStarted,
} from './store/template/template.actions';

import {ConnectorsComponent} from './components/connectors/connectors.component';
import {AccountComponent} from './components/account/account.component';
import {DatesComponent} from './components/dates/dates.component';
import {ConfigComponent} from './components/config/config.component';
import {FieldsComponent} from './components/fields/fields.component';
import {OptionsComponent} from './components/options/options.component';
import {FiltersComponent} from './components/filters/filters.component';
import {ProgressComponent} from './components/progress/progress.component';

import {Report} from './services/report.types';
import {EmailConfig} from './services/config.types';

import {PMAService} from './services/pma.service.interface';
import {ReportsService} from './services/reports.service.interface';
import {TrackingService} from './services/tracking.service';

import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatProgressSpinner} from '@angular/material/progress-spinner';

interface Panel {
  id: string;
  title: string;
  component: string;
}

export enum AppState {
  None = 'None',
  SchedulingRefresh = 'Schedule Refresh',
  EditingReport = 'Edit Report',
  CreatingReport = 'Create Report',
  CreatingBugReport = 'Create Support Request',
}

@Component({
  selector: 'sheets-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit, AfterViewInit {
  // State observables

  @Select(state => state.subTitles) subTitles$: Observable<SubTitlesModel>;
  @Select(state => state.report) report$: Observable<ReportModel>;
  @Select(state => state.data) apiData$: Observable<APIDataModel>;
  @Select(state => state.data.loginToken) loginToken$: Observable<any[]>;
  @Select(state => state.template) template$: Observable<TemplateStateModel>;

  // App
  title = 'Power My Analytics';
  platform = 'sheets';
  version = '1.2.1'; // PRODUCTION
  versionAppsScript = '0';

  delayUsageUpdate = 4000;

  // App state
  appState: AppState = AppState.None;
  appStateValue = AppState;
  isLoadingReport = false;
  isAllowTemplates = true;

  // Admins can override API key for testing with client data
  isAdmin = false;
  isAdminSettingApiKey = false;
  isShowingAdmin = false;

  // Selected range in Spreadsheet
  rangeSelected = 'Select a cell';
  rangeSelectedDefault = 'Select a cell';

  // API data model
  apiData: APIDataModel = null;

  // Report model being created or edited
  report: ReportModel;
  reportSelected: Report = null;
  reportPreview: any = null;
  reportName = 'Unnamed';
  subTitles: any;

  // Report panels
  panels = [
    {
      id: 'connectors',
      title: 'Connector',
      component: ConnectorsComponent,
      panelIsDisabled: () =>
        !this.report ||
        ((this.template.action === 'create' || this.template.action === 'add') && this.template.isCompletedConnectors),
    },
    {
      id: 'account',
      title: 'Data Account',
      component: AccountComponent,
      panelIsDisabled: () =>
        !this.report.connector ||
        ((this.template.action === 'create' || this.template.action === 'add') && this.template.isCompletedConfig),
    },
    {
      id: 'config',
      title: 'Configure',
      component: ConfigComponent,
      panelIsDisabled: () =>
        !this.report.organizationId ||
        !this.report.accountId ||
        ((this.template.action === 'create' || this.template.action === 'add') && this.template.isCompletedConfig),
    },
    {
      id: 'dateRange',
      title: 'Date Range',
      component: DatesComponent,
      panelIsDisabled: () => !this.report || !this.report.config,
    },
    {
      id: 'fields',
      title: 'Fields',
      component: FieldsComponent,
      panelIsDisabled: () =>
        !this.report ||
        !this.report.dateRange ||
        this.template.action === 'create' ||
        this.template.action === 'add' ||
        (this.template.action === 'edit' && !this.template.isAllowEditFields),
    },
    {
      id: 'filters',
      title: 'Filter',
      component: FiltersComponent,
      panelIsDisabled: () =>
        !this.report || !this.report.fields || this.template.action === 'create' || this.template.action === 'add',
    },
    {
      id: 'options',
      title: 'Options',
      component: OptionsComponent,
      panelIsDisabled: () => !this.report || !this.report.fields || this.template.action !== 'none',
    },
  ];

  // Microsoft certification - provide option to login with API key
  isMicrosoftCertification = false; // PRODUCTION: Set to false after Microsoft certification

  // For contact-less approval by Microsoft, use API key method for login
  isDebugStateReports = false;
  isDebugStateApi = false;
  isDebugStateSubtitles = false;
  isDebugApi = false;

  // Controls
  apiKeyCtrl = new FormControl();
  dialogRef: any = null;

  // Bug report
  bugForm: FormGroup = null;
  bugSubject: string;
  bugDescription: string;
  bugEmail = 'support@powermyanalytics.com';
  bugEndpoint = 'http-feedback/create-ticket';

  // Scheduled refresh schedule (hourly updates are limited to specific billing plans)
  spreadsheetTimezoneName = 'Unknown';
  scheduleFormatted = 'month=1:5';
  planCode = 'none';

  // Schduled refresh email configuration
  emailConfigSheets = ['Sheet A', 'Sheet B'];
  emailConfig: EmailConfig;
  emailConfigDefault: EmailConfig = {
    isEmail: false,
    isEmailOnError: false,
    toEmailCsv: '',
    toEmailErrorCsv: '',
    subject: 'Power My Analytics scheduled refresh',
    body: 'Your scheduled Power My Analytics report',
    bodyHtml: '',
    senderName: 'Power My Analytics',
    replyTo: 'noreply@powermyanalytics.com',
    cc: '',
    bcc: '',
    sheet: 'all',
    attachmentType: 'pdf',
    attachmentFilename: '',
    attachmentOptionSheetLink: true,
    attachmentOptionPortrait: true,
    attachmentOptionFitWidth: true,
    attachmentOptionGridLines: true,
  };

  // Templates
  template: TemplateStateModel;

  // Support links
  supportLinkTimezone =
    'https://support.powermyanalytics.com/portal/en/kb/articles/error-bad-value-unable-to-schedule-refresh-in-google-sheets';

  constructor(
    private store: Store,
    public pmaService: PMAService,
    public reportsService: ReportsService,
    public trackingService: TrackingService,
    public snackbar: MatSnackBar,
    private dialog: MatDialog,
    private changeDetector: ChangeDetectorRef
  ) {
    // console.log ('App environment, singed in:', environment, ',', this.pmaService.isSignedIn);

    try {
      // Subscribe to changes in selected range

      this.rangeSelected = this.rangeSelectedDefault;

      reportsService.rangeChanged$.subscribe(range => {
        // console.log('Range changed', range);
        this.spreadhseetRangeChanged(range);
      });

      // Subscribe to login state changes

      this.loginToken$.subscribe(loginToken => {
        if (this.isDebugApi) {
          console.log('Login token updated: ' + loginToken);
        }

        if (loginToken.length > 0) {
          this.signInHandler(loginToken.toString());
        }
      });

      // Subscribe to api data model changes

      this.apiData$.subscribe(apiData => {
        this.apiData = apiData;
      });

      // Subscribe to report model changes

      this.report$.subscribe(report => {
        if (this.isDebugStateReports) {
          console.log('Report model updated:');
          console.log(report);
        }

        this.report = report;

        if (this.report && this.report.reportAddedOrUpdated) {
          this.reportAddedOrUpdated(report, report.reportAddedOrUpdatedMessage);
        }

        if (this.report && this.report.reportEditedMessage !== '') {
          this.store.dispatch(new SetReportEditMessage(''));
          this.snackbar.open(this.report.reportEditedMessage, 'Close', {verticalPosition: 'top'});
        }
      });

      // Subscribe to report sub-title changes

      this.subTitles$.subscribe(subTitles => {
        if (this.isDebugStateSubtitles) {
          console.log('Subtitles updated:');
          console.log(subTitles);
        }

        // Show first field plus a count of remaining fields, handle case of field label "Clicks (All) (insights)"

        let fieldsCleaned =
          subTitles.fields.indexOf('(') > 0
            ? subTitles.fields.substr(0, subTitles.fields.indexOf('(') - 1)
            : subTitles.fields;
        const fieldsCount = subTitles.fields.replace('(All)', '').split('(').length - 2;

        if (fieldsCount > 0) {
          fieldsCleaned = fieldsCleaned + '  + ' + fieldsCount + ' fields';
        }

        // Clean up options

        let optionsCleaned = '';

        if (subTitles.options !== '') {
          const optionsCleaning = subTitles.options.split('|');

          const sort =
            optionsCleaning[0].indexOf('(') > 0
              ? optionsCleaning[0].substr(0, optionsCleaning[0].indexOf('(') - 1)
              : optionsCleaning[0];
          const limit = optionsCleaning[1];
          optionsCleaned = sort + ' | ' + limit;
        }

        this.subTitles = {
          ...subTitles,
          fields: fieldsCleaned,
          options: optionsCleaned,
        };
      });

      // Subscribe to template changes

      this.template$.subscribe(template => {
        this.template = template;
        // console.log('Template state:', this.template);

        if (this.template.isCreated) {
          // Done updating template reports

          // Notify user if all connectors in a multi-connector template were skipped
          // NOTE: In editing flow templateReports will be empty
          let isReportNotSkipped = false;
          this.template.templateReports.forEach(r => {
            if (!r.isSkipped) {
              isReportNotSkipped = true;
            }
          });

          if (this.template.templateReports.length > 0) {
            if (isReportNotSkipped) {
              // Log template usage
              // console.log('Template usage:', this.template.templateReports[0].organizationId, this.template.templateId);
              const organizationId = this.template.templateReports[0].organizationId;
              const connectors = this.template.templateReports.map(r => r.connector.type);
              const connectorsUnique = connectors.filter((item, index) => connectors.indexOf(item) === index);

              this.usageUpdateTemplate(organizationId, connectorsUnique, this.template.templateId);
            } else {
              // console.log('Template (All connectors were skipped):', this.appState, this.template.templateReports);
              this.snackbar.open('All connectors were skipped.', null, {duration: 2000, verticalPosition: 'top'});
            }
          }

          // console.log('Template created');
          this.store.dispatch(new SetTemplateClear());
          this.appState = AppState.None;
        } else {
          // Handle next step in template flow
          switch (this.template.action) {
            case 'create':
            case 'add':
              // Template create/add flow finishes when the date range is selected
              if (this.template.isCompletedDateRange) {
                console.log('Template date range completed', this.template);

                if (!this.template.isCreating) {
                  // Create/add template reports
                  console.log('Template create/add template reports ...', this.template);

                  if (this.template.action === 'create') {
                    this.templateReportsCreate();
                  } else if (this.template.action === 'add') {
                    this.templateReportsAdd();
                  }
                }
              }
              break;
            case 'edit':
              // Template editing flow finishes when the filters are selected
              if (this.template.isCompletedFilters) {
                console.log('Template filters completed, edit template report ...', this.template);
                this.reportAddOrUpdate();
              }
              break;
          }
        }
      });
    } catch (error) {
      console.log(error);
    }

    // Identify development mode in version

    if (!environment.production) {
      this.version = this.version + ' local';
    }
  }

  ngOnInit() {
    // Set platform from environment, initially one of ['sheets', 'excel', 'hub'], but will be updated to either 'OfficeOnline' or 'OfficeDesktop' for Excel platforms

    this.platform = environment.platform;
  }

  ngAfterViewInit() {
    // Share objects with PMA service

    this.pmaService.snackbar = this.snackbar;

    // For Google Sheets or Hub integration, authentication has already happened, so get the initial dataset
    // For Excel, first handle authentication explicitly

    if (this.platform === 'sheets' || this.platform === 'hub') {
      this.reportGetInitialData();
      this.adminCheck();
      this.appsScriptCheck();
      setTimeout(() => {
        this.initializeUsage();
      }, this.delayUsageUpdate); // Delay until report list is loaded
    } else if (this.platform === 'excel') {
      // Handle sign-in via Google auth or API key
      // NOTE: the platform will be updated to either 'OfficeOnline' or 'OfficeDesktop'

      this.initializeSignIn();
    }

    // Initializzation

    this.initializeBugForm();
    this.initializeTimeZone();
  }

  async initializeSignIn() {
    // Handle sign-in for Excel
    // For desktop platform require the user to enter API key due to issue with IE11 auth
    // For online platform use PMA hub auth (Google auth)

    this.platform = await this.reportsService.getOfficePlatform();
    console.log('Excel platform:', this.platform);

    if (this.platform === 'OfficeOnline') {
      // Handle sign-in via PMA hub (Google auth) for online Excel platform

      this.pmaService.authType = 'GoogleAuth';
      this.pmaService.isSignedIn = this.pmaService.authIsSignedIn();

      if (this.pmaService.isSignedIn) {
        this.reportGetInitialData();
        this.adminCheck();
        setTimeout(() => {
          this.initializeUsage();
        }, this.delayUsageUpdate); // Delay until report list is loaded
      } else {
        this.signInAuth(); // Get initial data after sign-in completes
      }
    } else {
      // Handle sign-in via API key for desktop Excel platforms, due to issue with IE11 auth

      this.pmaService.authType = 'ApiKey';
      const apiKey = await this.pmaService.getApiKeyLocalStorage();

      if (apiKey !== '') {
        this.signInHandler(apiKey);
      }
    }
  }

  async initializeUsage() {
    // Track usage (the document was accessed)
    // NOTE: This requires a report to exist so I can get an organizationId

    if (this.reportsService.reportList.length > 0) {
      const organizationId = this.reportsService.reportList[0]['Organization ID'];
      const connectors = this.reportsService.reportList.map(r => r['Connector ID']);
      const connectorsUnique = connectors.filter((item, index) => connectors.indexOf(item) === index);

      await this.usageUpdate('access', organizationId, connectorsUnique);
    }
  }

  async initializeTimeZone() {
    // Get spreadsheet timezone (for Excel this is the local timezone of user, for Sheets this is configured in the spreadsheet settings)

    this.spreadsheetTimezoneName = await this.pmaService.getSpreadsheetTimeZone();
  }

  initializeBugForm() {
    // Bug reporting via Zoho desk

    this.bugForm = new FormGroup({
      bugSubject: new FormControl(this.bugSubject, [Validators.required, Validators.minLength(2)]),
      bugDescription: new FormControl(this.bugDescription, [Validators.required, Validators.minLength(2)]),
    });
  }

  // Spreadsheet events

  spreadhseetRangeChanged(range: string) {
    this.rangeSelected = range.replace(/'/g, '');
    this.changeDetector.detectChanges();
  }

  // Report expansion panels

  panelOpened(id) {
    // When panel is opened manually, make sure that state.report.activeTab matches

    // console.log("Panel opened: " + id);
    this.store.dispatch(new SetActiveTab(id));
  }

  panelIsDisabled(panel) {
    for (const prevPanel of this.panels) {
      if (prevPanel.panelIsDisabled()) {
        return true;
      }

      if (prevPanel === panel) {
        break;
      }
    }
    return false;
  }

  // Authentication for Excel add-in

  signInAuth(): void {
    // Sign in via Google auth by dispatching Login action, and subscribe to changes in APIDataState.loginToken to handle callback

    this.store.dispatch([Login]);
  }

  signInWithApiKey(): void {
    // Allow user to sign-in with API key (for office platforms) for MICROSOFT CERTIFICATION

    this.platform = 'OfficeDesktop';
  }

  signInApiKey(): void {
    // Allow sign in explicitly with API key (Excel desktop)

    const apiKey = this.apiKeyCtrl.value || '';

    if (apiKey === '') {
      this.snackbar.open('Please provide your API key.', 'Close', {verticalPosition: 'top'});
    } else {
      this.apiKeyCtrl.setValue('');

      // Check if an admin is setting the API key for testing

      if (this.isAdmin) {
        // Get the initial dataset again for the test user

        this.isAdminSettingApiKey = false;
        this.pmaService.tokenOverride = apiKey;
        this.reportGetInitialData();
      } else {
        this.signInHandler(apiKey);
      }
    }
  }

  async signInHandler(apiKey: string) {
    // User is now signed in on Excel platform, so set API key

    this.pmaService.apiKey = apiKey;
    await this.pmaService.setApiKeyLocalStorage(apiKey);
    this.pmaService.isSignedIn = true;

    // Get initial data

    this.reportGetInitialData();
    this.adminCheck();
    setTimeout(() => {
      this.initializeUsage();
    }, this.delayUsageUpdate); // Delay until report list is loaded
  }

  async signOut() {
    // Sign-out from Excel add-in

    this.pmaService.authSignOut();
    await this.pmaService.setApiKeyLocalStorage('');
    this.store.dispatch([Logout]);
    this.pmaService.isSignedIn = false;
    this.isAdmin = false;
  }

  testReport(): void {
    // Create test report

    this.store.dispatch(new TestReportAction());
    this.appState = AppState.CreatingReport;
  }

  // Report creation

  reportGetInitialData(): void {
    this.store.dispatch([GetConnectorsAction, GetOrganizationsAction, GetTemplateInfo]);
  }

  async reportCancel() {
    this.appState = AppState.None;
    this.reportPreview = null;

    // Clear the template if it was active

    if (this.template.action !== 'none') {
      this.store.dispatch(new SetTemplateClear());
      await this.reportsService.refreshReportsList(); // Update report list because old template reports may have been deleted
    }
  }

  reportCreate(isTemplateReport: boolean) {
    // Begin report creation by resetting the report/api states

    this.store.dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
    this.store.dispatch(new SetActiveTab('connectors'));

    this.appState = AppState.CreatingReport;
    this.reportPreview = null;
    this.reportName = 'Unnamed';

    // If the first report in the spreadsheet is a template report, then add reports to the template. Otherwise add a regular report.

    if (isTemplateReport) {
      const templateId = this.reportsService.reportList[0]['Template ID'];
      console.log('Template adding reports:', templateId);
      this.store.dispatch(new SetTemplateStarted(templateId, 'add'));
    }
  }

  isTemplate(): boolean {
    if (
      this.platform === 'sheets' &&
      this.reportsService.reportList.length > 0 &&
      this.reportsService.reportList[0]['Template ID'] !== ' '
    ) {
      return true;
    }

    return false;
  }

  async reportAddOrUpdate() {
    if (this.appState === AppState.CreatingReport) {
      // Check integration status for report organization

      const integrationIsPaused = await this.isIntegrationPaused(this.report.organizationId);
      if (!integrationIsPaused) {
        this.store.dispatch(new CreateReportAction(this.reportName, this.apiData));
      }
    } else if (this.appState === AppState.EditingReport) {
      const reportSelectedIndex = this.reportsService.reportList.findIndex(
        r => r.Sheet === this.reportSelected.Sheet && r.Cell === this.reportSelected.Cell
      );

      if (reportSelectedIndex !== -1) {
        // Check integration status for report organization

        const integrationIsPaused = await this.isIntegrationPaused(this.reportSelected['Organization ID']);
        if (!integrationIsPaused) {
          this.store.dispatch(
            new UpdateReportAction(
              this.reportSelected.Sheet,
              this.reportSelected.Cell,
              this.reportSelected.ID,
              this.reportName,
              this.apiData
            )
          );
        }
      }
    }
  }

  reportAddedOrUpdated(report: ReportModel, reportMessage: string) {
    let message = '';
    let isUpdated = false;

    if (reportMessage.match(/^Error:/)) {
      // Failure

      message = reportMessage;
      this.pmaService.showAlert(message, true, 'top', 0);
    } else {
      // Success with optional message

      if (this.appState === AppState.CreatingReport) {
        message = 'Report added';
      } else if (this.appState === AppState.EditingReport) {
        message = 'Report updated';
        isUpdated = true;
      }

      if (reportMessage !== '') {
        message = message + '. ' + reportMessage;
      }

      this.pmaService.showAlert(message, false, 'top', 2000);
    }

    // Finish add/update process async

    this.reportAddedOrUpdatedFinish(report, isUpdated);
    this.appState = AppState.None;
  }

  async reportAddedOrUpdatedFinish(report: ReportModel, isUpdated: boolean) {
    // Update list of reports

    await this.reportsService.refreshReportsList();

    // Track usage (a report was created or updated)

    const connectors = this.reportsService.reportList.map(r => r['Connector ID']);
    const connectorsUnique = connectors.filter((item, index) => connectors.indexOf(item) === index);

    // Use any templateId in the spreadsheet
    let templateId = '';
    this.reportsService.reportList.forEach(r => {
      if (r['Template ID'] !== ' ') {
        templateId = r['Template ID'];
      }
    });

    await this.usageUpdate('update', report.organizationId, connectorsUnique, templateId);

    // Tracking in Googla Analytics

    this.trackingService.log(isUpdated ? 'report_updated' : 'report_added', report.connector);
  }

  // Report editing

  getReportConnectorName(report: Report) {
    if (this.apiData === null || this.apiData.connectors === undefined || this.apiData.connectors.length === 0) {
      return 'Loading report ...';
    }

    const connector = this.apiData.connectors.find(c => c.type === report['Connector ID']);
    if (connector) {
      return connector.title;
    } else {
      return 'Unknown connector';
    }
  }

  getReportOrganizationName(report: Report) {
    const userOrganizations = this.getUserOrganizations();
    if (userOrganizations.length === 0) {
      return '';
    }

    const organization = userOrganizations.find(c => c.id === report['Organization ID']);
    if (organization) {
      return organization.name;
    }
    return 'Org unknown'; // This can happen when using the override of the API key when the current user does not belong to the organization)
  }

  userIsInOrganization(organizationId: string): boolean {
    const userOrganizations = this.getUserOrganizations();
    if (userOrganizations.find(c => c.id === organizationId)) {
      return true;
    }
    return false;
  }

  userHasOrganizations(): boolean {
    const userOrganizations = this.getUserOrganizations();
    if (userOrganizations.length > 0) {
      return true;
    }
    return false;
  }

  getUserOrganizations(): any[] {
    if (this.apiData && this.apiData.organizations && Array.isArray(this.apiData.organizations)) {
      return this.apiData.organizations;
    }
    return [];
  }

  async isIntegrationPaused(organizationId: string) {
    // Check sheets integration status for organization

    const integrationStatus = await this.pmaService.getSheetsIntegration(organizationId);
    // console.log('integrationStatus:', integrationStatus);

    if (integrationStatus === 'paused') {
      const message =
        'Spreadsheets integration is disabled. You can re-enable this feature https://hub.powermyanalytics.com/organizations?orgRoute=integrations/google-sheets.';
      const isHandleLinks = true;
      const linkLabel = 'here';

      await this.pmaService.showAlert(message, true, 'top', 0, '', isHandleLinks, linkLabel);
      return true;
    }

    return false;
  }

  reportSelect(report: Report) {
    this.reportSelected = report;
  }

  async reportDelete() {
    // Remove the selected report

    // TODO: Confirm delete
    // if (window.confirm('Are you sure you want to delete the report?')) {}

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      await this.reportsService.removeReport(this.reportSelected.ID);
      this.snackbar.open('Report deleted', null, {duration: 2000, verticalPosition: 'top'});

      // Update list of reports

      await this.reportsService.refreshReportsList();
    } catch (e) {
      console.log(e);

      dialogRef.close();
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.snackbar.open(messageFormatted, 'Close', {verticalPosition: 'top'});
    } finally {
      dialogRef.close();
    }
  }

  async reportMove() {
    // Move the selected report to the selected range

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      // Validate move to selected address

      const id = this.reportSelected.ID;

      const rangeSelected = await this.reportsService.getSheetRange();
      const rangeSelectedParts = rangeSelected.split('!');
      const sheetName = rangeSelectedParts[0];
      const cellName = rangeSelectedParts[1];

      const rowsCount =
        this.reportSelected.Limit +
        (this.reportSelected['Show Header'] ? 1 : 0) +
        (this.reportSelected['Show Header Columns'] ? 1 : 0);
      console.log('Validating move report:', sheetName, cellName, this.reportSelected.Fields.length, rowsCount);

      const messageValidation = await this.reportsService.validateReportMove(
        id,
        rangeSelected,
        this.reportSelected.Fields.length,
        rowsCount
      );
      if (messageValidation !== '') {
        this.snackbar.open(messageValidation, null, {duration: 5000, verticalPosition: 'top'});
        return;
      }

      // Move the report

      // console.log('Move report:', id, sheetName, cellName, fieldsCount);
      await this.reportsService.moveReport(id, sheetName, cellName);
      this.snackbar.open('Report moved. Refreshing ...', null, {duration: 2000, verticalPosition: 'top'});

      // Refresh the report and the report list

      await this.reportsService.refreshReportsList();
      this.reportRefresh('selected');
    } catch (e) {
      console.log(e);
      dialogRef.close();
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.pmaService.showAlert(messageFormatted, true, 'top', 0);
    } finally {
      dialogRef.close();
    }
  }

  async reportDuplicate() {
    // Duplicate the selected report at the selected range

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      // Validate
      const rowsCount =
        this.reportSelected.Limit +
        (this.reportSelected['Show Header'] ? 1 : 0) +
        (this.reportSelected['Show Header Columns'] ? 1 : 0);
      console.log('Validating duplicate report:', this.reportSelected.Fields.length, rowsCount);

      const messageValidation = await this.reportsService.validateReportCreate(
        this.reportSelected.Fields.length,
        rowsCount
      );
      if (messageValidation !== '') {
        this.snackbar.open(messageValidation, null, {duration: 5000, verticalPosition: 'top'});
      } else {
        // Check integration status for report organization

        const organizationId = this.reportSelected['Organization ID'];
        const integrationIsPaused = await this.isIntegrationPaused(organizationId);
        if (!integrationIsPaused) {
          // Duplicate the report

          const sheetName = await this.reportsService.getSheetName();
          const rangeSelected = await this.reportsService.getSheetRange();
          const cellName = rangeSelected.split('!')[1];
          const reportId = this.pmaService.getGuidReportId();

          await this.reportsService.duplicateReport(this.reportSelected.ID, sheetName, cellName, reportId);

          this.snackbar.open('Report duplicated', null, {duration: 2000, verticalPosition: 'top'});
          await this.reportsService.refreshReportsList();
        }
      }
    } catch (e) {
      console.log(e);
      dialogRef.close();
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.pmaService.showAlert(messageFormatted, true, 'top', 0);
    } finally {
      dialogRef.close();
    }
  }

  async reportEdit() {
    // Begin editing a report by resetting report model states and the api-data state

    this.store.dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);

    const connector = this.apiData.connectors.find(c => c.type === this.reportSelected['Connector ID']);
    if (!connector) {
      this.snackbar.open('Connector not recognized: ' + this.reportSelected['Connector ID'], 'Close', {
        verticalPosition: 'top',
      });
      return;
    }

    this.appState = AppState.EditingReport;
    this.reportPreview = null;
    this.reportName = this.reportSelected.Name;
    // console.log("Report selected:", this.reportSelected);

    // Get date range

    let start = this.pmaService.getDateFromString(this.reportSelected['Start Date']);
    let end = this.pmaService.getDateFromString(this.reportSelected['End Date']);
    // console.log("Dates from report:", this.reportSelected['Start Date'], this.reportSelected['End Date']);
    // console.log("Dates before update:", start, end);
    if (this.reportSelected['Date Range Name'] !== 'Custom') {
      const dateRange = this.pmaService.getDateRange(
        this.reportSelected['Date Range Name'],
        start,
        this.reportSelected['Include Today']
      );
      start = dateRange.start;
      end = dateRange.end;
    }
    // console.log("Dates after update:", start, end);

    // Show modal dialog during report loading

    this.dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    // NGXS dispatch returns observable, wait for action to complete

    this.store
      .dispatch(new SetConnectorAction(connector))
      .pipe(
        switchMap(() => this.store.dispatch(new SetOrganizationAction(this.reportSelected['Organization ID']))),
        switchMap(() => this.store.dispatch(new SetAccountAction(this.reportSelected['Account ID']))),
        switchMap(() =>
          this.store.dispatch(
            new SetDateRangeAction(
              start,
              end,
              this.reportSelected['Include Today'],
              this.reportSelected['Date Range Name']
            )
          )
        ),
        switchMap(() => this.store.dispatch(new SetConfigAction(this.reportSelected.Configuration))),
        switchMap(() => this.store.dispatch(new SetFieldsAction(this.reportSelected.Fields))),
        switchMap(() => this.store.dispatch(new SetFiltersAction(this.reportSelected.Filters))),
        switchMap(() =>
          this.store.dispatch(
            new SetOptionsAction(
              this.reportSelected.Limit,
              this.reportSelected['Order By'],
              this.reportSelected.Descending,
              this.reportSelected['Show Header'],
              this.reportSelected['Show Header Columns'],
              this.reportSelected['Show All Time'],
              this.reportSelected['Show No Data'],
              this.reportSelected['Show Grid Lines'],
              this.reportSelected['Show Readable Dates']
            )
          )
        ),
        tap(event => {
          // console.log('Loading event: ', event);
        })
      )
      .subscribe({
        next: event => {
          // console.log('Loading event: ', event);
        },
        error: error => {
          console.log('Loading error: ', error), this.dialogRef.close();
          this.pmaService.showAlert(error.message, true, 'top', 0);
        },
        complete: () => {
          // console.log('Loading complete');
          this.isLoadingReport = false;
          this.dialogRef.close();

          // Set appropriate tab for editing either a regular report or a template report (identified by having 'Field Names')
          if (this.reportSelected['Template ID'] !== ' ') {
            // Template report
            this.store.dispatch(new SetFieldNames(this.reportSelected['Field Names'])); // Preserve existing template field names
            this.store.dispatch(new SetTemplateEditing(true, this.reportSelected['Template ID']));
            this.store.dispatch(new SetActiveTab('config'));
          } else {
            // Regular report
            this.store.dispatch(new SetActiveTab('fields'));
          }
        },
      });
  }

  async reportRefresh(refreshWhat: string) {
    // Refresh all reports

    if (this.reportsService.reportList.length === 0) {
      this.snackbar.open('There are no reports to refresh', null, {
        duration: 2000,
        verticalPosition: 'top',
        panelClass: 'snackbar-multiline',
      });
      return;
    }

    this.reportPreview = null;
    //const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});
    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      // Check integration status for a single organization, either the first report organization or the selected report organization

      let organizationId = '';

      if (refreshWhat === 'all') {
        if (this.reportsService.reportList.length > 0) {
          organizationId = this.reportsService.reportList[0]['Organization ID'];
        }
      } else {
        organizationId = this.reportSelected['Organization ID'];
      }

      if (organizationId !== '') {
        const integrationIsPaused = await this.isIntegrationPaused(organizationId);
        if (!integrationIsPaused) {
          // The integration is 'live', so refresh

          let results: any[] = [];

          const messageRefreshing = refreshWhat === 'all' ? 'Refreshing all reports' : 'Refreshing selected report';
          this.snackbar.open(messageRefreshing, null, {
            duration: 5000,
            verticalPosition: 'top',
            panelClass: 'snackbar-multiline',
          });
          results = await this.reportsService.refreshReports(refreshWhat === 'all' ? '' : this.reportSelected.ID);
          // console.log('Refresh reports results:', results);

          // Prepare refresh results
          const resultsHandled = this.reportsService.refreshReportsPrepareResults(refreshWhat, results);

          // When all reports are refreshed then show results using snackbar. When a single report is refreshed show results handling HTML links
          const isHandleLinks = refreshWhat === 'all' ? false : true;
          this.pmaService.showAlert(
            resultsHandled.message,
            resultsHandled.isSnackbarRequireClose,
            'top',
            2000,
            'snackbar-multiline',
            isHandleLinks
          );

          // Update list of reports to show errors

          await this.reportsService.refreshReportsList();
        }
      }
    } catch (e) {
      console.log(e);
      dialogRef.close();
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.pmaService.showAlert(messageFormatted, true, 'top', 0);
    } finally {
      dialogRef.close();
    }
  }

  async updateReportList() {
    // Update the report list from the PMA config sheet after manual edits

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      await this.reportsService.refreshReportsList();
    } catch (e) {
      console.log('updateReportList', e);
    } finally {
      dialogRef.close();
    }

    this.snackbar.open('Report list refreshed', null, {duration: 2000, verticalPosition: 'top'});
  }

  sortReportList(sort: string) {
    this.reportsService.setLocalStorage('reportListSort', sort);
    this.reportsService.sortReportList();
  }

  // Report preview

  previewReportClose() {
    this.reportPreview = null;
  }

  previewReport(report: Report) {
    // Show friendly report info

    const preview: any = {};
    Object.keys(report).forEach(k => (preview[k] = report[k as keyof Report]));

    try {
      const friendlyObject = JSON.parse(report.Friendly);
      // console.log('friendlyObject:', friendlyObject);

      preview['Connector ID'] = friendlyObject.connector;
      preview['Organization ID'] = friendlyObject.organization;
      preview['Account ID'] = friendlyObject.account;
      preview.Configuration = friendlyObject.accountConfig;
      preview.fieldsMetric = friendlyObject.fieldsMetric;
      preview.fieldsDimension = friendlyObject.fieldsDimension;
      preview['Order By'] = friendlyObject.fieldOrderBy;

      preview.filters = '';
      if ('filters' in friendlyObject) {
        preview.filters = friendlyObject.filters;
      }
    } catch (e) {
      console.log('previewReport', e);
    }

    preview['Include Today'] = report['Include Today'] ? 'Yes' : 'No';
    preview.Descending = report.Descending ? 'Desc' : 'Asc';
    preview['Show Header'] = report['Show Header'] ? 'Yes' : 'No';
    preview['Show Header Columns'] = report['Show Header Columns'] ? 'Yes' : 'No';
    preview['Show All Time'] = report['Show All Time'] ? 'Yes' : 'No';
    preview['Show No Data'] = report['Show No Data'] ? 'Yes' : 'No';
    preview['Show Grid Lines'] = report['Show Grid Lines'] ? 'Yes' : 'No';
    preview['Show Readable Dates'] = report['Show Readable Dates'] ? 'Yes' : 'No';

    this.reportPreview = preview;
  }

  previewScrollTo(element: HTMLElement) {
    element.scrollIntoView({behavior: 'smooth', block: 'start'});
  }

  // Templates

  templateCreate(templateId: string) {
    // Begin template creation by resetting the report/api states

    this.store.dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
    this.store.dispatch(new SetActiveTab('connectors'));

    this.appState = AppState.CreatingReport;
    this.reportPreview = null;

    console.log('Template creating:', templateId);
    this.store.dispatch(new SetTemplateStarted(templateId, 'create'));
  }

  templateSkipReport() {
    this.store.dispatch(new SetTemplateSkipConnector());
  }

  async templateReportsCreate() {
    // First delete existing template reports and sheets. Then create the new template reports and sheets.

    const templateId = this.template.templateId;
    console.log('Template create:', templateId);

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    this.store
      .dispatch(new SetTemplateDeleteExisting(templateId))
      .pipe(switchMap(() => this.store.dispatch(new SetTemplateReports())))
      .subscribe({
        next: event => {
          // console.log('Template creation (next):', event);
        },
        error: error => {
          console.log('Template creation (error):', error);
          dialogRef.close();
        },
        complete: () => {
          // console.log('Template creation (completed)');
          dialogRef.close();
        },
      });
  }

  async templateReportsAdd() {
    // Add new template reports to an existing template

    const templateId = this.template.templateId;
    console.log('Template add reports:', templateId);

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    this.store
      .dispatch(new AddTemplateReports())
      .pipe()
      .subscribe({
        next: event => {
          // console.log('Template add (next):', event);
        },
        error: error => {
          console.log('Template add (error):', error);
          dialogRef.close();
        },
        complete: () => {
          // console.log('Template add (completed)');
          dialogRef.close();
        },
      });
  }

  // Bug report in ZohoDesk

  getPlatformSimplified(): string {
    switch (this.platform) {
      case 'sheets':
        return 'sheets';
      case 'hub':
        return 'hub';
      case 'OfficeDesktop':
        return 'excel';
      case 'OfficeOnline':
        return 'excel';
    }
  }

  bugReportCreate() {
    // Show bug form

    this.bugForm.reset({
      bugSubject: '',
      bugDescription: '',
    });

    this.appState = AppState.CreatingBugReport;
    this.reportPreview = null;
  }

  toggleAdminCommands() {
    this.isShowingAdmin = !this.isShowingAdmin;
  }

  async bugReportSubmit() {
    // Submit support ticket

    const documentUrl = await this.pmaService.getDocumentProperties();
    const reportList = await this.reportsService.getReportsList('');
    const configData = JSON.stringify(reportList);

    const platform = this.getPlatformSimplified();
    let platformTicket = 'sheets';
    switch (platform) {
      case 'sheets':
        platformTicket = 'Google Sheets';
        break;
      case 'excel':
        platformTicket = 'Microsoft Excel';
        break;
      case 'hub':
        platformTicket = 'Data Explorer';
        break;
    }

    const ticketData = {
      platform: platformTicket,
      category: 'Technical',
      channel: 'Web',
      subject: this.bugForm.controls.bugSubject.value,
      description: this.bugForm.controls.bugDescription.value,
      config: configData,
      bugId: this.pmaService.apiKey, // Include apiKey
      linkSpreadsheet: documentUrl,
    };

    console.log('Bug submit:', ticketData);

    let ticketId = '';
    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    try {
      const ticket = await this.pmaService.bugReport(this.bugEndpoint, this.pmaService.apiKey, ticketData);
      console.log('Ticket created', ticket);

      if (ticket.id !== undefined) {
        ticketId = ticket.id;
      }
    } catch (e) {
      console.log(e);
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.snackbar.open(messageFormatted, 'Close', {verticalPosition: 'top'});
    } finally {
      dialogRef.close();
    }

    // Ticket was created

    this.appState = AppState.None;

    if (ticketId !== '') {
      const message =
        'Request submitted. ' +
        "To help us resolve your issue, please share this spreadsheet with '" +
        this.bugEmail +
        "'";

      this.snackbar.open(message, 'Close', {verticalPosition: 'top'});
    } else {
      this.snackbar.open('Failed to create support ticket', 'Close', {verticalPosition: 'top'});
    }
  }

  // Admin user

  async adminCheck() {
    await this.adminCheckHandler();
  }

  async adminCheckHandler() {
    // For Google Sheets an admin user is identified by email. Otherwise an admin user is identified by the API token snippet
    this.isAdmin = await this.pmaService.isAdminUser();
    // console.log('isAdmin:', this.isAdmin);
  }

  // Apps script version check

  async appsScriptCheck() {
    await this.appsScriptCheckHandler();
  }

  async appsScriptCheckHandler() {
    this.versionAppsScript = await this.pmaService.getAppsScriptVersion();
    console.log('Version apps script:', this.versionAppsScript);
  }

  // Scheduled refresh of reports

  async schedulePrepare() {
    // Verify timezone is set
    if (!this.spreadsheetTimezoneName || this.spreadsheetTimezoneName === 'Unknown') {
      const message = 'The spreadsheet timezone is not set. | ' + this.supportLinkTimezone;
      this.pmaService.showAlert(message, true, 'top', 0, '', true, 'Click here for more information');
      return;
    }

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    // Get schedule
    try {
      const spreadsheetId = await this.reportsService.getSpreadsheetId();
      const spreadsheetData = await this.reportsService.getSchedledRefresh(spreadsheetId);

      // console.log('Spreadsheet data:', spreadsheetData);
      this.scheduleFormatted = spreadsheetData.refreshSchedule || 'none';
      this.planCode = spreadsheetData.planCode || 'none';
      this.emailConfig =
        spreadsheetData.email && spreadsheetData.email.sheet
          ? (spreadsheetData.email as EmailConfig)
          : this.emailConfigDefault;
      this.emailConfigSheets = await this.reportsService.getSheetNames();
    } catch (e) {
      console.log(e);
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.snackbar.open(messageFormatted, 'Close', {verticalPosition: 'top'});
    } finally {
      dialogRef.close();
    }

    // Begin editing configuration of scheduled refresh
    this.appState = AppState.SchedulingRefresh;
    this.reportPreview = null;
  }

  onScheduleSet(settings: any) {
    this.scheduleSet(settings);
    console.log('Scheduled refresh update:', settings);
  }

  async scheduleSet(settings: any) {
    // Scheduled refresh is implemented for all reports in the spreadsheet

    let triggerId = '';
    let isError = false;

    const dialogRef = this.dialog.open(ProgressComponent, {disableClose: true});

    // Need organizationId to update the trigger

    try {
      const organizationId = this.reportsService.reportList[0]['Organization ID'];
      const spreadsheetId = await this.reportsService.getSpreadsheetId();

      triggerId = await this.reportsService.setSchedledRefresh(
        spreadsheetId,
        organizationId,
        settings.scheduleFormatted,
        this.spreadsheetTimezoneName,
        this.pmaService.apiKey,
        settings.emailConfig
      );
    } catch (e) {
      console.log(e);
      isError = true;
      const messageFormatted = this.formatExceptionMessage(e.message);
      this.snackbar.open(messageFormatted, 'Close', {verticalPosition: 'top'});
    } finally {
      dialogRef.close();
    }

    // Done scheduling

    this.appState = AppState.None;

    // console.log('Scheduled refresh with triggerId:', triggerId);

    if (triggerId !== '') {
      if (settings.isEmailTest) {
        this.snackbar.open('Schedule updated. Testing refresh with email ...', null, {
          duration: 2000,
          verticalPosition: 'top',
        });
        await this.reportsService.testSchedledRefresh(triggerId);
      } else {
        this.snackbar.open('Schedule updated', null, {duration: 2000, verticalPosition: 'top'});
      }
    } else if (!isError) {
      this.snackbar.open('Failed to schedule refresh', 'Close', {verticalPosition: 'top'});
    }
  }

  // Track sheet usage in the database

  async usageUpdate(updateType: string, organizationId: string, connectors: string[], templateId?: string) {
    // Update sheet usage

    if (!environment.production) {
      // PRODUCTION
      return;
    }

    try {
      let spreadsheetId = '';
      let spreadsheetName = '';
      const spreadsheetOwner = await this.reportsService.getSpreadsheetOwner(); // Sheets only
      const spreadsheetEditors = await this.reportsService.getSpreadsheetEditors(); // Sheets only
      const platformSimplified = this.getPlatformSimplified();

      // Do not track usage for reports created in the hub
      if (platformSimplified === 'hub') {
        return;
      }

      switch (platformSimplified) {
        case 'hub':
          // There is no spreadsheetId or spreadsheetName

          spreadsheetId = 'hub';
          spreadsheetName = 'hub';
          break;

        case 'sheets':
          // Google sheets douments have a unique spreadsheetId

          spreadsheetId = await this.reportsService.getSpreadsheetId();
          spreadsheetName = await this.reportsService.getSpreadsheetName();
          break;

        case 'excel':
          // Excel documents do not provide a simple ID like Google Sheets documents, so create a unique ID by using:
          // 1. The unique user ID from the docuemnt URL (online Excel only)
          // 2. The unique sheet ID of the PMA config sheet

          // Get the latest document properties, since the workbook could have been renamed

          const documentUrlProperties = await this.pmaService.getDocumentProperties();

          // Get ID of config sheet

          const sheetId = await this.reportsService.getConfigSheetId();
          spreadsheetId = sheetId.replace('{', '').replace('}', '').replace(/-/g, '');

          // Extract info from the document URL

          if (documentUrlProperties.indexOf('https://d.docs.live.net/') > -1) {
            // Online document. Extract userId and filename from URL:  E.G.  https://d.docs.live.net/8571a4844e1c449e/Book1.xlsx

            let userId = '';
            const pieces = documentUrlProperties.replace('https://d.docs.live.net/', '').split('/');

            if (pieces.length === 2) {
              userId = pieces[0]; // '8571a4844e1c449e'
              spreadsheetName = pieces[1]; // 'Book1.xlsx'
            }

            // For online documents, include userId in the spreadsheetId in order to construct the document link later

            spreadsheetId = spreadsheetId + '-' + userId;
          } else if (documentUrlProperties.indexOf(':\\') > -1) {
            // Desktop, saved document. Extract the filename (final component of file path):  E.G.  M:\Marketplace\eBay\eBay Weekly Sales PMA.xlsx

            const index = documentUrlProperties.lastIndexOf('\\');
            if (index > -1) {
              spreadsheetName = 'Desktop: ' + documentUrlProperties.substr(index + 1); // 'Desktop: eBay Weekly Sales PMA.xlsx'
            } else {
              spreadsheetName = 'Desktop: ' + documentUrlProperties;
            }
          } else if (documentUrlProperties === '') {
            // Desktop, unsaved document. The document URL will be blank, so use a proxy ID for this session

            spreadsheetName = 'Desktop unsaved:' + this.pmaService.getGuidReportId();
          }

          // URL encode spreadsheetId since it will be used in request URL

          spreadsheetName = decodeURI(spreadsheetName);
          // console.log("Document URL, spreadsheetId, spreadsheetName:", documentUrlProperties, spreadsheetId, spreadsheetName);
          spreadsheetId = encodeURIComponent(spreadsheetId);
          break;
      }

      // Make the update, passing spreadsheetId and organizationId in the request URL
      const usageData = {
        updateType,
        platform: platformSimplified,
        spreadsheetName,
        spreadsheetOwner,
        spreadsheetEditors,
        connectors,
        templateId: templateId ? templateId : '',
      };

      const endpoint = 'http-sheets/' + spreadsheetId + '/usage?organizationId=' + organizationId;
      const url = this.pmaService.backend + endpoint;

      // console.log('Usage update:', spreadsheetId, usageData, url);

      await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + this.pmaService.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(usageData),
      });
    } catch (error) {
      console.log('usageUpdate error:', error);
    }
  }

  async usageUpdateTemplate(organizationId: string, connectors: string[], templateId: string) {
    await this.usageUpdate('update', organizationId, connectors, templateId);
  }

  // Utility

  formatExceptionMessage(exceptionMessage: string) {
    return exceptionMessage.replace('SpreadsheetApp.', '');
  }

  // Testing

  setCookie(cname, cvalue, exdays) {
    const d = new Date();
    d.setTime(d.getTime() + exdays * 24 * 60 * 60 * 1000);
    const expires = 'expires=' + d.toUTCString();
    document.cookie = cname + '=' + cvalue + ';' + expires + ';path=/';
  }

  async testMisc() {
    // Test getting report definitions from external spreadsheet

    const sourceSpeadsheetId = '1KW8A2yk00hy7YhI758vswza0z9WBYO-mm5vDEDoBLm8';
    const reportsList = await this.reportsService.getReportsList(sourceSpeadsheetId);
    console.log('Template reports external:', reportsList);

    // Test spreadsheet timezone for sheets
    /*
    const spreadsheetTimezoneName = await this.pmaService.getSpreadsheetTimeZone();
    console.log('Spreadsheet timezone name', spreadsheetTimezoneName);
    */

    // Test query for template MERGED sheet
    /*
    const formulaMerged = '=QUERY({FacebookAds!A1:E;MicrosoftAds!A2:E}, "where Col1 is not null")';
    this.reportsService.addTemplateMerged('AllSources', formulaMerged);
    return;
    */

    // Test cookies
    // The HTML5 sandbox attribute prevents an iframe from reading/writing cookies. This is true for both same-origin and cross-origin iframes.
    // Same-origin iframes can make requests with cookies ?
    /*
    try {
      document.cookie = "test1=Hello";
      document.cookie = "test2=World";

      //window.parent.document.cookie  = "test1=Hello";
      //this.setCookie('test1', 'HelloW', 30);

      var x = document.cookie;
      console.log('Cookies', x);

      const cookieValue = document.cookie
        .split('; ')
        .find(row => row.startsWith('test2'))
        .split('=')[1];

      console.log('cookieValue', cookieValue);
      alert(cookieValue);
    }
    catch(e) {
      console.log('Cookie exception:', e);
    }
    */

    // Test Excel document properties
    /*
    await Excel.run(async context => {
        var docProperties = context.workbook.properties;

        docProperties.load(['title', 'author', 'comments', 'company', 'creationDate', 'keywords', 'lastAuthor', 'subject']);
        //docProperties.author = "Alex";
        await context.sync();

        //console.log('Excel document properties:', docProperties);
        console.log('Excel document properties JSON:', docProperties.toJSON());
        //console.log('Excel workbook JSON:', context.workbook.toJSON());
    })

    // Test Excel document settings

    await Excel.run(async context => {
      var settings = context.workbook.settings;

      settings.add("NeedsReview", true);
      var needsReview = settings.getItem("NeedsReview");
      needsReview.load("value");

      await context.sync();
      //console.log('Excel document settings, workbook needs review:' + needsReview.value);
    });

    // Test Excel document properties (Common API)

    try {
      console.log('Office host:', Office.context.host);
      //console.log('Office document:', Office.context.document);
      //console.log('Office document mode:', Office.context.document.mode);
      //console.log('Office document url:', Office.context.document.url); // WTF
      //console.log('Office document url string:', Office.context.document.url.toString()); // WTF

      console.log('getDocumentUrl:');
      const documentURL = await this.pmaService.getDocumentUrl();
      console.log(documentURL);

      console.info('getDocumentProperties:');
      const documentProps = await this.pmaService.getDocumentProperties();
      console.log(documentProps);
    }
    catch(e) {
      console.log('WTF', e);
    }
    */
  }
}
