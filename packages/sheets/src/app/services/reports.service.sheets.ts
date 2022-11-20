import {Injectable} from '@angular/core';
import {DateRange, Report, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {ReportsService} from './reports.service.interface';
import {PMAService} from '../services/pma.service.interface';

// Bridge to Google app script for Google Sheets add-in

function scriptRunPromise(): any {
  const gs = {};
  const ks = Object.keys(window.google.script.run);

  for (const scriptKey of ks) {
    gs[scriptKey] = (k => {
      // tslint:disable
      return function () {
        // tslint:disable
        const args = arguments;

        return new Promise((resolve, reject) => {
          window.google.script.run
            .withSuccessHandler((...args) => {
              console.log('Success', k, args);
              // @ts-ignore
              resolve(...args);
            })
            .withFailureHandler((...args) => {
              console.error('Failed', k, args);
              alert(args[0].message);
              reject(...args);
            })
            [k].apply(window.google.script.run, args);

          // Log server-side function execution

          console.log('Running', k, args);
        });
      };
    })(scriptKey);
  }
  return gs;
}

// Implement Reports service for Google Sheets

@Injectable({
  providedIn: 'root',
})
export class ReportsServiceGoogleSheets extends ReportsService {
  scriptRunner = scriptRunPromise();

  constructor(private pmaService: PMAService) {
    super();

    this.initialize();
    // console.log("window['google']", window['google']);
  }

  async initialize() {
    this.isReportListLoading = true;
    await this.refreshReportsList();
    this.isReportListLoading = false;

    // Detect changes in selected range by polling the server-side state, but allow time to load the add-in before polling for selection changes
    // NOTE: Don't do this, it is too expensive and unncessary.

    // setTimeout(this.rangeChangeEventHandler.bind(this), 1000);
  }

  // Range changed event handling

  rangeChangeEventHandler() {
    // Poll the server-side selection state by running function getSheetRange() a few times per second. UGH

    window.google.script.run
      .withSuccessHandler(
        function (range) {
          if (this.rangeCurrent !== range) {
            this.rangeChange(range);
          }
          setTimeout(this.rangeChangeEventHandler.bind(this), 500);
        }.bind(this)
      )
      .withFailureHandler(
        function () {
          setTimeout(this.rangeChangeEventHandler.bind(this), 500);
        }.bind(this)
      )
      .getSheetRange();
  }

  rangeChange(range) {
    this.rangeCurrent = range;
    this.rangeChangedSource.next(range);
  }

  // Report list

  async refreshReportsList() {
    this.reportList = await this.getReportsList();
    this.sortReportList();
  }

  async getReportsList(spreadsheetId: string = '') {
    const result = this.scriptRunner.getReportsList(spreadsheetId);
    return result;
  }

  // Report validation

  async getSheetName() {
    return this.scriptRunner.getSheetName();
  }

  async getSheetRange() {
    return this.scriptRunner.getSheetRange();
  }

  async sheetExists(sheetName: string) {
    return this.scriptRunner.sheetExists(sheetName);
  }

  async validateReportCreate(fieldsCount: number, rowsCount: number) {
    return this.scriptRunner.validateReportCreate(fieldsCount, rowsCount);
  }

  async validateReportUpdate(id: string, reportAddress: string, fieldsCount: number, rowsCount: number) {
    return this.scriptRunner.validateReportUpdate(id, reportAddress, fieldsCount, rowsCount);
  }

  async validateReportMove(id: string, reportAddress: string, fieldsCount: number, rowsCount: number) {
    return this.scriptRunner.validateReportMove(id, reportAddress, fieldsCount, rowsCount);
  }

  async validateReportLocation(sheetName: string, cellName: string) {
    return this.scriptRunner.validateReportLocation(sheetName, cellName);
  }

  // Report create/edit

  async removeReport(id: string) {
    return this.scriptRunner.removeReport(id);
  }

  async removeReportsForTemplate() {
    return this.scriptRunner.removeReportsForTemplate();
  }

  async refreshReports(id: string) {
    const isScheduledRefresh = false;
    return this.scriptRunner.refreshReports(id, isScheduledRefresh);
  }

  async addReport(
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
  ): Promise<void> {
    const stringDateRange = {
      start:
        dateRange.start instanceof Date
          ? this.pmaService.getStringFromDate(dateRange.start)
          : dateRange.start.substr(0, 10),
      end:
        dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    return this.scriptRunner.addReport(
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
      stringDateRange,
      options,
      friendly
    );
  }

  async addReports(reports: Report[]) {
    return this.scriptRunner.addReports(reports);
  }

  async updateReport(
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
  ): Promise<void> {
    const stringDateRange = {
      start:
        dateRange.start instanceof Date
          ? this.pmaService.getStringFromDate(dateRange.start)
          : dateRange.start.substr(0, 10),
      end:
        dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    return this.scriptRunner.updateReport(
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
      stringDateRange,
      options,
      friendly,
      templateId
    );
  }

  async updateReportTemplateDateRange(dateRange: DateRange): Promise<void> {
    const stringDateRange = {
      start:
        dateRange.start instanceof Date
          ? this.pmaService.getStringFromDate(dateRange.start)
          : dateRange.start.substr(0, 10),
      end:
        dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    return this.scriptRunner.updateReportTemplateDateRange(stringDateRange);
  }

  async updateReportResult(id: string, executionId: string, error: string): Promise<void> {
    return this.scriptRunner.updateReportResult(id, executionId, error);
  }

  async duplicateReport(id: string, sheetName: string, cellName: string, reportId: string) {
    return this.scriptRunner.duplicateReport(id, sheetName, cellName, reportId, this.pmaService.tokenOverride);
  }

  async moveReport(id: string, sheetName: string, cellName: string) {
    return this.scriptRunner.moveReport(id, sheetName, cellName);
  }

  // The following 2 methods are implemented and used only in apps script, so provide default implementations here

  async addReportIsOverlap(
    id: string,
    reportAddress: string,
    columnsCount: number,
    rowsCount: number
  ): Promise<Report> {
    return Promise.resolve({} as Report);
  }

  addReportIsOverlapCompare(
    startColumn: number,
    endColumn: number,
    startColumnExisting: number,
    endColumnExisting: number,
    startRow: number,
    endRow: number,
    startRowExisting: number,
    endRowExisting: number
  ): boolean {
    return false;
  }

  // Document properties

  async getSpreadsheetId() {
    return this.scriptRunner.getSpreadsheetId();
  }

  async getConfigSheetId() {
    return '';
  }

  async getSpreadsheetName() {
    return this.scriptRunner.getSpreadsheetName();
  }

  async getSpreadsheetOwner() {
    return this.scriptRunner.getSpreadsheetOwner();
  }

  async getSpreadsheetEditors() {
    return this.scriptRunner.getSpreadsheetEditors();
  }

  async getSheetNames() {
    return this.scriptRunner.getSheetNames();
  }

  // Scheduled refresh

  async getSchedledRefresh(spreadsheetId: string) {
    return this.scriptRunner.triggerDatabaseSelectFromSpreadsheet(spreadsheetId);
  }

  async setSchedledRefresh(
    spreadsheetId: string,
    organizationId: string,
    schedule: string,
    timezoneName: string,
    apiKey: string,
    emailConfig: any
  ) {
    return this.scriptRunner.triggerClockUpdateForSheet(
      spreadsheetId,
      organizationId,
      schedule,
      timezoneName,
      apiKey,
      emailConfig
    );
  }

  async testSchedledRefresh(triggerId: string) {
    return this.scriptRunner.triggerClockHandler(triggerId);
  }

  // Create and delete sheets

  async createSheet(sheetName: string) {
    return this.scriptRunner.createSheet(sheetName);
  }

  async deleteSheet(sheetName: string) {
    return this.scriptRunner.deleteSheet(sheetName);
  }

  // Template

  async deleteSheetsDashboard(sheetsExclude: string[]) {
    return this.scriptRunner.deleteSheetsDashboard(sheetsExclude);
  }

  async addTemplateMerged(sheetNameMerged: string, formulaMerged: string) {
    return this.scriptRunner.addTemplateMerged(sheetNameMerged, formulaMerged);
  }

  async copySheet(
    spreadsheetIdSource: string,
    spreadsheetIdDestination: string,
    sheetsInclude: string[],
    sheetsExclude: string[]
  ) {
    return this.scriptRunner.copySheet(spreadsheetIdSource, spreadsheetIdDestination, sheetsInclude, sheetsExclude);
  }

  async getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]) {
    return this.scriptRunner.getChartRanges(spreadsheetIdSource, sheetsExclude);
  }

  async setChartRanges(sheetName: string, chartRanges: any): Promise<void> {
    return this.scriptRunner.setChartRanges(sheetName, chartRanges);
  }
}
