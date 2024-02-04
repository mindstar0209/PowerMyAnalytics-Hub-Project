import {Component, ElementRef, OnInit, ViewChild} from '@angular/core';
import {Select, Store} from '@ngxs/store';
import {combineLatest, Observable, of} from 'rxjs';
import {catchError, distinctUntilChanged, filter, map, switchMap, takeUntil, tap} from 'rxjs/operators';
import {BaseComponent} from '@shared/components/base/base.component';
import {ConfirmDialogComponent} from '@shared/components/confirm-dialog/confirm-dialog.component';
import {DomSanitizer, SafeUrl} from '@angular/platform-browser';
import {TranslocoService} from '@ngneat/transloco';
import {currencies} from '@pma/shared/utils/currencies/currencies';
import {toShortString} from '@pma/shared/utils/date/date';
import {AgGridAngular} from 'ag-grid-angular';
import {MatTableDataSource} from '@angular/material/table';
import {MatPaginator} from '@angular/material/paginator';
import {MatSort} from '@angular/material/sort';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatDialog, MatDialogRef} from '@angular/material/dialog';
import {OrganizationsState} from '@store/organizations/organizations.state';
import {OrganizationModel} from '@pma/shared/types/organization';
import {UserModel} from '@pma/shared/types/user';
import {ConnectorsStateModel} from '@core/store/connectors/connectors.state';
import {ConnectorModel} from '@pma/shared/types/connector/connector.model';
import {Report, ReportDefinitionModel, ReportGroupModel, ReportPreview} from '@pma/shared/types/reports';
import {ReportsStateModel} from '@core/store/reports/reports.state';
import {
  AddReport,
  AssignReportGroup,
  AssignReportGroupMultiple,
  CreateReportGroup,
  DeleteReportGroup,
  LogReportExecution,
  RemoveReport,
  RenameReportGroup,
  UpdateReport,
  UpdateReportDateRange,
} from '@core/store/reports/reports.actions';
import {
  AccountComponent,
  APIDataModel,
  ClearDataAction,
  ClearReportAction,
  ClearSubTitlesAction,
  ConfigComponent,
  ConnectorsComponent,
  DatesComponent,
  FieldsComponent,
  FiltersComponent,
  GetConnectorsAction,
  GetFilters,
  GetOrganizationsAction,
  OptionsComponent,
  PMAService,
  ReportModel,
  ReportsService,
  SetAccountAction,
  SetActiveTab,
  SetConfigAction,
  SetConnectorAction,
  SetDateRangeAction,
  SetFieldsAction,
  SetFiltersAction,
  SetOptionsAction,
  SetOrganizationAction,
  SubTitlesModel,
} from '@sheets';
import {ProgressComponent} from 'src/app/components/progress/progress.component';
import {ExportsStateModel} from '@core/store/exports/exports.state';
import {ExportModel} from '@pma/shared/types/exports';
import {UpdateExportReportsDeleted} from '@core/store/exports/exports.actions';
import {omit} from 'lodash';
import {connectorsGoogle} from '@pma/shared/utils/connectors/connectors';
import {TemplateDataExplorer, TemplateDataExplorerReport} from '@pma/shared/types/template/template.interface';
import 'ag-grid-enterprise';
import {GridOptions} from 'ag-grid-enterprise';

type PageState = 'reportList' | 'reportGroups' | 'reportSummary' | 'reportEdit';
type RequestState = 'requestNone' | 'requestStarted' | 'requestError' | 'requestData';

interface ReportData {
  status: string;
  header: string;
  schema: any;
  data: any;
}

interface ReportDataResponse {
  isError: boolean;
  message: string;
  reportId: string;
  reportName: string;
  executionId?: string;
  reportData?: ReportData;
}

interface ReportErrorWithLink {
  textBefore: string;
  textAfter: string;
  url: string;
  urlLabel: string;
}

@Component({
  selector: 'app-hub-sheets',
  templateUrl: './hub.component.html',
  styleUrls: ['./hub.component.scss'],
})
export class HubSheetsComponent extends BaseComponent implements OnInit {
  @Select(OrganizationsState.selected) organization$: Observable<OrganizationModel>;
  @Select(state => state.auth.user) user$: Observable<UserModel>;
  @Select(state => state.connectors) connectors$: Observable<ConnectorsStateModel>;
  @Select(state => state.reports) reportsData$: Observable<ReportsStateModel>;
  @Select(state => state.exports) exportsData$: Observable<ExportsStateModel>;

  // Report editing
  @Select(state => state.data) apiData$: Observable<APIDataModel>;
  @Select(state => state.report) report$: Observable<ReportModel>;
  @Select(state => state.subTitles) subTitles$: Observable<SubTitlesModel>;

  @ViewChild('inputGroupName', {static: false}) input: ElementRef;

  loaderDialog: MatDialogRef<ProgressComponent>;
  translationPathRoot = 'organizations.organization.integrations.hub.';

  // Page state
  pageState: PageState = 'reportList';
  isReportLoadingEdit = false;
  isReportPreview = false;
  isReportPreviewFullScreen = false;

  // Report request state
  requestState: RequestState = 'requestNone';
  requestErrorMessage = '';
  requestErrorWithLink: ReportErrorWithLink;
  reportCsvName = 'export';

  // Current organization and user
  organizationId;
  connectionsCount = 0;
  user: UserModel;
  userIsOwner = false;

  // Reports and report groups
  reports: ReportDefinitionModel[] = [];
  reportsFiltered: ReportDefinitionModel[] = [];
  groups: ReportGroupModel[] = [];
  groupMainName = 'Main';
  groupMainId: string;

  // Create template reports in selected report group based on existing report
  templateGroups: ReportGroupModel[] = [];
  templateGroupIdSelected = '';
  templateIdSelected = '';
  templateReportId = '';

