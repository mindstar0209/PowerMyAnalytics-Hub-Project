import {Action, Select, State, StateContext, Store} from '@ngxs/store';
import {Injectable} from '@angular/core';
import {Observable} from 'rxjs';

import {PMAService} from '../../services/pma.service.interface';
import {ReportsService} from '../../services/reports.service.interface';
import {APIDataModel} from '../api-data/api-data.state';
import {ReportModel} from '../report/report.state';
import {Report} from '../../services/report.types';
import {
  AddTemplateReports,
  GetTemplateInfo,
  SetTemplateApiDataAccountAction,
  SetTemplateApiDataConfigAction,
  SetTemplateClear,
  SetTemplateCompletedDateRange,
  SetTemplateCompletedFilters,
  SetTemplateConnectorsAction,
  SetTemplateDeleteExisting,
  SetTemplateEditing,
  SetTemplateNextConnector,
  SetTemplateReports,
  SetTemplateSkipConnector,
  SetTemplateStarted,
} from './template.actions';
import {SetReportSkipped} from '../report/report.actions';

import {MatDialog} from '@angular/material/dialog';
import {MatSnackBar} from '@angular/material/snack-bar';
import {MatSpinner} from '@angular/material/progress-spinner';

// Minimal report data gathered for each connector report in a template

export interface TemplateReportModel {
  isSkipped: boolean;
  isCompleted: boolean;
  connector: any;
  organizationId: string;
  accountId: string;
  config: any;
  apiDataAccount: any[];
  apiDataConfig: any[];
}

// Template model from database(single or multi-connector)

export interface TemplateInfo {
  id: string;
  title: string;
  icon: string;
  connectors: string[];
  isSingleConnector: boolean;
  spreadsheetId?: string; // External spreadsheet ID
  sheetData?: string; // Sheet containing raw data
  sheetsWork?: string[]; // Sheets containing transformed data
  version?: number; // Version of template system. V1 templates use hard-coded report defintions. V2 templates use reports defined in an external Google sheet
}

export interface TemplateStateModel {
  /*
  Template-create flow for multi-connector templates
    1) Choose multiple connectors
    2) Choose account and config for each connector selected
    3) Choose date range for all connectors
  Template-add-reports flow for multi-connector templates allows addition of reports for unused template connectors
  Template-edit-report flow for a single template report allows editing of account, config, dates, and filters, and optionally fields (but not report options)
  */
  action: string; // State of the template: 'none' | 'create' | 'add' | 'edit'
  isCompletedConnectors: boolean; // Template flow step 1 completed
  isCompletedConfig: boolean; // Template flow step 2 completed
  isCompletedDateRange: boolean; // Template flow step 3 completed
  isCompletedFilters: boolean; // Editing flow ONLY
  isCreating: boolean; // The template flow is done and the template reports are being created
  isCreated: boolean; // The template flow is done and the template reports have been created
  isAllowEditFields: boolean;

  templateId: string;
  templateTitle: string;
  templateReports: Array<TemplateReportModel>;
  templateReportIndex: number;
  templateFieldsMap: any; // TODO: remove when V1 templates are obsolete
  templateFieldsMapKeys: string[]; // TODO: remove when V1 templates are obsolete
  templateFieldsColumns: string[]; // TODO: remove when V1 templates are obsolete
  templateInfo: TemplateInfo[]; // Templates definitions from the database
  isSingleConnector: boolean; // Single connector templates
}

@Injectable()
@State<TemplateStateModel>({
  name: 'template',
  defaults: {
    action: 'none',
    isCompletedConnectors: false,
    isCompletedConfig: false,
    isCompletedDateRange: false,
    isCompletedFilters: false,
    isCreating: false,
    isCreated: false,
    isAllowEditFields: false,

    templateId: '',
    templateTitle: '',
    templateReports: [],
    templateReportIndex: -1,
    templateFieldsMap: {},
    templateFieldsMapKeys: [],
    templateFieldsColumns: [],
    templateInfo: [], // Template definitions from database
    isSingleConnector: false,
  },
})
export class TemplateState {
  @Select(state => state.report) report$: Observable<ReportModel>;
  @Select(state => state.data) apiData$: Observable<APIDataModel>;

  debugTemplate = false; // PRODUCTION: Set to false

  // Data for current template report
  apiData: APIDataModel;
  report: ReportModel;

  // Template fields definitions TODO: remove when V1 templates are obsolete
  templateFieldsMap: any;
  templateFieldsMapKeys: any;
  templateFieldsColumns: any;

  templateSheetNameMerged = 'AllSources'; // Multi-connector V1 templates merge data from multiple sheets into this master sheet (for Data Studio consumption)

