import {Injectable, NgZone} from '@angular/core';
import {Observable} from 'rxjs';
import {filter, take} from 'rxjs/operators';
import {Action, Select, State, StateContext, Store} from '@ngxs/store';

import {PMAService} from '../../services/pma.service.interface';
import {ReportsService} from '../../services/reports.service.interface';
import {DatesService} from '../../services/dates.service';
import {TrackingService} from '../../services/tracking.service';

import {
  ClearDataAction,
  GetConfigAction,
  GetOrganizationAccountsAction,
  GetSchemaAction,
} from '../api-data/api-data.actions';
import {APIDataModel} from '../api-data/api-data.state';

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
  SetReportSkipped,
  TestReportAction,
  UpdateReportAction,
} from './report.actions';

import {TemplateStateModel} from '../../store/template/template.state';
import {SetTemplateEditing, SetTemplateNextConnector} from '../../store/template/template.actions';

import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatSpinner} from '@angular/material/progress-spinner';

export type ReportTab = 'connectors' | 'account' | 'dateRange' | 'config' | 'fields' | 'filters' | 'options';

export interface ReportModel {
  activeTab: ReportTab;
  connector: any;
  connectorApiType: string;
  organizationId: string;
  accountId: string;
  dateRange: {start: Date; end: Date; isIncludeToday: boolean; predefinedRangeName: string};
  config: any;
  fields: any[];
  fieldNames: string[];
  filters: any;
  options: {
    limit: number;
    orderBy: string;
    descending: boolean;
    showHeader: boolean;
    showHeaderColumns: boolean;
    showAllTimeValues: boolean;
    showNoData: boolean;
    showGridLines: boolean;
    showReadableDates: boolean;
  };
  reportAddedOrUpdated: boolean;
  reportAddedOrUpdatedMessage: string;
  reportEditedMessage: string;
}

@Injectable()
@State<ReportModel>({
  name: 'report',
  defaults: {
    activeTab: 'connectors',
    connector: null,
    connectorApiType: null,
    organizationId: null,
    accountId: null,
    dateRange: null,
    config: null,
    fields: null,
    fieldNames: null, // Explicit field names for template reports
    filters: null,
    options: null,
    reportAddedOrUpdated: false,
    reportAddedOrUpdatedMessage: '',
    reportEditedMessage: '',
  },
})
export class ReportState {
  @Select(state => state.template) template$: Observable<any>;
  @Select(state => state.data) apiData$: Observable<APIDataModel>;

  apiData: APIDataModel;
  template: TemplateStateModel;

  constructor(
    private pmaService: PMAService,
    private reportsService: ReportsService,
    private trackingService: TrackingService,
    private dialog: MatDialog,
    private snackbar: MatSnackBar,
    private ngZone: NgZone
  ) {
    this.template$.subscribe(template => {
      this.template = template;
    });

    this.apiData$.subscribe(apiData => {
      this.apiData = apiData;
    });
  }

  @Action(SetActiveTab)
  setActiveTab({patchState}: StateContext<ReportModel>, {tab}: SetActiveTab) {
    patchState({activeTab: tab});
  }

  @Action(SetConnectorAction)
  setConnector({patchState, getState, dispatch}: StateContext<ReportModel>, {connector}: SetConnectorAction) {
    const {organizationId} = getState();

    patchState({
      activeTab: 'account',
      connector: connector.type,
      connectorApiType: connector.apiType,
      organizationId: null,
      accountId: null,
      config: null,
      fields: null,
      fieldNames: null,
      filters: null,
    });

    // Set the organization immediately when the platform is 'hub'
    if (this.pmaService.platform === 'hub' && this.pmaService.organizationId) {
      dispatch(new SetOrganizationAction(this.pmaService.organizationId));
    }
  }

  @Action(SetOrganizationAction)
  setOrganization(
    {patchState, getState, dispatch}: StateContext<ReportModel>,
    {organizationId}: SetOrganizationAction
  ) {
    patchState({
      organizationId,
      accountId: null,
    });

    const {connector} = getState();
    return dispatch(new GetOrganizationAccountsAction(organizationId, connector));
  }