  // Reports table
  @ViewChild(MatSort, {static: false}) sort;
  @ViewChild(MatPaginator, {static: false}) paginator: MatPaginator;
  dataSource: MatTableDataSource<ReportDefinitionModel>;
  displayedColumns: string[] = ['group', 'name', 'connector', 'owner', 'createdAt', 'updatedAt', 'actions'];
  isInitialList = true;

  // Reports table filters
  filterSearch = '';
  filterGroupId = '';

  filterConnectorType = '';
  connectorsFiltered: ConnectorModel[] = [];

  filterUser = 'organization';
  filterUserOptions: any[] = [
    {name: 'Owned by anyone', value: 'organization'},
    {name: 'Owned by me', value: 'owner'},
    {name: 'Not owned by me', value: 'ownerNot'},
  ];

  // Report group management
  editGroupName = '';

  // Report summary
  reportSummary: ReportPreview;

  // Report editing
  reportEditState: string;
  reportEditId: string;
  reportName = 'Unnamed';
  report: ReportModel; // Report model during editing
  apiData: APIDataModel = null;
  subTitles: any;

  // Report editing panels
  panels = [
    {
      id: 'connectors',
      title: 'Connector',
      component: ConnectorsComponent,
      panelIsDisabled: () => !this.report,
    },
    {
      id: 'account',
      title: 'Data Account',
      component: AccountComponent,
      panelIsDisabled: () => !this.report.connector,
    },
    {
      id: 'config',
      title: 'Configure',
      component: ConfigComponent,
      panelIsDisabled: () => !this.report.organizationId || !this.report.accountId,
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
      panelIsDisabled: () => !this.report || !this.report.dateRange,
    },
    {
      id: 'filters',
      title: 'Filter',
      component: FiltersComponent,
      panelIsDisabled: () => !this.report || !this.report.fields,
    },
    {
      id: 'options',
      title: 'Options',
      component: OptionsComponent,
      panelIsDisabled: () => !this.report || !this.report.fields,
    },
  ];

  // Report data AG Grid
  @ViewChild('agGrid') agGrid: AgGridAngular;

  private gridApi;
  private gridColumnApi;

  agGridCcolumnDefsDefault = {
    flex: 1,
    cellClass: 'number-cell',
    resizable: true,
  };

  agGridColumnDefs = [];
  agGridRowData = [];
  agGridAllowRowSelection = false;

  agGridOptions: GridOptions = {
    // General properties
    pagination: true,
    rowSelection: 'single',

    // Clipboard properties
    suppressCopyRowsToClipboard: true, // Required to copy a single cell
    enableCellTextSelection: false, // When this is set to true, the clipboard service is disabled, meaning Ctrl-C won't copy, but the context menu will copy

    // Charting
    enableCharts: true,
    enableRangeSelection: true,

    // Sidebar
    sideBar: {
      toolPanels: ['filters', 'columns'],
      hiddenByDefault: false,
      // defaultToolPanel: 'filters', // Panels are closed initially when no value is provided
      // position: 'right'
    },

    // Status bar with aggregations
    statusBar: {
      statusPanels: [
        {
          statusPanel: 'agAggregationComponent',
          statusPanelParams: {
            aggFuncs: ['min', 'max', 'avg', 'sum'], // possible values are: 'count', 'sum', 'min', 'max', 'avg'
          },
        },
      ],
    },

    // Events
    // onRowClicked: event => console.log('A row was clicked'),
    // onColumnResized: event => console.log('A column was resized'),
    // cellClicked: event => console.log('A cell was cliked:', event),
  };

  // Report data
  reportHeaderText = '';
  reportHeaderTextDateRange = '';
  reportData: ReportData;

  fieldsDecimal: string[] = [];
  currencySymbol = '$';

  // Sheets iFrame TODO Remove
  // iframeUrlOrigin = 'https://localhost:3000'; // Test
  iframeUrlOrigin = 'https://pma-sheets.web.app';
  sanitizedIframeUrl$: Observable<SafeUrl>;

  // Exports
  exports: ExportModel[] = [];
  isDeleteExportsForReport = true; // Wwhether to delete the exports that depend on a deleted report

  // Templates
  templates: TemplateDataExplorer[] = [];
  templatesForConnector: TemplateDataExplorer[] = [];
  reportNameError = false;

  constructor(
    private sanitizer: DomSanitizer,
    private store: Store,
    private transloco: TranslocoService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog,
    public reportsService: ReportsService,
    public pmaService: PMAService
  ) {
    super();
  }

  ngOnInit() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    this.initSubscribeReports();
    this.initSubscribeReportEdit();
    // this.initSubscribeReportEditIframe();
    this.initSubscibeExports();