  constructor(
    private pmaService: PMAService,
    private reportsService: ReportsService,
    private store: Store,
    private dialog: MatDialog,
    private snackbar: MatSnackBar
  ) {
    // Subscribe to api data model changes

    this.apiData$.subscribe(apiData => {
      this.apiData = apiData;
    });

    // Subscribe to report model changes

    this.report$.subscribe(report => {
      this.report = report;
      // console.log('Template report copy updated:', this.report);
    });

    this.defineTemplates();
  }

  ngxsOnInit({dispatch}: StateContext<TemplateState>): void {}

  defineTemplates(): void {
    // Define multi-connector templates
    // The report definitions for V1 templates are hard-coded below
    // The report definitions for V2 templates are defined in an external Google sheet

    // Multi-connector templates allow selection from a predefined set of connectors
    // Connectors for 'advertising' template: ['google_ads', 'adroll', 'bing', 'facebook_ads', 'linkedin_ads', 'perfect_audience', 'snapchat', 'taboola', 'tiktok', 'yahoo_gemini']
    // Connectors for 'social' template: ['facebook_pages', 'facebook_instagram', 'twitter_analytics', 'linkedin_companies']

    // V1 templates field definitions
    // TODO: remove when V1 templates are obsolete
    this.templateFieldsMap = {
      facebook_ads: {
        facebook_ads: true,
      },

      social: {
        facebook_pages: {
          date: 'date',
          followers: 'net_likes_day',
        },
        facebook_instagram: {
          date: 'date_actual',
          followers: 'follower_count_day', // 'followers_count' = Lifetime followers
        },
        twitter_analytics: {
          date: 'date_actual',
          followers: 'followers_count', // 'followers_count' = Lifetime followers
        },
        linkedin_companies: {
          date: 'date_actual',
          followers: 'total', // 'total = New followers, 'organic' = Organic followers, 'totalFollowerStatistics' = Lifetime followers
        },
      },

      advertising: {
        google_ads: {
          date: 'date',
          adCost: 'cost',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions',
        },
        adroll: {
          date: 'date',
          adCost: 'cost',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions',
        },
        bing: {
          date: 'TimePeriod',
          adCost: 'Spend',
          adClicks: 'Clicks',
          impressions: 'Impressions',
          conversions: 'Conversions',
        },
        facebook_ads: {
          date: 'date',
          adCost: 'spend',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions',
        },
        facebook_instagram_ads: {
          // Same schema as facebook_ads
          date: 'date',
          adCost: 'spend',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions',
        },
        linkedin_ads: {
          date: 'date',
          adCost: 'costInLocalCurrency',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'externalWebsiteConversions', // externalWebsiteConversions, externalWebsitePostClickConversions, externalWebsitePostViewConversions
        },
        perfect_audience: {
          date: 'date',
          adCost: 'costs',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions',
        },
        snapchat: {
          date: 'date_actual',
          adCost: 'spend',
          adClicks: 'swipes',
          impressions: 'impressions',
          conversions: 'conversion_purchases',
          /*
          conversion_add_billing
          conversion_add_cart
          conversion_add_to_wishlist
          conversion_app_opens
          conversion_list_view
          conversion_login
          conversion_page_views
          conversion_purchases
          conversion_searches
          conversion_sign_ups
          conversion_start_checkout
          conversion_start_trial
          conversion_subscribe
          */
        },
        taboola: {
          date: 'date',
          adCost: 'spent',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'conversions', // conversions, conversions_from_clicks, conversions_from_views
        },
        tiktok: {
          date: 'date',
          adCost: 'spend',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'real_time_conversion',
        },
        yahoo_gemini: {
          date: 'Day',
          adCost: 'Spend',
          adClicks: 'Clicks',
          impressions: 'Impressions',
          conversions: 'Conversions',
        },
        outbrain: {
          date: 'date_actual',
          adCost: 'spend',
          adClicks: 'clicks',
          impressions: 'impressions',
          conversions: 'totalConversions',
        },
        /*
        Exclude these connectors. Sharesale is affiliate, Criteo doesn't provide conversions metric.
        'criteo': {
            date: 'date',
            adCost: 'Cost',
            adClicks: 'Clicks',
            impressions: 'Impressions',
            conversions: ''
        },
        'sharesale': {
          date: 'date',
          adCost: 'ga_cost',
          adClicks: 'Clicks',
          conversions: ''
        },
        */
      },
    };

    this.templateFieldsMapKeys = {
      social: ['date', 'followers'],
      advertising: ['date', 'impressions', 'adClicks', 'conversions', 'adCost'],
    };

    this.templateFieldsColumns = {
      social: ['Day', 'Followers'],
      advertising: ['Day', 'Impressions', 'Clicks', 'Conversions', 'Cost'],
    };
  }

