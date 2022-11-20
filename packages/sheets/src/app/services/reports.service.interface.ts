import {Injectable} from '@angular/core';
import {DateRange, Report, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {APIDataModel} from '../store/api-data/api-data.state';
import {Subject} from 'rxjs';

// Report service abstraction

@Injectable({
  providedIn: 'root',
})
export abstract class ReportsService {
  sheetPmaConfig = 'PMA Config';

  reportList: Report[] = [];
  reportListSort = 'report'; // ['report', 'sheet', 'connector']
  isReportListLoading = false;

  rangeReports = 'A1:Y99';
  rangeCurrent = '';

  constructor() {}

  // Communicate changes in range selection to the app

  rangeChangedSource = new Subject<string>();
  rangeChanged$ = this.rangeChangedSource.asObservable();

  // Local settings

  getLocalStorage(key: string) {
    try {
      const value = localStorage.getItem(key);
      return value;
    } catch (e) {
      return undefined;
    }
  }

  setLocalStorage(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {}
  }

  // Report list

  abstract refreshReportsList(): Promise<void>;

  abstract getReportsList(spreadsheetId: string): Promise<Report[]>;

  abstract getSheetName(): Promise<string>;

  abstract getSheetRange(): Promise<string>;

  sortReportList() {
    const sort = this.getLocalStorage('reportListSort');
    if (sort) {
      this.reportListSort = sort;
    }

    if (this.reportListSort === 'report') {
      this.reportList.sort((a, b) => (a.Name.toLowerCase() < b.Name.toLowerCase() ? -1 : 1));
    } else if (this.reportListSort === 'sheet') {
      this.reportList.sort((a, b) => (a.Sheet + a.Cell < b.Sheet + b.Cell ? -1 : 1));
    } else if (this.reportListSort === 'connector') {
      this.reportList.sort((a, b) => (a['Connector ID'] < b['Connector ID'] ? -1 : 1));
    }
  }

  // Report validation

  abstract sheetExists(sheetName: string): Promise<boolean>;

  abstract validateReportCreate(fieldsCount: number, rowsCount: number): Promise<string>;

  abstract validateReportUpdate(
    id: string,
    reportAddress: string,
    fieldsCount: number,
    rowsCount: number
  ): Promise<string>;

  abstract validateReportMove(
    id: string,
    reportAddress: string,
    fieldsCount: number,
    rowsCount: number
  ): Promise<string>;

  abstract validateReportLocation(sheetName: string, cellName: string): Promise<string>;

  // Report actions

  abstract removeReport(id: string): Promise<void>;

  abstract removeReportsForTemplate(): Promise<void>;

  abstract duplicateReport(id: string, sheetName: string, cellName: string, reportId: string): Promise<void>;

  abstract moveReport(id: string, sheetName: string, cellName: string): Promise<void>;

  abstract refreshReports(id: string): Promise<any[]>;

  abstract addReport(
    id: string,
    name: string,
    sheet: string,
    cell: string,
    connector: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    fieldNames: string[],
    filters: ReportFilter,
    dateRange: DateRange,
    options: ReportOptions,
    friendly: string
  ): Promise<void>;

  abstract addReports(reports: Report[]);

  abstract updateReport(
    id: string,
    name: string,
    sheet: string,
    cell: string,
    connector: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    fieldNames: string[],
    filters: ReportFilter,
    dateRange: DateRange,
    options: ReportOptions,
    friendly: string,
    templateId: string
  ): Promise<void>;

  abstract updateReportTemplateDateRange(dateRange: DateRange): Promise<void>;

  abstract updateReportResult(id: string, executionId: string, error: string): Promise<void>;

  abstract addReportIsOverlap(
    id: string,
    reportAddress: string,
    columnsCount: number,
    rowsCount: number
  ): Promise<Report>;

  abstract addReportIsOverlapCompare(
    startColumn: number,
    endColumn: number,
    startColumnExisting: number,
    endColumnExisting: number,
    startRow: number,
    endRow: number,
    startRowExisting: number,
    endRowExisting: number
  ): boolean;

  // Helper methods

  formatDate(date: string | Date) {
    if (typeof date === 'string') {
      return date;
    }

    let day = String(date.getDate());
    day = day.length === 1 ? '0' + day : day;
    let month = String(date.getMonth() + 1);
    month = month.length === 1 ? '0' + month : month;

    return [date.getFullYear(), month, day].join('-');
  }

  getReportFriendly(
    isTemplate: boolean,
    apiData: APIDataModel,
    templateDataAccounts: any[],
    templateDataConfig: any[],
    connector: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    fieldOrder: string,
    filters: any
  ): string {
    // Get friendly report info as a JSON string

    let accountConfigLabel = '';
    let fieldsMetric = [];
    let fieldsDimension = [];
    let fieldOrderBy = '';

    if (isTemplate) {
      // console.log('Template friendly:', apiData, templateDataAccounts, templateDataConfig);
    }

    try {
      // Connectors, organizations

      const connectorObject = apiData.connectors.find(c => c.type === connector);
      const organization = apiData.organizations.find(c => c.id === organizationId);

      // Account

      let account;
      if (isTemplate) {
        account = templateDataAccounts.find(a => a.id === accountId);
      } else {
        account = apiData.accounts.find(a => a.id === accountId);
      }

      // console.log('Friendly account:', accountId, apiData.accounts, account);

      // Config (account)

      let accountConfigObject;
      let accountConfigName;
      if (isTemplate) {
        accountConfigObject = templateDataConfig.find(c => c.name.indexOf('account') > -1);
      } else {
        accountConfigObject = apiData.config.find(c => c.name.indexOf('account') > -1);
      }

      try {
        if (accountConfigObject) {
          accountConfigName = accountConfigObject.name;
          // console.log('Friendly config:', apiData.config, accountConfigObject, accountConfigName, config);

          if (Array.isArray(config[accountConfigName])) {
            config[accountConfigName].forEach(accountValue => {
              const accountConfig = accountConfigObject.options.find(o => o.value === accountValue);
              if (accountConfig) {
                if (accountConfigLabel !== '') {
                  accountConfigLabel = accountConfigLabel + ', ';
                }

                accountConfigLabel = accountConfigLabel + accountConfig.label;
              }
            });
          } else {
            const accountConfig = accountConfigObject.options.find(o => o.value === config[accountConfigName]);
            accountConfigLabel = accountConfig.label;
          }
        }
      } catch (e) {
        console.log('Friendly config exception:', e);
      }

      // console.log('Template friendly account, config:', accountId, account, accountConfigObject, config.account, accountConfig);

      // Fields (remove tables)

      if (isTemplate) {
        // Template fields don't have friendly names because I never fetched the API data for fields

        fieldsMetric = fields.slice(1, fields.length);
        fieldsDimension = [fields[0]];
        fieldOrderBy = fields[0];
      } else {
        let fieldFound;
        fields.forEach(fieldName => {
          fieldFound = apiData.schema.find(f => f.name === fieldName && f.semantics.conceptType === 'METRIC');
          if (fieldFound) {
            fieldsMetric.push(this.cleanFieldName(fieldFound));
          }
        });

        fields.forEach(fieldName => {
          fieldFound = apiData.schema.find(f => f.name === fieldName && f.semantics.conceptType === 'DIMENSION');
          if (fieldFound) {
            fieldsDimension.push(this.cleanFieldName(fieldFound));
          }
        });

        fieldFound = apiData.schema.find(f => f.name === fieldOrder);
        if (fieldFound) {
          fieldOrderBy = this.cleanFieldName(fieldFound);
        }
      }

      // Filters

      let filtersInfo = 'None';
      if (filters && filters.conditionGroups && filters.conditionGroups.length > 0) {
        filtersInfo = filters.conditionGroups.length + ' conditions'; // TODO: Improve filter summary. E.G. 'Include data based on fields: blah blah'
      }

      // Friendly object

      const friendlyObject = {
        connector: connectorObject.title,
        organization: organization ? organization.name : 'Unknown',
        account: account.displayName,
        accountConfig: accountConfigLabel,
        fieldsMetric,
        fieldsDimension,
        fieldOrderBy,
        filters: filtersInfo,
      };

      // console.log('Friendly:', friendlyObject, JSON.stringify(friendlyObject));
      return JSON.stringify(friendlyObject);
    } catch (e) {
      console.log('getReportFriendly error', e);
      return '{}';
    }
  }

  cleanFieldName(field: any) {
    return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label).replace(
      ' [collection]',
      ''
    );
  }

  refreshReportsPrepareResults(refreshWhat: string, results: any) {
    // Prepare refresh results message
    let isError = false;
    let successCount = 0;
    let message = '';
    let messageFinal = '';
    let isSnackbarRequireClose = false;

    // Collect results messages (error or non-error)
    results.forEach(result => {
      if (result.isError) {
        isError = true;
      } else {
        successCount++;
      }

      if (result.message !== '') {
        message = message + result.reportName + ': ' + result.message + '\n\n';
      }
    });

    // Build result message
    if (!isError) {
      // No errors occurred, but include non-error messages
      messageFinal = refreshWhat === 'all' ? 'All reports refreshed' : 'Report refreshed';

      if (message !== '') {
        messageFinal = messageFinal + '\n\n' + message;
        isSnackbarRequireClose = true;
      }
    } else {
      // One or more errors occurred
      isSnackbarRequireClose = true;

      if (results.length > 1) {
        messageFinal = successCount.toString() + ' reports refreshed\n\n' + message;
      } else {
        messageFinal = message;
      }
    }

    return {
      message: messageFinal,
      isSnackbarRequireClose,
    };
  }

  // Excel-specfic methods

  async getOfficePlatform(): Promise<string> {
    return '';
  }

  // Document properties

  abstract getSpreadsheetId(): Promise<string>;

  abstract getConfigSheetId(): Promise<string>;

  abstract getSpreadsheetName(): Promise<string>;

  abstract getSpreadsheetOwner(): Promise<string>;

  abstract getSpreadsheetEditors(): Promise<string>;

  abstract getSheetNames(): Promise<string[]>;

  // Scheduled refresh (Sheets only)

  abstract getSchedledRefresh(spreadsheetId: string): Promise<any>;

  abstract setSchedledRefresh(
    spreadsheetId: string,
    organizationId: string,
    schedule: string,
    timezoneName: string,
    apiKey: string,
    emailConfig: any
  ): Promise<string>;

  abstract testSchedledRefresh(triggerId: string): Promise<string>;

  // Create and delete sheets

  abstract createSheet(sheetName: string): Promise<any>;

  abstract deleteSheet(sheetName: string): Promise<any>;

  // Templates (Google Sheets only)

  abstract deleteSheetsDashboard(sheetsExclude: string[]);

  abstract addTemplateMerged(sheetNameMerged: string, formulaTotals: string): Promise<void>;

  abstract copySheet(
    spreadsheetIdSource: string,
    spreadsheetIdDestination: string,
    sheetsInclude: string[],
    sheetsExclude: string[]
  ): Promise<void>;

  abstract getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]): Promise<any>;

  abstract setChartRanges(sheetName: string, chartRanges: any): Promise<void>;
}