  @Action(SetAccountAction)
  setAccount({patchState, dispatch, getState}: StateContext<ReportModel>, {accountId}: SetAccountAction) {
    // When using a template and accountId is null, then skip this connector

    if ((this.template.action === 'create' || this.template.action === 'add') && !accountId) {
      // Advance to next connector in template, or complete template by getting date range

      const indexNext = this.template.templateReportIndex + 1;

      if (this.template.templateReports.length > indexNext) {
        // Next connector in template

        const connectorNext = this.template.templateReports[indexNext].connector;
        // console.log('Template next connector (no account):', connectorNext);

        dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
        dispatch(new SetConnectorAction(connectorNext));
      } else {
        // Commpleted all connectors in template, finally get date range to complete the template

        // console.log('Template config completed for all connectors');

        patchState({
          activeTab: 'dateRange',
        });
      }
    } else {
      patchState({
        accountId,
        activeTab: 'config',
      });

      const {organizationId, connector, connectorApiType} = getState();
      this.trackingService.log('account', connector);

      return dispatch(new GetConfigAction(connector, connectorApiType, organizationId, accountId));
    }
  }

  @Action(SetConfigAction)
  setConfig({getState, patchState, dispatch}: StateContext<ReportModel>, {config}: SetConfigAction) {
    const {connector, connectorApiType, organizationId, accountId} = getState();

    // When using a template, advance to the next connector in template

    if (this.template.action === 'create' || this.template.action === 'add') {
      patchState({
        config,
      });

      // Capture config for current connector in template and advance to next connector

      dispatch(new SetTemplateNextConnector()).subscribe({
        next: event => {},
        error: error => {
          console.log('Template SetTemplateNextConnector (error):', error);
        },
        complete: () => {
          // console.log('Template SetTemplateNextConnector (completed)');

          if (this.template.isCompletedConfig) {
            // Commpleted all connectors in template, finally get date range to complete the template

            // console.log('Template config completed for all connectors');

            patchState({
              activeTab: 'dateRange',
            });
          } else {
            // Next connector in template

            const connectorNext = this.template.templateReports[this.template.templateReportIndex].connector;
            // console.log('Template next connector:', connectorNext);

            dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
            // console.log('Template next connector (cleared report):');
            dispatch(new SetConnectorAction(connectorNext));
          }
        },
      });
    } else {
      // When editing an existing report, verify that all accounts defined in the report are still valid options. Remove any that are not valid.
      let reportEditedMessage = '';

      if (this.apiData) {
        // The config item for accounts should be the first multi-select config item
        let configKeyAccount;
        this.apiData.config.forEach(row => {
          if (row.type === 'SELECT_MULTIPLE' && !configKeyAccount) {
            configKeyAccount = row.name;
          }
        });

        const apiDataConfig = this.apiData.config.find(c => c.name === configKeyAccount);
        if (apiDataConfig) {
          const accountsValid = [];
          const accountsInvalid = [];
          // console.log('Validate report accounts:', configKeyAccount, apiDataConfig);

          if (Array.isArray(config[configKeyAccount])) {
            config[configKeyAccount].forEach(configAccountId => {
              // Verify the report account is still a valid option
              const optionValid = apiDataConfig.options.find(o => o.value === configAccountId);
              // console.log('Validate report accounts (check account):', accountId, optionValid);

              if (optionValid) {
                accountsValid.push(configAccountId);
              } else {
                accountsInvalid.push(configAccountId);
              }
            });
          }

          if (accountsInvalid.length > 0) {
            // Use only the valid accounts
            config[configKeyAccount] = accountsValid;
            reportEditedMessage =
              'The following accounts were removed from the report because they are no longer available: ' +
              accountsInvalid.join(', ');
            // console.log('Validate report accounts (invalid account found), will use accounts:', accountsValid, config);
          }
        }
      }

      patchState({
        activeTab: 'dateRange',
        config,
        reportEditedMessage,
      });

      this.trackingService.log('config', connector);

      return dispatch(new GetSchemaAction(connector, connectorApiType, organizationId, accountId, config));
    }
  }

  @Action(SetReportEditMessage)
  setReportEditMessage({patchState}: StateContext<ReportModel>, {message}: SetReportEditMessage) {
    patchState({
      reportEditedMessage: message,
    });
  }