  @Action(GetTemplateInfo)
  async getTemplateInfo({patchState}: StateContext<TemplateStateModel>, {}: GetTemplateInfo) {
    // Get templates from Firestore after apiKey is set
    setTimeout(async () => {
      const templates = await this.pmaService.getTemplates();

      if (Array.isArray(templates)) {
        patchState({
          templateInfo: templates,
        });
      }

      if (this.debugTemplate) {
        console.log('Templates in state:', templates);
      }
    }, 3000);
  }

  // Template start, stop, next

  @Action(SetTemplateClear)
  setTemplateClear({patchState}: StateContext<TemplateStateModel>, {}: SetTemplateClear) {
    if (this.debugTemplate) {
      console.log('Template clear');
    }

    patchState({
      action: 'none',
      isCompletedConnectors: false,
      isCompletedConfig: false,
      isCompletedDateRange: false,
      isCompletedFilters: false,
      isCreating: false,
      isCreated: false,
      templateId: '',
      templateTitle: '',
      templateReports: [],
      templateReportIndex: -1,
      templateFieldsMap: {},
      templateFieldsMapKeys: [],
      templateFieldsColumns: [],
      isSingleConnector: false,
    });
  }

  @Action(SetTemplateDeleteExisting)
  async setTemplateDeleteExisting(
    {getState, patchState}: StateContext<TemplateStateModel>,
    {templateId}: SetTemplateDeleteExisting
  ) {
    const {templateInfo} = getState();

    // Delete existing template reports (all reports that have explicit field names)
    await this.reportsService.removeReportsForTemplate();

    // Delete sheets for the current V1 template. TODO: remove when V1 templates are obsolete
    const templateInfoSelected: TemplateInfo = templateInfo.find(t => t.id === templateId);

    if (templateInfoSelected && templateInfoSelected.version === 1) {
      if (this.templateFieldsMap[templateId]) {
        await this.reportsService.deleteSheet(this.templateSheetNameMerged);

        const connectorsTemplateTypes = Object.keys(this.templateFieldsMap[templateId]).map(c => c.replace(/_/g, ''));
        if (this.debugTemplate) {
          console.log('Template connectors to delete:', connectorsTemplateTypes);
        }

        // Deleting multiple sheets simultaneously causes an unexplainable error !
        // await Promise.all(connectorsTemplateTypes.map(connector => { return this.reportsService.deleteSheet(connector)}));
        for (const c of connectorsTemplateTypes) {
          await this.reportsService.deleteSheet(c);
        }
      }
    }
  }

  @Action(SetTemplateStarted)
  async setTemplateStarted(
    {getState, patchState}: StateContext<TemplateStateModel>,
    {templateId, templateAction}: SetTemplateStarted
  ) {
    const {templateInfo} = getState();

    const templateInfoSelected: TemplateInfo = templateInfo.find(t => t.id === templateId);
    if (this.debugTemplate) {
      console.log('Template started', templateId, templateAction, templateInfoSelected);
    }

    patchState({
      action: templateAction,
      isCompletedConnectors: false,
      isCompletedConfig: false,
      isCompletedDateRange: false,
      isCompletedFilters: false,
      isCreating: false,
      isCreated: false,
      templateId: templateInfoSelected.id,
      templateTitle: templateInfoSelected.title,
      templateReports: [],
      templateFieldsMap: this.templateFieldsMap[templateId],
      templateFieldsMapKeys: this.templateFieldsMapKeys[templateId],
      templateFieldsColumns: this.templateFieldsColumns[templateId],
      isSingleConnector: templateInfoSelected.isSingleConnector,
    });
  }

  @Action(SetTemplateEditing)
  async setTemplateEditing(
    {getState, patchState}: StateContext<TemplateStateModel>,
    {isEditingToggle, templateId}: SetTemplateEditing
  ) {
    const {templateInfo} = getState();
    const templateInfoSelected: TemplateInfo = templateInfo.find(t => t.id === templateId);

    // Allow editing of fields in all templates
    const isAllowEditFields = true; // templateInfoSelected.connectors.length > 1;

    if (isEditingToggle) {
      patchState({
        action: 'edit',
        templateId,
        isAllowEditFields,
        isCreated: false,
      });
    } else {
      patchState({
        action: 'none',
        isCreated: true,
      });
    }
  }

