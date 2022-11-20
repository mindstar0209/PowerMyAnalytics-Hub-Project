import {Injectable} from '@angular/core';
import {PMAService} from './pma.service.interface';
import {DateRange, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';

declare global {
  interface Window {
    google: any;
  } // TODO, find the type for Google Appsscript runner :)
}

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

// Implement PMA Service for Google Sheets

@Injectable({
  providedIn: 'root',
})
export class PMAServiceGoogleSheets extends PMAService {
  constructor() {
    super();
    this.isSignedIn = true;
  }

  scriptRunner = scriptRunPromise();

  // API

  async getConnectors() {
    return this.scriptRunner.getConnectors(this.tokenOverride);
  }

  async getOrganizations() {
    return this.scriptRunner.getOrganizations(this.tokenOverride);
  }

  async getOrganizationAccounts(organizationId: string, connector: string) {
    return this.scriptRunner.getOrganizationAccounts(organizationId, connector, this.tokenOverride);
  }

  async getConfig(connector: string, connectorApiType: string, organizationId: string, accountId: string) {
    return this.scriptRunner.getConfig(connector, connectorApiType, organizationId, accountId, this.tokenOverride);
  }

  async getSchema(connector: string, connectorApiType: string, organizationId: string, accountId: string, config: any) {
    return this.scriptRunner.getSchema(
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      this.tokenOverride
    );
  }

  async getData(
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    filters: ReportFilter,
    dateRange: DateRange,
    options: ReportOptions
  ) {
    // Get report data
    // NOTE: This method is not called for Sheets client-side. It is called by addReportData() on the server-side.

    const stringDateRange = {
      start: dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
      end: dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
    };

    return this.scriptRunner.getData(
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      fields,
      filters,
      stringDateRange,
      options,
      this.tokenOverride
    );
  }

  // Spreadsheet interaction

  async addReportData(
    reportId: string,
    sheetName: string,
    cellName: string,
    isAddHeader: boolean,
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    fieldNames: string[],
    filters: ReportFilter,
    dateRange: DateRange,
    options: ReportOptions,
    isReturnData: boolean
  ) {
    const stringDateRange = {
      start: dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
      end: dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    const spreadsheetId = '';

    return this.scriptRunner.addReportData(
      reportId,
      sheetName,
      cellName,
      isAddHeader,
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      fields,
      fieldNames,
      filters,
      stringDateRange,
      options,
      this.tokenOverride,
      spreadsheetId
    );
  }

  // Auth

  async authSignIn() {
    this.apiKey = await this.getApiKeySheets();
    return this.apiKey;
  }

  async getApiKeySheets(): Promise<string> {
    return this.scriptRunner.getAccessToken();
  }

  // Helpers

  async isAdminUser(): Promise<boolean> {
    return this.scriptRunner.isAdminUser();
  }

  async getUserEmail(): Promise<string> {
    return this.scriptRunner.getUserEmail();
  }

  async getSpreadsheetTimeZone(): Promise<string> {
    return this.scriptRunner.getSpreadsheetTimeZone();
  }

  async getDocumentUrl(): Promise<string> {
    return this.scriptRunner.getDocumentUrl();
  }

  async getDocumentProperties(): Promise<string> {
    return this.scriptRunner.getDocumentUrl();
  }

  async getAppsScriptVersion(): Promise<string> {
    return this.scriptRunner.getAppsScriptVersion();
  }

  // Bug report

  async bugReport(endpoint: string, token: string, ticketData: any): Promise<any> {
    return this.scriptRunner.bugReport(endpoint, token, ticketData);
  }

  // Alert

  async showAlert(
    message: string,
    snackbarCloseButton: boolean,
    snackbarPosition: string,
    snackbarDuration: number,
    snackbarClass: string = '',
    isHandleLinks: boolean = true,
    linkLabel: string = ''
  ) {
    // Show alert using snackbar, or optionally with a dialog when the message contains hyperlink(s)
    if (isHandleLinks && message.indexOf('http') > -1) {
      return this.scriptRunner.showAlertWithLink(message, linkLabel);
    } else {
      return super.showAlert(
        message,
        snackbarCloseButton,
        snackbarPosition,
        snackbarDuration,
        snackbarClass,
        isHandleLinks,
        linkLabel
      );
    }
  }
}