  @Action(SetReportSkipped)
  setReportSkipped({patchState, dispatch}: StateContext<ReportModel>, {isCompletedConfig}: SetReportSkipped) {
    if (isCompletedConfig) {
      // Commpleted all connectors in template, so finally get date range to complete the template

      patchState({
        activeTab: 'dateRange',
      });
    } else {
      // Next connector in template

      const connectorIndex = this.template.templateReportIndex;
      const connectorNext = this.template.templateReports[connectorIndex].connector;

      dispatch([new ClearReportAction(), new ClearSubTitlesAction(), new ClearDataAction()]);
      dispatch(new SetConnectorAction(connectorNext));
    }
  }

  @Action(SetDateRangeAction)
  setDateRange(
    {getState, patchState}: StateContext<ReportModel>,
    {startDate, endDate, isIncludeToday, predefinedRangeName}: SetDateRangeAction
  ) {
    patchState({dateRange: {start: startDate, end: endDate, isIncludeToday, predefinedRangeName}});

    const {connector} = getState();
    this.trackingService.log('dates', connector);
  }

  @Action(SetFieldsAction)
  setFields({getState, patchState, dispatch}: StateContext<ReportModel>, {fields}: SetFieldsAction) {
    const {options, filters} = getState();

    patchState({
      activeTab: 'filters',
      fields,
    });

    const {connector} = getState();
    this.trackingService.log('fields', connector);

    // Ensure order-by uses one of the selected fields

    if (options && fields.indexOf(options.orderBy) === -1) {
      return dispatch(
        new SetOptionsAction(
          options.limit,
          fields[0],
          options.descending,
          options.showHeader,
          options.showHeaderColumns,
          options.showAllTimeValues,
          options.showNoData,
          options.showGridLines,
          options.showReadableDates
        )
      );
    }
  }

  @Action(SetFieldNames)
  etFieldNames({patchState}: StateContext<ReportModel>, {fieldNames}: SetFieldNames) {
    patchState({
      fieldNames,
    });
  }

  @Action(SetFiltersAction)
  setFilters({getState, patchState, dispatch}: StateContext<ReportModel>, {filters}: SetFiltersAction) {
    patchState({
      // activeTab: 'options',
      filters,
    });
  }

  @Action(SetOptionsAction)
  setOptions(
    {getState, patchState}: StateContext<ReportModel>,
    {
      limit,
      orderBy,
      descending,
      showHeader,
      showHeaderColumns,
      showAllTimeValues,
      showNoData,
      showGridLines,
      showReadableDates,
    }: SetOptionsAction
  ) {
    patchState({
      options: {
        limit,
        orderBy,
        descending,
        showHeader,
        showHeaderColumns,
        showAllTimeValues,
        showNoData,
        showGridLines,
        showReadableDates,
      },
    });

    const {connector} = getState();
    this.trackingService.log('options', connector);
  }