  @Action(SetTemplateConnectorsAction)
  setConnectors({patchState}: StateContext<TemplateStateModel>, {connectors}: SetTemplateConnectorsAction) {
    // Create stub reports for each connector and begin getting account info for the first connector

    const templateReports = connectors.map((connectorObject: any) => {
      return {
        connector: connectorObject,
        organizationId: '',
        accountId: '',
        config: {},
        apiDataAccount: [],
        apiDataConfig: [],
        isSkipped: false,
        isCompleted: false,
      } as TemplateReportModel;
    });

    patchState({
      isCompletedConnectors: true,
      templateReports,
      templateReportIndex: 0,
    });
  }

  @Action(SetTemplateApiDataAccountAction)
  setTemplateApiDataAccountAction(
    {getState, patchState}: StateContext<TemplateStateModel>,
    {apiDataAccount}: SetTemplateApiDataAccountAction
  ) {
    const {templateReportIndex, templateReports} = getState();

    const templateReportsNew = [];
    templateReports.forEach((report: TemplateReportModel, index: number) => {
      const reportCopy = Object.assign({}, report);
      if (index === templateReportIndex) {
        reportCopy.apiDataAccount = apiDataAccount;
      }
      templateReportsNew.push(reportCopy);
    });

    // if (this.debugTemplate) { console.log('Template with apiDataAccount:', templateReportsNew); }
    patchState({templateReports: templateReportsNew});
  }

  @Action(SetTemplateApiDataConfigAction)
  setTemplateApiDataAccountConfig(
    {getState, patchState}: StateContext<TemplateStateModel>,
    {apiDataConfig}: SetTemplateApiDataConfigAction
  ) {
    const {templateReportIndex, templateReports} = getState();

    const templateReportsNew = [];
    templateReports.forEach((report: TemplateReportModel, index: number) => {
      const reportCopy = Object.assign({}, report);
      if (index === templateReportIndex) {
        reportCopy.apiDataConfig = apiDataConfig;
      }
      templateReportsNew.push(reportCopy);
    });

    // if (this.debugTemplate) { console.log('Template with apiDataConfig:', templateReportsNew); }
    patchState({templateReports: templateReportsNew});
  }

  @Action(SetTemplateNextConnector)
  setTemplateNextConnector({getState, patchState}: StateContext<TemplateStateModel>, {}: SetTemplateNextConnector) {
    const {templateReportIndex, templateReports} = getState();

    // Set template report from current ReportModel state
    // It is necessary to create a new templateReports array since the state objects are read-only

    const templateReportsNew = templateReports.map((report, index) => {
      if (index !== templateReportIndex) {
        return report;
      } else {
        return {
          connector: report.connector,
          organizationId: this.report.organizationId,
          accountId: this.report.accountId,
          config: this.report.config,
          apiDataAccount: report.apiDataAccount,
          apiDataConfig: report.apiDataConfig,
          isSkipped: false,
          isCompleted: true,
        } as TemplateReportModel;
      }
    });

    if (this.debugTemplate) {
      console.log('Template next connector, reports:', templateReportIndex, templateReportsNew);
    }

    // Advance to next report index unless at last connector in template

    let templateReportIndexNext = templateReportIndex;
    let isCompletedConfig = true;

    if (templateReportIndex + 1 < templateReports.length) {
      templateReportIndexNext++;
      isCompletedConfig = false;
    }

    patchState({
      templateReports: templateReportsNew,
      templateReportIndex: templateReportIndexNext,
      isCompletedConfig,
    });
  }

  @Action(SetTemplateSkipConnector)
  setTemplateSkipConnector(
    {getState, patchState, dispatch}: StateContext<TemplateStateModel>,
    {}: SetTemplateSkipConnector
  ) {
    const {templateReportIndex, templateReports} = getState();

    // Skip current connector
    // It is necessary to create a new templateReports array since the state objects are read-only

    const templateReportsNew = templateReports.map((report, index) => {
      if (index !== templateReportIndex) {
        return report;
      } else {
        return {
          connector: report.connector,
          organizationId: null,
          accountId: null,
          config: null,
          apiDataAccount: null,
          apiDataConfig: null,
          isSkipped: true,
          isCompleted: true,
        } as TemplateReportModel;
      }
    });

    if (this.debugTemplate) {
      console.log('Template skip connector, reports:', templateReportIndex, templateReportsNew);
    }

    // Advance to next report index unless at last connector in template

    let templateReportIndexNext = templateReportIndex;
    let isCompletedConfig = true;

    if (templateReportIndex + 1 < templateReports.length) {
      templateReportIndexNext++;
      isCompletedConfig = false;
    }

    patchState({
      templateReports: templateReportsNew,
      templateReportIndex: templateReportIndexNext,
      isCompletedConfig,
    });

    if (isCompletedConfig) {
      // Commpleted configuration for all connectors in template

      let isReportNotSkipped = false;
      templateReportsNew.forEach(r => {
        if (!r.isSkipped) {
          isReportNotSkipped = true;
        }
      });

      if (this.debugTemplate) {
        console.log('Template skip connector (commpleted all connectors), isReportNotSkipped:', isReportNotSkipped);
      }

      if (isReportNotSkipped) {
        dispatch(new SetReportSkipped(isCompletedConfig));
      } else {
        // Finish template since no connector was actuallly configured

        patchState({
          isCreating: false,
          isCreated: true,
        });
      }
    } else {
      dispatch(new SetReportSkipped(isCompletedConfig));
    }
  }