    this.pmaService.snackbar = this.snackBar;
    this.loaderDialog.close();
  }

  initSubscribeReportEditIframe() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Observable of sanitized iframe URL
    this.sanitizedIframeUrl$ = this.user$.pipe(
      filter(Boolean),
      distinctUntilChanged(),
      map((user: UserModel) => {
        // Sanitize the iframe URL
        const url = this.iframeUrlOrigin + '/?platform=hub&apiKey=' + user.apiToken;
        const urlSanitized = this.sanitizer.bypassSecurityTrustResourceUrl(url);
        // console.log('iframe URL sanitized:', urlSanitized);
        return urlSanitized;
      }),
      takeUntil(this.ngUnsubscribe)
    );

    // Listen for data posted by child iframe
    window.addEventListener(
      'message',
      event => {
        // console.log('Received message from iframe (JSON):', event);

        // Only trust data from a specific sender
        if (event.origin !== this.iframeUrlOrigin) {
          console.log('Received message from untrusted source:', event.origin);
          return;
        }

        // Handle message from iframe, either a status update or report data
        const messageData = JSON.parse(event.data);
        // console.log('Received message from iframe (OBJECT):', messageData);

        if ('status' in messageData) {
          switch (messageData.status) {
            case 'requestStart':
              this.requestState = 'requestStarted';
              break;

            case 'requestError':
              // Report request error
              this.requestState = 'requestError';
              this.requestErrorMessage = 'Error: ' + messageData.message;
              break;

            case 'requestData':
              // Report data received, acknowledge receipt
              // console.log('Acknowledge receipt of report data');
              (event.source as WindowProxy).postMessage('I received the report data. Thanks.', event.origin);

              // Prepare report data
              this.reportData = JSON.parse(event.data) as ReportData;
              this.prepareData({} as ReportDefinitionModel);
              this.requestState = 'requestData';
              break;
          }
        }
      },
      false
    );
    this.loaderDialog.close();
  }

  initSubscribeReports() {
    // Get current user
    this.user$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((user: UserModel) => {
          this.user = user;

          // Set API token
          this.pmaService.apiKey = this.user.apiToken;
          // console.log('Set API token:', this.pmaService.apiKey);

          // Get core report data
          this.store.dispatch([GetConnectorsAction, GetOrganizationsAction, GetFilters]);
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get user role
    this.organization$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((organization: OrganizationModel) => {
          this.organizationId = organization.id;
          this.connectionsCount = organization.connections.size;

          if (this.user && this.user.uid in organization.users) {
            if (organization.users[this.user.uid] === 'owner') {
              this.userIsOwner = true;
            }
          }

          // Track platform and organization in PMA service
          this.pmaService.platform = 'hub';
          this.pmaService.organizationId = this.organizationId;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get active connectors sorted alphabetically
    this.connectors$
      .pipe(
        filter(state => state && state.isInitialized),
        map(state => state.collection),
        tap((connectors: ConnectorModel[]) => {
          this.connectorsFiltered = connectors
            .filter(c => c.provider !== 'google' || connectorsGoogle.findIndex(g => g === c.type) > -1)
            .sort((a, b) => (a.title.toLowerCase() > b.title.toLowerCase() ? 1 : -1));
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Get reports and report groups
    this.reportsData$
      .pipe(
        filter((state: ReportsStateModel) => state && state.isInitialized && state.isInitializedGroups),
        distinctUntilChanged(),
        tap((state: ReportsStateModel) => {
          // console.log('Reports state:', state, state.reports.length);

          this.groups = [];
          state.reportGroups.map(group => this.groups.push(Object.assign({}, group)));
          this.groups.sort((a, b) => (a.groupName.toLowerCase() > b.groupName.toLowerCase() ? 1 : -1));
          // console.log('Groups:', this.groups);

          this.reports = [];
          state.reports.map(report => this.reports.push(Object.assign({}, report)));

          // Create 'Main' report group if it doesn't exist
          const groupMain = this.groups.find(g => g.groupName === this.groupMainName);
          if (!groupMain) {
            console.log('Create "Main" report group, existing groups:', this.groups);
            this.store.dispatch(new CreateReportGroup(this.organizationId, this.groupMainName));
          } else {
            this.groupMainId = groupMain.id;
            this.assignGroup();
          }

          // Ensure all report properties are defined
          this.ensureReportProperties();

          if (this.pageState === 'reportList') {
            this.filterReports();
          }
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();

    // Templates
    this.reportsData$
      .pipe(
        filter(state => state && state.isInitializedTemplates),
        distinctUntilChanged(),
        tap((state: ReportsStateModel) => {
          // console.log('Templates:', state.reportTemplates);
          this.templates = state.reportTemplates;
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  ensureReportProperties() {
    // Ensure new report properties are defined
    this.reports.forEach(r => {
      if (r.options.showReadableDates === undefined) {
        r.options = Object.assign({}, r.options);
        r.options.showReadableDates = true;
      }
    });
  }

  initSubscribeReportEdit() {
    // Subscribe to api data changes
    this.apiData$.subscribe(apiData => {
      this.apiData = apiData;
      // console.log('API state:', this.apiData);
    });

    // Subscribe to report model changes
    this.report$.subscribe(report => {
      this.report = report;
      // console.log('Report state:', this.report);
    });

    // Subscribe to report sub-title changes
    this.subTitles$.subscribe(subTitles => {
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
  }

  initSubscibeExports() {
    // Get exports
    this.exportsData$
      .pipe(
        filter(Boolean),
        distinctUntilChanged(),
        tap((exportState: ExportsStateModel) => {
          this.exports = [];
          exportState.exports.map(e => {
            const ex = Object.assign({}, e);
            this.exports.push(ex);
          });
        }),
        takeUntil(this.ngUnsubscribe)
      )
      .subscribe();
  }

  prepareData(report: ReportDefinitionModel) {
    // Prepare data
    // console.log('Report data:', this.reportData);

    // Distinguish decimal versus integer metrics by looking at values in first few values
    this.fieldsDecimal = [];
    this.reportData.schema.forEach((f: any, index: number) => {
      if (
        f.semantics &&
        f.semantics.conceptType === 'METRIC' &&
        (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')
      ) {
        // Sample first few values
        let isDecimal = false;
        const rowsCountSample = 3;

        for (let i = 0; i < rowsCountSample; i++) {
          if (
            this.reportData.data.length > i &&
            this.reportData.data[i][f.name] &&
            this.reportData.data[i][f.name].toString().indexOf('.') !== -1
          ) {
            isDecimal = true;
            break;
          }
        }

        if (isDecimal) {
          this.fieldsDecimal.push(f.name);
        }
      }
    });

    // Build column definitions
    this.agGridColumnDefs = this.reportData.schema.map((f: any, index: number) => {
      // Default formatter, handling null values
      let valueFormatter = params => params.value || '';

      // Custom formatters
      if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
        // Dates were alredy formatted on Sheets side
      } else if (f.semantics && f.semantics.semanticGroup === 'CURRENCY') {
        // Format currency
        valueFormatter = this.formatterMetricCurrency.bind(this);
        const countryCode = f.semantics.semanticType.replace('CURRENCY_', '');
        this.currencySymbol = currencies[countryCode].symbol;
      } else if (
        f.semantics &&
        f.semantics.conceptType === 'METRIC' &&
        (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')
      ) {
        // Format metrics
        if (f.semantics && f.semantics.semanticType && f.semantics.semanticType === 'PERCENT') {
          valueFormatter = this.formatterMetricPercent.bind(this);
        } else {
          valueFormatter = this.formatterMetric.bind(this);
        }
      }

      return {
        field: f.name,
        headerName: this.cleanFieldName(f, true),
        valueFormatter,
        sortable: true,
        filter: true,
        checkboxSelection: this.agGridAllowRowSelection && index === 0,
      };
    });

    this.agGridRowData = this.reportData.data;
    this.reportHeaderText = report.name;
    this.reportHeaderTextDateRange =
      ' (' + this.reportData.header.replace('Report between ', '').replace('and', 'to') + ')';
  }

  formatterMetric(params) {
    if (params.value) {
      // Format decimals
      if (this.fieldsDecimal.indexOf(params.colDef.field) > -1) {
        // Format percents to 3 decimals, otherwise format to 2 decimals
        const f = this.reportData.schema.find(field => field.name === params.colDef.field);

        if (f && f.semantics && f.semantics.semanticType && f.semantics.semanticType === 'PERCENT') {
          return (params.value * 100).toFixed(2);
        } else {
          return params.value.toFixed(2);
        }
      } else {
        return params.value;
      }
    }

    return '';
  }

  formatterMetricCurrency(params) {
    let formatted = this.formatterMetric(params);
    if (formatted !== '') {
      formatted = this.currencySymbol + formatted;
    }

    return formatted;
  }

  formatterMetricPercent(params) {
    let formatted = this.formatterMetric(params);
    if (formatted !== '') {
      formatted = formatted + '%';
    }

    return formatted;
  }

  cleanFieldName(field: any, isShortened: boolean) {
    // Remove table names from field label
    let fieldNew = (
      field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label
    ).replace(' [collection]', '');

    // Optionally truncate the field name for the mat-chip-list so that the 'delete' button is visibile
    if (isShortened) {
      fieldNew = fieldNew.substr(0, 40);
    }

    return fieldNew;
  }

  onGridReady(params) {
    // console.log('onGridReady', params);
    this.gridApi = params.api;
    this.gridColumnApi = params.columnApi;
  }

  onExport(exportTo: string) {
    const fileExtension = exportTo === 'csv' ? '.csv' : '.xlsx';
    const params = {
      fileName: this.reportCsvName + fileExtension,
      suppressQuotes: false,
    };

    // console.log('Export params:', params);
    if (exportTo === 'csv') {
      this.gridApi.exportDataAsCsv(params);
    } else {
      this.gridApi.exportDataAsExcel(params);
    }
  }

  getSelectedRows(): void {
    const selectedNodes = this.agGrid.api.getSelectedNodes();
    const selectedData = selectedNodes.map(node => node.data);
    console.log('Selected nodes:', selectedData);
  }

  // Report list

  filterReports() {
    // Filter reports by user, search string, connector, and group
    this.reportsFiltered = this.reports;

    // Filter on search string
    if (this.filterSearch !== '') {
      const filterSearchClean = this.filterSearch.toLowerCase();
      this.reportsFiltered = this.reports.filter(r =>
        [r.name, r.connector].some(s => s.toLowerCase().indexOf(filterSearchClean) > -1)
      );
    }

    // Filter on user
    if (this.filterUser !== 'organization') {
      switch (this.filterUser) {
        case 'owner':
          if (this.user) {
            this.reportsFiltered = this.reportsFiltered.filter(r => r.ownerEmail === this.user.email);
          }
          break;

        case 'ownerNot':
          if (this.user) {
            this.reportsFiltered = this.reportsFiltered.filter(r => r.ownerEmail !== this.user.email);
          }
          break;
      }
    }

    // Filter on connector
    if (this.filterConnectorType !== '') {
      this.reportsFiltered = this.reportsFiltered.filter(r => r.connector === this.filterConnectorType);
    }

    // Filter on group
    if (this.isInitialList) {
      // Default to Main group initially
      this.filterGroupId = this.groupMainId;
    }
    if (this.filterGroupId !== '') {
      this.reportsFiltered = this.reportsFiltered.filter(r => r.groupId === this.filterGroupId);
    }

    // Build table datasource
    this.dataSource = new MatTableDataSource(this.reportsFiltered);
    this.dataSource.sort = this.sort;
    this.dataSource.sortingDataAccessor = this.getSortingDataAccessor();
    // console.log('Datasource:', this.dataSource, this.dataSource.sort);

    // Initial list state
    if (this.isInitialList) {
      this.isInitialList = false;
      this.sortNatural();
    }
  }

  sortNatural() {
    // Sort by group when showing all groups, or by name when showing a specfic group
    if (this.filterGroupId === '') {
      this.sortBy('group');
    } else {
      this.sortBy('name');
    }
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
    return (data: ReportDefinitionModel, sortHeaderId: string) => {
      switch (sortHeaderId) {
        case 'id':
          return data.id;
        case 'group':
          return data.groupName;
        case 'name':
          return data.name;
        case 'connector':
          return data.connector;
        case 'owner':
          return data.ownerDisplayName;
        case 'createdAt':
          return data.createdAt;
        case 'updatedAt':
          return data.updatedAt;
        default:
          return data[sortHeaderId];
      }
    };
  }

  // Report group management

  manageGroupsToggle() {
    // Toggle group management
    if (this.pageState === 'reportGroups') {
      this.pageState = 'reportList';
    } else {
      this.pageState = 'reportGroups';
    }

    if (this.pageState === 'reportGroups') {
      // Begin management
      if (this.filterGroupId === '') {
        // Select a group other than 'ALL'
        this.filterGroupId = this.groupMainId;
      }

      // Set selected group name for editing after delay
      setTimeout(() => {
        this.changeGroup();
      }, 100);
    } else if (this.pageState === 'reportList') {
      // End management, so select group 'ALL'
      this.filterGroupId = '';
      this.filterReports();
    }

    // Template
    this.templateCancel();
  }

  assignGroup() {
    this.reports.forEach(r => {
      const group = this.groups.find(g => g.id === r.groupId);
      r.groupName = group ? group.groupName : 'Unknown';
    });
  }

  changeGroup() {
    if (this.pageState === 'reportGroups') {
      if (this.filterGroupId === this.groupMainId) {
        this.input.nativeElement.value = '';
      } else {
        const groupSelected = this.groups.find(g => g.id === this.filterGroupId);
        this.input.nativeElement.value = groupSelected.groupName;
        this.input.nativeElement.focus();
      }
    } else {
      this.filterReports();
      this.sortNatural();

      const groupSelected = this.groups.find(g => g.id === this.filterGroupId);
      console.log('Group selected:', groupSelected);
    }
  }

  assignReportGroup(report: ReportDefinitionModel, groupId: string) {
    return this.store.dispatch(new AssignReportGroup(report.id, groupId));
  }

  isValidGroupName(): boolean {
    // Ensure group name is unique and not blank
    const groupSameName = this.groups.find(g => g.groupName === this.editGroupName);

    // console.log('isValidGroupName:', this.editGroupName, groupSameName);
    if (groupSameName || this.editGroupName.replace(/\s/g, '') === '') {
      return false;
    }

    return true;
  }

  createGroup() {
    if (!this.isValidGroupName()) {
      const message = this.transloco.translate(this.translationPathRoot + 'groupNameUnique');
      this.snackBar.open(message, null, {duration: 3000});
      return;
    }

    if (this.editGroupName.replace(/\s/g, '') !== '') {
      this.store.dispatch(new CreateReportGroup(this.organizationId, this.editGroupName));
      this.input.nativeElement.value = '';

      const message = this.transloco.translate(this.translationPathRoot + 'groupCreated');
      this.snackBar.open(message, null, {duration: 3000});
    }
  }

  groupRename() {
    let message;

    if (!this.isValidGroupName()) {
      message = this.transloco.translate(this.translationPathRoot + 'groupNameUnique');
      this.snackBar.open(message, null, {duration: 3000});
      return;
    }

    this.store.dispatch(new RenameReportGroup(this.filterGroupId, this.editGroupName));
    this.input.nativeElement.value = '';

    message = this.transloco.translate(this.translationPathRoot + 'groupRenamed');
    this.snackBar.open(message, null, {duration: 3000});
  }

  groupDelete() {
    // Get group
    const group = this.groups.find(g => g.id === this.filterGroupId);

    // Get reports that must be moved out of the group
    const reportsToMove = this.reports.filter(r => r.groupId === this.filterGroupId);

    // Confirm delete, possibly warning about exports which are using the group
    const title = this.transloco.translate(this.translationPathRoot + 'reportDeleteGroupConfirm', {
      name: group.groupName,
    });

    let message = '';
    const exportsUsingReport = this.exports.filter(e => e.reportOrGroup === 'group' && e.report === this.filterGroupId);
    if (exportsUsingReport.length > 0) {
      const translation = this.isDeleteExportsForReport
        ? 'reportDeleteGroupConfirmExportsDelete'
        : 'reportDeleteGroupConfirmExports';
      message = this.transloco.translate(this.translationPathRoot + translation, {
        exportsCount: exportsUsingReport.length,
      });
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new DeleteReportGroup(this.filterGroupId))),
        switchMap(() => {
          // Mark affected exports with error status
          if (exportsUsingReport.length === 0) {
            return of({});
          } else {
            return this.store.dispatch(
              new UpdateExportReportsDeleted(
                exportsUsingReport.map(e => e.id),
                this.isDeleteExportsForReport,
                'group',
                group.groupName
              )
            );
          }
        }),
        switchMap(() => {
          // Move all reports in the deleted group to the 'Main' group
          if (reportsToMove.length === 0) {
            return of({});
          } else {
            return this.store.dispatch(
              new AssignReportGroupMultiple(
                reportsToMove.map(r => r.id),
                this.groupMainId
              )
            );
          }
        }),
        tap(() => {
          dialogRef.close();

          // Show message
          message = this.transloco.translate(this.translationPathRoot + 'reportDeleteGroupDone');
          if (reportsToMove.length > 0) {
            message = this.transloco.translate(this.translationPathRoot + 'reportDeleteGroupDoneWithMove', {
              count: reportsToMove.length,
            });
          }

          this.snackBar.open(message, null, {duration: 3000});

          // Reset group editing
          this.filterGroupId = this.groupMainId;
          this.input.nativeElement.value = '';
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  // Reports create/edit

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
  countExistingReportName(name: string) {
    return this.reports.filter(r => r.name === name).length;
  }
  reportCreate() {
    // Begin report creation by resetting the report/api states
    this.reportName = 'Unnamed';
    this.store.dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
    this.store.dispatch(new SetActiveTab('connectors'));
    this.reportName =
      this.countExistingReportName(this.reportName) == 0
        ? this.reportName
        : `${this.reportName}_${this.countExistingReportName(this.reportName) + 1}`;
    this.pageState = 'reportEdit';
    this.reportEditState = 'create';
  }

  reportEdit(report: ReportDefinitionModel) {
    // Set name
    this.reportName = report.name;

    // Set connector
    const connector = this.apiData.connectors.find(c => c.type === report.connector);

    // Set date range
    let start = this.pmaService.getDateFromString(report.dateRange.dateStart);
    let end = this.pmaService.getDateFromString(report.dateRange.dateEnd);

    if (report.dateRange.dateRangeName !== 'Custom') {
      const dateRange = this.pmaService.getDateRange(
        report.dateRange.dateRangeName,
        start,
        report.dateRange.isIncludeToday
      );
      start = dateRange.start;
      end = dateRange.end;
    }

    // Begin report editing by clearing the report/api states
    this.store.dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);

    // Load report
    this.pageState = 'reportEdit';
    this.isReportLoadingEdit = true;
    this.reportEditState = 'edit';
    this.reportEditId = report.id;
    this.validateReportName();
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });

    this.store
      .dispatch(new SetConnectorAction(connector))
      .pipe(
        switchMap(() => this.store.dispatch(new SetOrganizationAction(report.organizationId))),
        switchMap(() => this.store.dispatch(new SetAccountAction(report.accountId))),
        switchMap(() =>
          this.store.dispatch(
            new SetDateRangeAction(start, end, report.dateRange.isIncludeToday, report.dateRange.dateRangeName)
          )
        ),
        switchMap(() => this.store.dispatch(new SetConfigAction(report.config))),
        switchMap(() => this.store.dispatch(new SetFieldsAction(report.fields))),
        switchMap(() => this.store.dispatch(new SetFiltersAction(report.filters))),
        switchMap(() =>
          this.store.dispatch(
            new SetOptionsAction(
              report.options.limit,
              report.options.orderBy,
              report.options.descending,
              report.options.showHeader,
              report.options.showHeaderColumns,
              report.options.showAllTimeValues,
              report.options.showNoData,
              report.options.showGridLines,
              report.options.showReadableDates
            )
          )
        )
      )
      .subscribe({
        next: event => {
          // console.log('Loading event: ', event);
        },
        error: error => {
          // console.log('Loading error: ', error),
          this.loaderDialog.close();

          this.isReportLoadingEdit = false;
          this.snackBar.open(error.message, 'Close', {verticalPosition: 'top'});
        },
        complete: () => {
          // console.log('Loading complete');
          this.loaderDialog.close();

          this.isReportLoadingEdit = false;
          this.store.dispatch(new SetActiveTab('fields'));
        },
      });
  }

  reportListBack() {
    this.pageState = 'reportList';
    this.isReportPreview = false;
    this.isReportPreviewFullScreen = false;
  }

  async reportCancel() {
    this.reportListBack();
  }

  reportDelete(report: ReportDefinitionModel) {
    const title = this.transloco.translate(this.translationPathRoot + 'reportDeleteConfirm', {name: report.name});

    // Check for exports which are using the report
    let message = '';
    const exportsUsingReport = this.exports.filter(e => e.reportOrGroup === 'report' && e.report === report.id);
    if (exportsUsingReport.length > 0) {
      const translation = this.isDeleteExportsForReport
        ? 'reportDeleteConfirmExportsDelete'
        : 'reportDeleteConfirmExports';
      message = this.transloco.translate(this.translationPathRoot + translation, {
        exportsCount: exportsUsingReport.length,
      });
    }

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title, content: message}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new RemoveReport(report.id))),
        switchMap(() => {
          if (exportsUsingReport.length === 0) {
            return of({});
          } else {
            return this.store.dispatch(
              new UpdateExportReportsDeleted(
                exportsUsingReport.map(e => e.id),
                this.isDeleteExportsForReport,
                'report',
                report.name
              )
            );
          }
        }),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'reportDeleteDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  reportCanSave(): boolean {
    if (
      this.isReportLoadingEdit ||
      !this.report ||
      !this.report.connector ||
      !this.report.config ||
      !this.report.fields ||
      !this.report.options ||
      !this.report.options.orderBy
    ) {
      return false;
    }
    return true;
  }

  reportCanRefreshDuringEdit(): boolean {
    // Can the user refresh the report data while editing
    if (!this.reportCanSave() || this.requestState === 'requestStarted') {
      return false;
    }
    return true;
  }

  reportListIsHidden(): boolean {
    if (
      this.pageState !== 'reportList' ||
      !this.dataSource ||
      (this.dataSource.data && this.dataSource.data.length === 0) ||
      this.isReportPreviewFullScreen
    ) {
      return true;
    }
    return false;
  }

  async reportAddOrUpdate() {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Get friendly report summary
    const friendly = this.reportsService.getReportFriendly(
      false,
      this.apiData,
      null,
      null,
      this.report.connector,
      this.report.organizationId,
      this.report.accountId,
      this.report.config,
      this.report.fields,
      this.report.options.orderBy,
      this.report.filters
    );

    // Keep orginal owner when editing
    let reportUserId = this.user.uid;
    if (this.reportEditState === 'edit') {
      const reportDefinition = this.reports.find(r => r.id === this.reportEditId);
      if (reportDefinition) {
        reportUserId = reportDefinition.userId;
      }
    }

    // Define report in "Main" group by default
    let groupId = this.groupMainId;
    if (this.reportEditState === 'edit') {
      const reportEditing = this.reports.find(r => r.id === this.reportEditId);
      if (reportEditing) {
        groupId = reportEditing.groupId;
      }
    }

    const report = {
      groupId,
      organizationId: this.organizationId,
      userId: reportUserId,
      name: this.reportName,
      connector: this.report.connector,
      accountId: this.report.accountId,
      dateRange: {
        dateRangeName: this.report.dateRange.predefinedRangeName,
        dateStart: toShortString(this.report.dateRange.start),
        dateEnd: toShortString(this.report.dateRange.end),
        isIncludeToday: this.report.dateRange.isIncludeToday,
      },
      config: this.report.config,
      fields: this.report.fields,
      filters: this.report.filters,
      options: this.report.options,
      friendly: JSON.stringify(friendly),
      logs: [],
      status: 'active',
    } as Report;

    // Add or update the report
    console.log('Add or update report:', report, this.report.dateRange);
    let message;

    if (this.reportEditState === 'create') {
      this.store.dispatch(new AddReport(this.organizationId, report));
      message = this.transloco.translate(this.translationPathRoot + 'reportAdded');
    } else {
      this.store.dispatch(new UpdateReport(this.reportEditId, report));
      message = this.transloco.translate(this.translationPathRoot + 'reportUpdated');
    }

    this.snackBar.open(message, null, {duration: 3000});
    this.reportListBack();
    this.loaderDialog.close();
  }
  validateReportName() {
    this.reportNameError = false;
    const reportName = this.reportName.replace(/\s/g, '').toLowerCase();
    this.reports.find(r => {
      if (r.id != this.reportEditId) {
        if (r.name.replace(/\s/g, '').toLowerCase() === reportName) {
          this.reportNameError = true;
        }
      }
    });
  }
  reportDuplicate(report: ReportDefinitionModel) {
    const reportCopy = omit(Object.assign({}, report), [
      'organizationId',
      'groupName',
      'ownerEmail',
      'ownerDisplayName',
      'ownerPhotoURL',
    ]);
    reportCopy.name = 'Copy of ' + reportCopy.name;

    const title = this.transloco.translate(this.translationPathRoot + 'reportDuplicateConfirm', {name: report.name});
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => this.store.dispatch(new AddReport(this.organizationId, reportCopy))),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'reportDuplicateDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  templateExistsForConnector(connector: string): boolean {
    const connectorTemplates = this.templates.find(t => t.connector === connector);
    return connectorTemplates !== undefined;
  }

  templateReportSelect(report: ReportDefinitionModel) {
    // Create template reports based on the selected report in the selected group (any group other than Main group and the selected report's group)
    this.templateGroups = this.groups.filter(g => g.id !== this.groupMainId && g.id !== report.groupId);
    this.templateGroupIdSelected = '';
    this.templateIdSelected = '';

    if (this.templateGroups.length === 0) {
      const message = this.transloco.translate(this.translationPathRoot + 'templateGroupNoneAvailable');
      this.snackBar.open(message, null, {duration: 3000});
    } else {
      this.templateReportId = report.id;
      this.templatesForConnector = this.templates.filter(t => t.connector === report.connector);
    }
  }

  templateSelect() {
    // Create templates when a template is selected and the destination report group is selected
    if (this.templateIdSelected !== '' && this.templateGroupIdSelected !== '') {
      this.templateReportsCreate();
    }
  }

  templateCancel() {
    this.templateReportId = '';
    this.templateGroupIdSelected = '';
    this.templateIdSelected = '';
  }

  templateReportsCreate() {
    const template = this.templates.find(t => t.id === this.templateIdSelected);
    const group = this.groups.find(g => g.id === this.templateGroupIdSelected);

    const report: ReportDefinitionModel = this.reports.find(r => r.id === this.templateReportId);
    const reportCopy: ReportDefinitionModel = omit(Object.assign({}, report), [
      'organizationId',
      'groupName',
      'ownerEmail',
      'ownerDisplayName',
      'ownerPhotoURL',
    ]) as any;

    const title = this.transloco.translate(this.translationPathRoot + 'templateGroupConfirm', {
      group: group.groupName,
      name: report.name,
    });
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {data: {title}});
    dialogRef.componentInstance.action
      .pipe(
        filter(Boolean),
        tap(() => (dialogRef.componentInstance.isLoading = true)),
        switchMap(() => {
          // Create template reports in the selected report group
          // console.log('Create template reports in group:', group.id, template);
          template.templateReports.forEach((templateReport: TemplateDataExplorerReport) => {
            reportCopy.groupId = group.id;
            reportCopy.name = templateReport.name;
            reportCopy.fields = templateReport.fields.split(',');
            reportCopy.templateName = template.templateName;

            // console.log('Template report:', reportCopy);
            this.store.dispatch(new AddReport(this.organizationId, reportCopy));
          });

          // Switch to selected report group
          this.filterGroupId = this.templateGroupIdSelected;
          this.templateCancel();
          this.sortNatural();

          return of(true);
        }),
        tap(() => {
          dialogRef.close();
          const messageNotify = this.transloco.translate(this.translationPathRoot + 'templateGroupDone');
          this.snackBar.open(messageNotify, null, {duration: 3000});
        }),
        catchError(this.handleError.bind(this)),
        tap(() => dialogRef.close()),
        takeUntil(combineLatest([this.ngUnsubscribe, dialogRef.afterClosed()]))
      )
      .subscribe();
  }

  async reportRefreshDuringEdit() {
    // Refresh report while editing if there is not already an outstanding request for the data
    if (this.requestState !== 'requestStarted') {
      const report: ReportDefinitionModel = Object.assign({}, this.report) as any as ReportDefinitionModel;

      report.name = this.reportName;
      report.dateRange = Object.assign(
        {},
        {
          dateRangeName: this.report.dateRange.predefinedRangeName,
          dateStart: this.pmaService.getStringFromDate(this.report.dateRange.start),
          dateEnd: this.pmaService.getStringFromDate(this.report.dateRange.end),
          isIncludeToday: this.report.dateRange.isIncludeToday,
        }
      );

      this.reportRefresh(report, false);
    }
  }

  async reportRefresh(report: ReportDefinitionModel, isFullScreen: boolean) {
    this.loaderDialog = this.dialog.open(ProgressComponent, {
      disableClose: true,
      panelClass: 'custom-loading-dialog',
    });
    // Refresh the report
    this.isReportPreview = true;
    this.isReportPreviewFullScreen = isFullScreen;
    this.requestState = 'requestStarted';
    this.reportCsvName = report.name;
    // console.log('Refresh report:', report);

    // First update the report date range
    if (report.dateRange.dateRangeName !== 'Custom') {
      const start = this.pmaService.getDateFromString(report.dateRange.dateStart);
      const dateRange = this.pmaService.getDateRange(
        report.dateRange.dateRangeName,
        start,
        report.dateRange.isIncludeToday
      );
      report.dateRange = Object.assign({}, report.dateRange);
      report.dateRange.dateStart = toShortString(dateRange.start);
      report.dateRange.dateEnd = toShortString(dateRange.end);

      if (report.id) {
        // console.log('Update report date range:', report.id, report.dateRange);
        this.store.dispatch(new UpdateReportDateRange(report.id, report.dateRange));
      }
    }

    // Get report data
    const result = await this.pmaService.addReportData(
      report.id,
      '', // sheet
      '', // cell
      report.options.showHeader,
      report.connector,
      report.connector === 'facebook_instagram_ads' ? 'facebook_ads' : report.connector, // connectorApiType is not in PMA config sheet
      report.organizationId,
      report.accountId,
      report.config,
      report.fields,
      [], // field names used with templates
      report.filters,
      {
        start: report.dateRange.dateStart,
        end: report.dateRange.dateEnd,
        predefinedRangeName: report.dateRange.dateRangeName,
        isIncludeToday: report.dateRange.isIncludeToday,
      },
      {
        limit: report.options.limit,
        orderBy: report.options.orderBy,
        descending: report.options.descending,
        showHeader: report.options.showHeader,
        showHeaderColumns: report.options.showHeaderColumns,
        showAllTimeValues: report.options.showAllTimeValues,
        showGridLines: report.options.showGridLines,
        showNoData: report.options.showNoData,
        showReadableDates: report.options.showReadableDates,
      },
      true
    );

    // Log exeuction
    if (report.id) {
      this.store.dispatch(
        new LogReportExecution(
          result.reportId,
          'dataExplorer',
          null, // exportId
          result.executionId ? result.executionId : '',
          result.isError ? result.message : '',
          result.isError
        )
      );
    }

    const reportDataResponse = result as ReportDataResponse;

    if (reportDataResponse.isError) {
      this.requestState = 'requestError';
      this.requestErrorMessage = reportDataResponse.message;

      // Extract link from error message
      this.requestErrorWithLink = {} as ReportErrorWithLink;
      this.requestErrorWithLink.textBefore = this.requestErrorMessage;
      if (this.requestErrorMessage.indexOf('http') > -1) {
        this.prepareErrorMessage(this.requestErrorMessage);
      }
    } else {
      this.requestState = 'requestData';
      if (reportDataResponse.reportData) {
        this.reportData = reportDataResponse.reportData;
        this.prepareData(report);
      }
    }
    this.loaderDialog.close();
  }

  prepareErrorMessage(message: string) {
    // Extract link from message
    const urlStart = message.indexOf('http');
    let urlEnd = message.indexOf(' ', urlStart + 1);
    if (urlEnd === -1) {
      urlEnd = message.length - 1;
    }

    this.requestErrorWithLink.url = message.substr(urlStart, urlEnd - urlStart + 1);
    this.requestErrorWithLink.urlLabel = 'Click here for more information';
    this.requestErrorWithLink.textBefore = message.substr(0, urlStart).replace(/ \| /g, '');
    this.requestErrorWithLink.textAfter =
      urlEnd === message.length - 1 ? '' : message.substr(urlEnd, message.length - urlEnd);

    // Remove Execution ID
    const indexExecutionId = this.requestErrorWithLink.textAfter.indexOf('(Execution ID');
    if (indexExecutionId > -1) {
      this.requestErrorWithLink.textAfter = this.requestErrorWithLink.textAfter.substr(0, indexExecutionId);
    }
  }

  private handleError(e: Error) {
    this.snackBar.open(e.message, null, {
      panelClass: 'color-background-warn',
      duration: 5000,
    });

    return of(e);
  }

  reportSummaryShow(report: ReportDefinitionModel) {
    // Prepare report summary
    this.reportSummary = report as ReportPreview;

    try {
      report.friendly = report.friendly.replace(/\\"/g, '"').replace(/"{/g, '{').replace(/}"/g, '}');
      const friendly = JSON.parse(report.friendly);
      // console.log('Report friendly:', friendly);

      this.reportSummary.connectorPreview = friendly.connector;
      this.reportSummary.accountPreview = friendly.account;
      this.reportSummary.accountConfigPreview = friendly.accountConfig;
      this.reportSummary.fieldsPreviewMetric = friendly.fieldsMetric;
      this.reportSummary.fieldsPreviewDimension = friendly.fieldsDimension;
      this.reportSummary.fieldOrderBy = friendly.fieldOrderBy;
      this.reportSummary.filtersPreview = friendly.filters;
      // console.log('Report summary:', this.reportSummary);
    } catch (e) {
      console.log('Report summary error:', e);
    }

    this.pageState = 'reportSummary';
  }
}