  @Action(CreateReportAction)
  async createReport({getState, patchState}: StateContext<ReportModel>, {name, apiData}: CreateReportAction) {
    // Get report definition

    const {
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      fields,
      fieldNames,
      filters,
      dateRange,
      options,
    } = getState();

    // Validate report

    const rowsCount = options.limit + (options.showHeader ? 1 : 0) + (options.showHeaderColumns ? 1 : 0);
    console.log('Validating new report:', fields.length, rowsCount);

    const messageValidation = await this.reportsService.validateReportCreate(fields.length, rowsCount);
    if (messageValidation !== '') {
      this.snackbar.open(messageValidation, null, {duration: 5000, verticalPosition: 'top'});
      return;
    }

    // Start creating report

    this.ngZone.run(async () => {
      // The MatSpinner does not render in Excel desktop:  https://github.com/ngxs/store/issues/1401
      const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});

      try {
        const sheetName = await this.reportsService.getSheetName();
        const rangeSelected = await this.reportsService.getSheetRange();
        const cellName = rangeSelected.split('!')[1];
        const reportId = this.pmaService.getGuidReportId();

        // Get report data and add it to the current sheet
        // console.log('Adding report data:', sheetName, cellName, reportId);
        const result = await this.pmaService.addReportData(
          reportId,
          sheetName,
          cellName,
          options.showHeader,
          connector,
          connectorApiType,
          organizationId,
          accountId,
          config,
          fields,
          fieldNames,
          filters,
          dateRange,
          options,
          false
        );

        // Add report to config sheet even if there was an error
        const friendly = this.reportsService.getReportFriendly(
          false,
          apiData,
          null,
          null,
          connector,
          organizationId,
          accountId,
          config,
          fields,
          options.orderBy,
          filters
        );

        // console.log('Adding report config:', reportId, sheetName, cellName);
        await this.reportsService.addReport(
          reportId,
          name,
          sheetName,
          this.pmaService.spreadsheetGetRangeComponent(rangeSelected, 'start') as string,
          connector,
          organizationId,
          accountId,
          config,
          fields,
          fieldNames,
          filters,
          dateRange,
          options,
          friendly
        );

        await this.reportsService.refreshReportsList(); // Need to update this.reportList after adding a report
        await this.reportsService.updateReportResult(
          reportId,
          result.executionId ? result.executionId : ' ',
          result.isError ? result.message : ' '
        );

        // Report was added

        let resultMessage = result.message;
        if (result.isError) {
          resultMessage = 'Error: ' + resultMessage;
        }

        patchState({reportAddedOrUpdated: true, reportAddedOrUpdatedMessage: resultMessage});
      } catch (e) {
        console.log(e);
        dialogRef.close();

        setTimeout(() => {
          this.pmaService.showAlert(e.message, true, 'top', 0);
        }, 500);
      } finally {
        dialogRef.close();
      }
    });
  }

  @Action(UpdateReportAction)
  async updateReport(
    {getState, patchState, dispatch}: StateContext<ReportModel>,
    {sheet, cell, id, name, apiData}: UpdateReportAction
  ) {
    // Get report definition

    const {
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      fields,
      fieldNames,
      filters,
      dateRange,
      options,
    } = getState();

    // Validate report

    const rowsCount = options.limit + (options.showHeader ? 1 : 0) + (options.showHeaderColumns ? 1 : 0);
    console.log('Validating updated report:', fields.length, rowsCount);

    const reportAddress = sheet + '!' + cell;
    const messageValidation = await this.reportsService.validateReportUpdate(
      id,
      reportAddress,
      fields.length,
      rowsCount
    );

    if (messageValidation !== '') {
      this.snackbar.open(messageValidation, null, {duration: 5000, verticalPosition: 'top'});
      return;
    }

    // Start updating report

    this.ngZone.run(async () => {
      // The MatSpinner does not render in Excel desktop:  https://github.com/ngxs/store/issues/1401
      const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});

      try {
        // Get report data and add it to the sheet
        const templateId = this.template.action === 'edit' ? this.template.templateId : ' ';
        // console.log('Updating report:', id, templateId, sheet, cell, options, dateRange, filters, this.template.action, this.template.templateId);

        const result = await this.pmaService.addReportData(
          id,
          sheet,
          cell,
          options.showHeader,
          connector,
          connectorApiType,
          organizationId,
          accountId,
          config,
          fields,
          fieldNames,
          filters,
          dateRange,
          options,
          false
        );

        // Update report in config sheet even if there was an error
        const friendly = this.reportsService.getReportFriendly(
          false,
          apiData,
          null,
          null,
          connector,
          organizationId,
          accountId,
          config,
          fields,
          options.orderBy,
          filters
        );

        // console.log('Updating report config:', id, sheet, cell, friendly);
        await this.reportsService.updateReport(
          id,
          name,
          sheet,
          cell,
          connector,
          organizationId,
          accountId,
          config,
          fields,
          fieldNames,
          filters,
          dateRange,
          options,
          friendly,
          templateId
        );

        await this.reportsService.updateReportResult(
          id,
          result.executionId ? result.executionId : ' ',
          result.isError ? result.message : ' '
        );

        // Report was updated

        let resultMessage = result.message;
        if (result.isError) {
          resultMessage = 'Error: ' + resultMessage;
        }

        patchState({reportAddedOrUpdated: true, reportAddedOrUpdatedMessage: resultMessage});

        // Stop editing the template report

        if (this.template.action === 'edit') {
          dispatch(new SetTemplateEditing(false, ''));

          // Update the date range for all template reports
          await this.reportsService.updateReportTemplateDateRange(dateRange);
        }
      } catch (e) {
        console.log(e);
        dialogRef.close();

        setTimeout(() => {
          this.pmaService.showAlert(e.message, true, 'top', 0);
        }, 500);
      } finally {
        dialogRef.close();
      }
    });
  }

  cleanFieldName(field: any) {
    return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label).replace(
      ' [collection]',
      ''
    );
  }

  @Action(ClearReportAction)
  clearReport({patchState}: StateContext<ReportModel>) {
    patchState({
      activeTab: 'connectors',
      connector: null,
      connectorApiType: null,
      organizationId: null,
      accountId: null,
      dateRange: null,
      config: null,
      fields: null,
      fieldNames: null,
      filters: null,
      options: null,
      reportAddedOrUpdated: false,
      reportAddedOrUpdatedMessage: '',
      reportEditedMessage: '',
    });
  }

  @Action(TestReportAction)
  testReport({patchState}: StateContext<ReportModel>) {
    /*
    patchState({
      connector: 'amazonmws',
      organizationId: 'LythOlpWZHzQFv6XPeRV',
      accountId: 'amazonmws-A21J0N0ZYP0SZ9',
      dateRange: {
        start: new Date(2020,4,11),
        end: new Date(2020,5,8)
      },
      config: { "currency": ""},
      fields: ['date_actual','seller_sku','item_name','inventory_quantity'],
      options: { limit: 50, orderBy: 'date_actual', descending: true },
      reportAddedOrUpdated: false,
      reportAddedOrUpdatedMessage: ''
    });
    */

    patchState({
      connector: 'facebook_ads',
      organizationId: 'LythOlpWZHzQFv6XPeRV',
      accountId: 'facebook-1580411788887233',
      dateRange: {
        start: new Date(2020, 6, 27),
        end: new Date(2020, 7, 23),
        isIncludeToday: true,
        predefinedRangeName: 'Last month',
      },
      config: {action_attribution_windows: '', currency: '', account: 'act_1471714852893750'},
      fields: ['date', 'clicks'],
      filters: {
        behaviorIncludeExclude: 'include',
        behaviorAndOr: 'and',
        conditions: [],
      },
      fieldNames: [],
      options: {
        limit: 50,
        orderBy: 'date',
        descending: false,
        showHeader: true,
        showHeaderColumns: true,
        showAllTimeValues: false,
        showNoData: true,
        showGridLines: true,
        showReadableDates: true,
      },
      reportAddedOrUpdated: false,
      reportAddedOrUpdatedMessage: '',
    });
  }
}