  @Action(SetTemplateCompletedDateRange)
  setTemplateReportsReady({patchState}: StateContext<TemplateStateModel>, {}: SetTemplateCompletedDateRange) {
    if (this.debugTemplate) {
      console.log('Template completed date range');
    }
    patchState({
      isCompletedDateRange: true,
    });
  }

  @Action(SetTemplateCompletedFilters)
  setTemplateCompletedFilters({patchState}: StateContext<TemplateStateModel>, {}: SetTemplateCompletedFilters) {
    if (this.debugTemplate) {
      console.log('Template completed filters');
    }
    patchState({
      isCompletedFilters: true,
    });
  }

  @Action(SetTemplateReports)
  async setTemplateReports({getState, patchState, dispatch}: StateContext<TemplateStateModel>, {}: SetTemplateReports) {
    const {
      templateId,
      templateReports,
      templateFieldsMap,
      templateFieldsMapKeys,
      templateFieldsColumns,
      isSingleConnector,
      templateInfo,
    } = getState();

    const templateInfoSelected: TemplateInfo = templateInfo.find(t => t.id === templateId);

    // Begin creating template
    patchState({
      isCreating: true,
    });

    const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});
    try {
      // Build either single-connector or multi-connector template, using reports and dashboards from external spreadsheet
      this.snackbar.open('Preparing dashboard', null, {
        duration: 2000,
        verticalPosition: 'top',
        panelClass: 'snackbar-multiline',
      });

      if (templateInfoSelected.version === 2) {
        // V2 template

        // Handle dashboard sheets, which exclude data and data-work sheets
        let sheetsExclude = [];
        if (templateInfoSelected.sheetData) {
          sheetsExclude.push(templateInfoSelected.sheetData);
        }
        if (templateInfoSelected.sheetsWork) {
          sheetsExclude = sheetsExclude.concat(templateInfoSelected.sheetsWork);
        }

        if (this.debugTemplate) {
          console.log('Template dashboard sheets work:', templateInfoSelected.sheetsWork);
          console.log('Template dashboard sheets exclude:', sheetsExclude);
        }

        // Delete dashboard sheets
        await this.reportsService.deleteSheetsDashboard(sheetsExclude);

        // Delete data-work sheets
        if (templateInfoSelected.sheetsWork) {
          for (const sheetWork of templateInfoSelected.sheetsWork) {
            await this.reportsService.deleteSheet(sheetWork);
          }
        }

        // Delete and re-create data sheet
        await this.reportsService.deleteSheet(templateInfoSelected.sheetData);
        await this.reportsService.createSheet(templateInfoSelected.sheetData);

        // Get template report definitions from external spreadsheet
        if (this.debugTemplate) {
          console.log('Template selected:', templateId, templateInfoSelected);
        }
        this.snackbar.open('Getting dashboard reports', null, {
          duration: 2000,
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });

        const spreadsheetIdSource = templateInfoSelected.spreadsheetId;
        const reportsList = await this.reportsService.getReportsList(spreadsheetIdSource);
        if (this.debugTemplate) {
          console.log('Template reports external:', spreadsheetIdSource, reportsList);
        }

        // Update the template report definitions
        // For single-connector templates, all reports from the external spreadsheet will be modified and used
        // For multi-connector templates, only those reports from the external spreadsheet for the selected connectors will be modified and used
        const reportsListUpdated: Report[] = [];
        for (const report of reportsList) {
          let templateReport;

          if (isSingleConnector) {
            templateReport = templateReports[0];
          } else {
            templateReport = templateReports.find(r => r.connector.type === report['Connector ID'] && !r.isSkipped);
          }

          // Update the template report organization, account, and configuration
          if (templateReport) {
            if (this.debugTemplate) {
              console.log('Template report to update:', templateReport, report['Connector ID']);
            }

            const friendly = this.reportsService.getReportFriendly(
              true,
              this.apiData,
              templateReport.apiDataAccount,
              templateReport.apiDataConfig,
              templateReport.connector.type,
              templateReport.organizationId,
              templateReport.accountId,
              templateReport.config,
              report.Fields,
              report['Order By'],
              null
            );

            (report.Sheet = templateInfoSelected.sheetData),
              (report['Organization ID'] = templateReport.organizationId);
            report['Account ID'] = templateReport.accountId;
            report.Configuration = templateReport.config;

            if (isSingleConnector) {
              report['Field Names'] = ['template']; // Populate Field Names to identify this as a template report
            }

            report['Start Date'] = this.pmaService.getStringFromDate(this.report.dateRange.start);
            report['End Date'] = this.pmaService.getStringFromDate(this.report.dateRange.end);
            report['Date Range Name'] = this.report.dateRange.predefinedRangeName;
            report['Include Today'] = this.report.dateRange.isIncludeToday;
            report.Friendly = friendly;
            report['Execution ID'] = ' ';
            report.Error = ' ';
            report['Template ID'] = templateId;

            if (this.debugTemplate) {
              console.log('Template report configured:', templateReport);
            }
            reportsListUpdated.push(report);
          }
        }

        // Add all updated reports to config sheet
        if (this.debugTemplate) {
          console.log('Template reports configured:', reportsListUpdated);
        }
        await this.reportsService.addReports(reportsListUpdated);

        // Refresh all reports
        this.snackbar.open('Refreshing ' + reportsListUpdated.length.toString() + ' dashboard reports', null, {
          duration: 15000,
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });
        const results = await this.reportsService.refreshReports('');

        // Show refresh results
        if (this.debugTemplate) {
          console.log('Template refresh results:', results);
        }
        const resultsPrepared = this.reportsService.refreshReportsPrepareResults('all', results);
        if (this.debugTemplate) {
          console.log('Template refresh results prepared:', resultsPrepared);
        }

        if (resultsPrepared.isSnackbarRequireClose) {
          this.snackbar.open(resultsPrepared.message, 'Close', {
            verticalPosition: 'top',
            panelClass: 'snackbar-multiline',
          });
        } else {
          this.snackbar.open(resultsPrepared.message, null, {
            duration: 2000,
            verticalPosition: 'top',
            panelClass: 'snackbar-multiline',
          });
        }

        // Now that the raw data exists, copy all of the data-work sheets and then dashboard sheets from the external spreadsheet
        this.snackbar.open('Creating dashboard', null, {
          duration: 2000,
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });
        const spreadsheetIdDestination = await this.reportsService.getSpreadsheetId();

        if (templateInfoSelected.sheetsWork) {
          await this.reportsService.copySheet(
            spreadsheetIdSource,
            spreadsheetIdDestination,
            templateInfoSelected.sheetsWork,
            []
          );
        }

        await this.reportsService.copySheet(spreadsheetIdSource, spreadsheetIdDestination, [], sheetsExclude);

        // Charts lose their data range (and some options) during the copy
        // So, get the chart ranges from the source spreadsheet dashboard sheets and apply them to the charts in the copied dashboards
        const chartRanges = await this.reportsService.getChartRanges(spreadsheetIdSource, sheetsExclude);
        if (this.debugTemplate) {
          console.log('Template chart ranges:', chartRanges);
        }

        await this.reportsService.setChartRanges(templateInfoSelected.sheetData, chartRanges);
        this.snackbar.open('Dashboard created successfully', null, {
          duration: 2000,
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });
      } else if (templateInfoSelected.version === 1 && !isSingleConnector) {
        // V1 multi-connector templates do not use and external spreadsheet
        // The reports are created manually, with a sheet per connector report, along with a "Totals" sheet for consumption in Data Studio
        // TODO: remove when V1 templates are obsolete
        if (this.debugTemplate) {
          console.log('Template create reports:', templateReports);
        }

        // Create each report in the template that was not skipped
        const fieldNames = templateFieldsColumns;
        const limit = 1000;

        let formulaTotals = '';
        let formulaMerged = '';

        for (const report of templateReports) {
          const connectorType = report.connector.type;

          if (report.isSkipped || !(connectorType in templateFieldsMap) || !this.report.dateRange) {
            continue;
          }

          // Define current report
          if (this.debugTemplate) {
            console.log('Template create report:', report);
          }

          // const sheetName = report.connector.title.replace(/ /g, '');
          const sheetName = report.connector.type.replace(/_/g, '');
          const rangeSelected = sheetName + '!A1';
          const cellName = rangeSelected.split('!')[1];
          const reportId = this.pmaService.getGuidReportId();

          // Template fields
          const templateFields = templateFieldsMap[connectorType];
          const fields = templateFieldsMapKeys.map(fieldMapKey => templateFields[fieldMapKey]);

          // console.log ('templateFieldsMap, templateFieldsMapKeys, templateFieldsColumns:', templateFieldsMap, templateFieldsMapKeys, templateFieldsColumns);
          // console.log ('templateFields, fields:', connectorType, templateFields, fields);
          const dateRange = this.report.dateRange;
          const filters = {
            behaviorIncludeExclude: 'include',
            behaviorAndOr: 'and',
            conditions: [],
          };
          const options = {
            limit,
            orderBy: templateFields.date,
            descending: true,
            showHeader: false,
            showHeaderColumns: true,
            showAllTimeValues: true,
            showNoData: true,
            showGridLines: true,
            showReadableDates: true,
          };

          // Create the sheet if necessary
          await this.reportsService.createSheet(sheetName);

          const mergeRowStart = 1;

          /*
          NOTE: When building the formula to merge sheets, I can merge EVERY sheet starting from cell A1 (which is the header row) because the
          data type for a column is inferred from the majority
          of the row values, and the column header value (which will be in the minority) is considered null.  So when the QUERY cotains the where
          clause "Col1 is not null", then the header rows will not be included.  Somehow Sheets is smart enough to include headers from the very
          first sheet listed howerver !

          From the docs:
          "Each column of data can only hold boolean, numeric (including date/time types) or string values."
          In case of mixed data types in a single column, the majority data type determines the data type of the column for query purposes. Minority data types are considered null values.""
          */
          if (formulaTotals !== '') {
            formulaTotals = formulaTotals + '+';
            formulaMerged = formulaMerged + ';';
            // mergeRowStart = 2;
          }

          formulaTotals = formulaTotals + sheetName + '!CELL_COLUMN' + 'CELL_ROW';
          formulaMerged =
            formulaMerged +
            sheetName +
            '!A' +
            mergeRowStart.toString() +
            ':' +
            this.pmaService.spreadsheetColumnNumToLetter(fields.length + 1);

          // Get report data and add it to the sheet
          // console.log('Adding report:', sheetName, cellName, reportId, report, fields, fieldNames, filters, dateRange, options);
          const result = await this.pmaService.addReportData(
            reportId,
            sheetName,
            cellName,
            options.showHeader,
            report.connector.type,
            report.connector.apiType,
            report.organizationId,
            report.accountId,
            report.config,
            fields,
            fieldNames,
            filters,
            dateRange,
            options,
            false
          );

          // console.log('Added report:', result);
          // Add report to config sheet, including friendly attributes
          const friendly = this.reportsService.getReportFriendly(
            true,
            this.apiData,
            report.apiDataAccount,
            report.apiDataConfig,
            report.connector.type,
            report.organizationId,
            report.accountId,
            report.config,
            fields,
            options.orderBy,
            null
          );

          // console.log('Adding report config:', reportId, sheetName, cellName, friendly);
          await this.reportsService.addReport(
            reportId,
            sheetName,
            sheetName,
            this.pmaService.spreadsheetGetRangeComponent(rangeSelected, 'start') as string,
            report.connector.type,
            report.organizationId,
            report.accountId,
            report.config,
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
        }

        // Complete formula for totals sheet
        formulaTotals = '=sum(' + formulaTotals + ')'; // =sum(FacebookAds!CELL_COLUMNCELL_ROW+MicrosoftAds!CELL_COLUMNCELL_ROW)
        formulaMerged = '=QUERY({' + formulaMerged + '}, "where Col1 is not null")'; // =QUERY({FacebookAds!A1:E;MicrosoftAds!A2:E}, "where Col1 is not null")
        // console.log('Merging data', formulaMerged);

        // Create the sheet with merged data
        await this.reportsService.createSheet(this.templateSheetNameMerged);
        await this.reportsService.addTemplateMerged(this.templateSheetNameMerged, formulaMerged);
      }
    } catch (e) {
      console.log(e);
      dialogRef.close();

      setTimeout(() => {
        this.snackbar.open(e.message, 'Close', {verticalPosition: 'top'});
      }, 500);
    } finally {
      dialogRef.close();
    }

    // Finish template flow

    if (this.debugTemplate) {
      console.log('Template finished', templateReports);
    }

    patchState({
      isCreating: false,
      isCreated: true,
    });

    // Update list of reports

    await this.reportsService.refreshReportsList();
  }

  @Action(AddTemplateReports)
  async addTemplateReports({getState, patchState, dispatch}: StateContext<TemplateStateModel>, {}: AddTemplateReports) {
    const {
      templateId,
      templateReports,
      templateFieldsMap,
      templateFieldsMapKeys,
      templateFieldsColumns,
      isSingleConnector,
      templateInfo,
    } = getState();

    const templateInfoSelected: TemplateInfo = templateInfo.find(t => t.id === templateId);

    // Begin creating template
    patchState({
      isCreating: true,
    });

    const dialogRef = this.dialog.open(MatSpinner, {disableClose: true});
    try {
      // Add connectors to a V2 multi-connector template
      this.snackbar.open('Adding template reports', null, {
        duration: 2000,
        verticalPosition: 'top',
        panelClass: 'snackbar-multiline',
      });

      // Get template report definitions from external spreadsheet
      if (this.debugTemplate) {
        console.log('Template selected:', templateId, templateInfoSelected);
      }
      this.snackbar.open('Getting dashboard reports', null, {
        duration: 2000,
        verticalPosition: 'top',
        panelClass: 'snackbar-multiline',
      });

      const spreadsheetIdSource = templateInfoSelected.spreadsheetId;
      const reportsList = await this.reportsService.getReportsList(spreadsheetIdSource);
      if (this.debugTemplate) {
        console.log('Template reports external:', spreadsheetIdSource, reportsList);
      }

      // Update the template report definitions from the external spreadsheet for the selected connectors
      const reportsListUpdated: Report[] = [];
      for (const report of reportsList) {
        // Update the template report organization, account, and configuration
        const templateReport = templateReports.find(r => r.connector.type === report['Connector ID'] && !r.isSkipped);
        if (templateReport) {
          if (this.debugTemplate) {
            console.log('Template report to add:', templateReport, report['Connector ID']);
          }

          const friendly = this.reportsService.getReportFriendly(
            true,
            this.apiData,
            templateReport.apiDataAccount,
            templateReport.apiDataConfig,
            templateReport.connector.type,
            templateReport.organizationId,
            templateReport.accountId,
            templateReport.config,
            report.Fields,
            report['Order By'],
            null
          );

          (report.Sheet = templateInfoSelected.sheetData), (report['Organization ID'] = templateReport.organizationId);
          report['Account ID'] = templateReport.accountId;
          report.Configuration = templateReport.config;

          if (isSingleConnector) {
            report['Field Names'] = ['template']; // Populate Field Names to identify this as a template report
          }

          report['Start Date'] = this.pmaService.getStringFromDate(this.report.dateRange.start);
          report['End Date'] = this.pmaService.getStringFromDate(this.report.dateRange.end);
          report['Date Range Name'] = this.report.dateRange.predefinedRangeName;
          report['Include Today'] = this.report.dateRange.isIncludeToday;
          report.Friendly = friendly;
          report['Execution ID'] = ' ';
          report.Error = ' ';
          report['Template ID'] = templateId;

          if (this.debugTemplate) {
            console.log('Template report configured:', templateReport);
          }
          reportsListUpdated.push(report);
        }
      }

      // Add all new reports to config sheet
      if (this.debugTemplate) {
        console.log('Template reports configured:', reportsListUpdated);
      }
      await this.reportsService.addReports(reportsListUpdated);

      // Refresh all reports
      this.snackbar.open('Refreshing ' + reportsListUpdated.length.toString() + ' dashboard reports', null, {
        duration: 15000,
        verticalPosition: 'top',
        panelClass: 'snackbar-multiline',
      });
      const results = await this.reportsService.refreshReports('');

      // Show refresh results
      if (this.debugTemplate) {
        console.log('Template refresh results:', results);
      }
      const resultsPrepared = this.reportsService.refreshReportsPrepareResults('all', results);
      if (this.debugTemplate) {
        console.log('Template refresh results prepared:', resultsPrepared);
      }

      if (resultsPrepared.isSnackbarRequireClose) {
        this.snackbar.open(resultsPrepared.message, 'Close', {
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });
      } else {
        this.snackbar.open(resultsPrepared.message, null, {
          duration: 2000,
          verticalPosition: 'top',
          panelClass: 'snackbar-multiline',
        });
      }
    } catch (e) {
      console.log(e);
      dialogRef.close();

      setTimeout(() => {
        this.snackbar.open(e.message, 'Close', {verticalPosition: 'top'});
      }, 500);
    } finally {
      dialogRef.close();
    }

    // Finish template flow

    if (this.debugTemplate) {
      console.log('Template finished', templateReports);
    }

    patchState({
      isCreating: false,
      isCreated: true,
    });

    // Update list of reports

    await this.reportsService.refreshReportsList();
  }
}