// SubTitlesModel

export interface SubTitlesModel {
  connectors: string;
  account: string;
  dateRange: string;
  config: string;
  fields: string;
  filters: string;
  options: string;
}

@Injectable()
@State<SubTitlesModel>({
  name: 'subTitles',
  defaults: {
    connectors: '',
    account: '',
    dateRange: '',
    config: '',
    fields: '',
    filters: '',
    options: '',
  },
})
export class SubTitlesState {
  @Select(state => state.template) template$: Observable<any>;

  template: TemplateStateModel;

  constructor(private dates: DatesService, private store: Store, private pmaService: PMAService) {
    this.template$.subscribe(template => {
      this.template = template;
    });
  }

  shouldShowSubtitle(): boolean {
    return (
      !this.template ||
      this.template.action === 'none' ||
      this.template.action === 'edit' ||
      (this.template.isSingleConnector && (this.template.action === 'create' || this.template.action === 'add'))
    );
  }

  // @ts-ignore
  @Action(SetConnectorAction)
  setConnector({getState, patchState}: StateContext<SubTitlesModel>, {connector}: SetConnectorAction) {
    if (this.shouldShowSubtitle()) {
      patchState({connectors: connector.title, account: '', config: '', fields: '', filters: '', options: ''});
    }
  }

  @Action(SetAccountAction)
  setAccount({patchState}: StateContext<SubTitlesModel>, {accountId}: SetAccountAction) {
    if (this.shouldShowSubtitle()) {
      const accounts = this.store.snapshot().data.accounts;
      const account = accounts.find(a => a.id === accountId);
      const accountName: string = account ? account.displayName : '';

      patchState({account: accountName});
    }
  }

  @Action(SetConfigAction)
  setConfig({patchState}: StateContext<SubTitlesModel>, {config}: SetConfigAction) {
    const fields = this.store.snapshot().data.config;

    if (!fields || fields.length === 0) {
      return;
    }

    // Show selected option(s) for first config item
    const field = fields.find(
      f =>
        (f.type === 'SELECT_SINGLE' || f.type === 'SELECT_MULTIPLE') &&
        f.name in config &&
        (!Array.isArray(config[f.name]) || (Array.isArray(config[f.name]) && config[f.name].length > 0))
    );

    let option;
    let label = '0 options';

    // Handle existing report configuration which does not contain a new configuration item, or which is optional
    if (field) {
      switch (field.type) {
        case 'SELECT_SINGLE':
          option = field.options.find(o => o.value === config[field.name]);
          if (option) {
            label = option.label;
          }
          break;

        case 'SELECT_MULTIPLE':
          if (Array.isArray(config[field.name]) && config[field.name].length > 0) {
            option = field.options.find(o => o.value === config[field.name][0]);
            if (option) {
              label = option.label;
            }

            if (config[field.name].length > 1) {
              // label = label + ' + ' + (config[field.name].length - 1).toString() + ' options'; // Show first option plus count of remaining options
              label = config[field.name].length.toString() + ' options'; // Show count of options only
            }
          }
          break;
      }
    }

    // console.log('Subtitles SetConfigAction:', fields, field, option, label, config[field.name].length);

    if (this.shouldShowSubtitle()) {
      patchState({config: label});
    }
  }

  // @ts-ignore
  @Action(SetDateRangeAction)
  setDateRange(
    {getState, patchState}: StateContext<SubTitlesModel>,
    {startDate, endDate, isIncludeToday, predefinedRangeName}: SetDateRangeAction
  ) {
    // Show name of predefined range when using one

    let datesTitle = predefinedRangeName;

    if (datesTitle === 'Custom') {
      if (
        this.pmaService.getStringFromDate(startDate).substr(0, 4) ===
        this.pmaService.getStringFromDate(endDate).substr(0, 4)
      ) {
        // Exclude year when start and end are in the same year
        datesTitle =
          this.pmaService.getStringFromDate(startDate).substr(5, 5) +
          ' to ' +
          this.pmaService.getStringFromDate(endDate).substr(5, 5);
      } else {
        datesTitle = this.pmaService.getStringFromDate(startDate) + ' to ' + this.pmaService.getStringFromDate(endDate);
      }
    } else if (datesTitle.indexOf(':') > -1) {
      // 'Last X days:45'
      const parts = datesTitle.split(':');
      datesTitle = parts[0].replace('X', parts[1]);
    }

    patchState({dateRange: datesTitle});
  }

  // @ts-ignore
  @Action(SetFieldsAction)
  setFields({getState, patchState}: StateContext<SubTitlesModel>, {fields}: SetFieldsAction) {
    const fieldsSet = new Set(fields);

    this.store
      .select(state => state.data.schema)
      .pipe(take(1))
      .subscribe(schema => {
        let labels = [];

        if (schema && Array.isArray(schema)) {
          // When there is an error retrieving the schema it is not an array
          labels = schema.filter(f => fieldsSet.has(f.name)).map(f => f.label);
        }

        patchState({fields: labels.join(', ')});
      });
  }

  // @ts-ignore
  @Action(SetFiltersAction)
  setFilters({getState, patchState}: StateContext<SubTitlesModel>, {filters}: SetFiltersAction) {
    const filtersCount = filters.conditions ? filters.conditions.length : 0;
    const filtersTitle =
      filtersCount === 1
        ? '1 filter condition'
        : filtersCount === 0
        ? 'No filter conditions'
        : filtersCount.toString() + ' filter conditions';
    patchState({filters: filtersTitle});
  }

  // @ts-ignore
  @Action(SetOptionsAction)
  setOptions(
    {getState, patchState}: StateContext<SubTitlesModel>,
    {
      limit,
      orderBy,
      descending,
      showHeader,
      showHeaderColumns,
      showAllTimeValues,
      showNoData,
      showGridLines,
      showReadableDates,
    }: SetOptionsAction
  ) {
    this.store
      .select(state => state.data.schema)
      .pipe(filter(Boolean), take(1))
      .subscribe(schema => {
        let field;

        if (schema && Array.isArray(schema)) {
          // When there is an error retrieving the schema it is not an array
          field = schema.find(f => orderBy === f.name);
        }

        if (field) {
          const icon = descending ? '>' : '<';
          patchState({options: icon + field.label + ' | ' + limit});
        } else {
          patchState({options: ''});
        }
      });
  }

  @Action(ClearSubTitlesAction)
  clearSubTitles({patchState}: StateContext<SubTitlesModel>) {
    patchState({
      connectors: '',
      account: '',
      dateRange: '',
      config: '',
      fields: '',
      options: '',
    });
  }
}
