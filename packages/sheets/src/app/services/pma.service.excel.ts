import {Injectable} from '@angular/core';
import {PMAService} from './pma.service.interface';

import {DateRange, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {Authenticator} from '@microsoft/office-js-helpers';
import {MatSnackBarVerticalPosition} from '@angular/material/snack-bar';

//TODO: this should be replaced by import {DUMMY_ACCOUNT_ID, getEndpointSuffix} from '@pma/shared/utils/url/url';
//but it is not working for excel and does for web.
export const DUMMY_ACCOUNT_ID = 'DUMMY_ACCOUNT_ID';
const DUMMY_FUNCTION_NAME = 'connectors-dummy-http';

export function getEndpointSuffix(
  endpoint: 'config' | 'schema' | 'report',
  connectorType: string,
  accountId: string
): string {
  const url =
    accountId === DUMMY_ACCOUNT_ID
      ? `${DUMMY_FUNCTION_NAME}/${endpoint}`
      : `connectors-${connectorType.replace('_', '-')}-${endpoint}`;
  // console.log('getConnectorUrl', url);
  return url;
}

interface StringHash {
  [key: string]: any;
}

// Implement PMA Service for Microsoft Excel

@Injectable({
  providedIn: 'root',
})
export class PMAServiceMicrsoftExcel extends PMAService {
  requestSource = 'excel';

  // OAuth configuration

  readonly oAuth = {
    serviceName: 'pma', // Authentication service
    type: 'OAUTH2', // oAuth type
    clientId: 'PMA-GDS-YW1pdA', // Public client ID
    authorizationURL: this.frontend, // Authorization URL
    tokenURL: this.backend + 'http-thirdParty-token', // Access token URL
  };

  // Debug

  isDebugApi = false; // PRODUCTION: Set to false

  constructor() {
    super();

    // Authentication

    this.authenticator = new Authenticator();
    this.authState = this.getGuid().replace(/-/g, '');
    this.authRegister();
  }

  // Excel authentication, using API key explicitly or using OfficeHelpers for Google auth

  authRegister(): void {
    // Register OAuth endpoint for PMA where:
    // 1. response_type isn't actually used
    // 2. scope = nothing
    // 3. state = whatever

    // https://hub.powermyanalytics.com/organizations/?response_type=code&client_id=PMA-GS-YW1pdA&redirect_uri=https:%2F%2Flocalhost:3000&scope=&state=test1&approval_prompt=force
    // https://hub.powermyanalytics.com/organizations/?response_type=code&client_id=PMA-GS-YW1pdA&redirect_uri=https:%2F%2Fpma-excel-addin.azurewebsites.net&state=test1&approval_prompt=force&scope=

    const endpoint = this.authenticator.endpoints.add(this.authProvider, {
      clientId: this.oAuth.clientId,
      baseUrl: this.frontend,
      authorizeUrl: '', // The final authorize URL is constructed as baseUrl + authorizeUrl
      tokenUrl: this.backend + 'http-thirdParty-token',
      // redirectUrl: 'https://localhost:3000', // Defaults to window.location.origin
      responseType: 'code', // use 'code' for Authorization Code flow, or 'token' for Implicit flow  (this is ignored by PMA)
      scope: '',
      extraQueryParameters: {
        // Additional object for query parameters
        approval_prompt: 'force',
        state: this.authState,
        orgRoute: 'providers', // New website redirect
      },
    });

    if (this.isDebugApi) {
      console.log('PMA endpoint:');
      console.log(endpoint);
    }
  }

  authSignOut(): void {
    // Remove token from local storage

    this.authenticator.tokens.delete(this.authProvider);
  }

  authSignIn() {
    return this.authenticator.authenticate(this.authProvider);
  }

  async authReset() {
    // Re-authenticate

    const token = await this.authSignIn();
    this.apiKey = token.access_token;
  }

  // API

  async makeRequest(endpoint: string, requestMethod: string, requestPayload?: any) {
    const errorPma = 'Request failed! Please contact PMA for support.';
    const errorAuth = 'Please re-authenticate with Power My Analytics';
    const errorServer =
      'The server encountered an error and could not complete your request. Please try again in 30 seconds.';
    const errorServerTimout =
      'Request timed out. Please try again later, or reduce the date range or number of accounts requested.';
    const errorServerUnable =
      'Unable to handle the request. Please reduce the date range or number of accounts requested.';

    let token = this.apiKey;

    if (this.tokenOverride !== '') {
      token = this.tokenOverride;
    }

    const separator = endpoint.indexOf('?') > -1 ? '&' : '?';
    let url = this.backend + endpoint + separator + 'source=' + this.requestSource;

    let isReportRequest = false;
    if (url.indexOf('-report') > -1) {
      isReportRequest = true;
    }

    // Request compressed report data
    if (isReportRequest) {
      url = url + '&compress=1';
    }

    // Show report request for admins
    const isAdmin = await this.isAdminUser();
    if (isAdmin && isReportRequest) {
      console.log('Request url:', url);
      console.log('Request payload:', token, JSON.stringify(requestPayload));
    }

    // Make request with retry logic
    let response;
    let resCode;
    let text = '';
    let json;
    let errorMessage;
    let exceptionMessage;
    let asyncId;
    let asyncTimeout = false;
    let requestStart = Date.now();

    let tries = 0;
    const triesMax = 3;
    while (tries < triesMax || (asyncId && !asyncTimeout)) {
      try {
        if (requestMethod === 'get') {
          response = await fetch(url, {
            method: 'GET',
            headers: {Authorization: 'Bearer ' + token},
          });
        } else if (requestMethod === 'post') {
          response = await fetch(url, {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestPayload),
          });
        }

        resCode = response.status;
        text = await response.text();
        json = JSON.parse(text);
        tries = triesMax;

        // Handle async report requests
        if ('asyncId' in json) {
          // The async request did not complete yet so try again after a delay
          asyncId = json.asyncId;
          if (url.indexOf('asyncId') === -1) {
            url = url + '&asyncId=' + asyncId;
          }

          // Try for several minutes
          const elapsedSeconds = (Date.now() - requestStart) / 1000;
          if (elapsedSeconds > 10 * 60) {
            asyncTimeout = true;
          } else {
            await this.wait(10000);
          }

          console.log('Report request async check:', asyncId, (Date.now() - requestStart) / 1000);
        } else if (!('asyncId' in json) && url.indexOf('asyncId') > -1) {
          // The async request completed
          console.log('Report request async completed:', asyncId);
          asyncId = undefined;
        }
      } catch (e) {
        // Retry request for specific errors when JSON is not returned
        exceptionMessage = e.message;
        console.log('Request exception:', exceptionMessage, resCode, text);

        if ((!resCode || resCode === 408 || resCode === 504) && isReportRequest && url.indexOf('async') === -1) {
          // The synchronous report request timed out so use async method. A 504 timeout can be caused by Angular service worker
          url += '&async';
          requestStart = Date.now();
          tries = 0;
          console.log('Report request async, try async method after synchronous timeout');
        } else if (
          text.indexOf('Please try again in 30 seconds') > -1 ||
          text.indexOf('Error: could not handle the request') > -1
        ) {
          console.log('Report request retry:', tries);
          tries++;
        } else {
          tries = triesMax;
        }
      }
    }

    // Handle errors
    if (resCode !== 200 || !json) {
      errorMessage = errorPma;

      if (resCode === 401) {
        // Show connector auth error if one exists
        if (json && json.message) {
          errorMessage = json.message;
        } else {
          errorMessage = errorAuth;
        }
      } else if (resCode === 408 || resCode === 504 || (resCode === 202 && asyncTimeout)) {
        errorMessage = errorServerTimout + ` (${resCode.toString()})`;
      } else if (resCode === 502 || text.indexOf('could not handle the request') > -1) {
        errorMessage = errorServerUnable + ` (${resCode.toString()})`;
      } else if (text.indexOf('Please try again in 30 seconds') > -1) {
        errorMessage = errorServer + ` (${resCode.toString()})`;
      } else if (json && json.message) {
        errorMessage = json.message;
      }
    }

    if (errorMessage) {
      // Add Execution ID to the error message
      if (json && json.executionId) {
        errorMessage = errorMessage + ' (Execution ID: ' + json.executionId + ')';
      }

      console.log('Request error:', 'Code: ' + resCode, text, json);

      // Show alert now when this is NOT a report request. For report requests the error propogates to the app and is shown there.
      if (!isReportRequest) {
        /// Handle authorization error.  The snackbar message won't disappear sometimes so move it to 'bottom' so user can see the log-out button
        let position: MatSnackBarVerticalPosition = 'top';
        if (
          errorMessage.toLowerCase().indexOf('authorization') > -1 ||
          errorMessage.toLowerCase().indexOf('firebase') > -1
        ) {
          errorMessage = 'Invalid API key. Please log-out and then log-in with a valid API key.';
          position = 'bottom';
        }

        // The snackbar wont close using a close button because it was initiated via an NGXS action outside the Angular zone !
        this.showAlert(errorMessage, false, position, 4000);
      }

      return {
        isError: true,
        message: errorMessage,
        executionId: json && json.executionId ? json.executionId : null,
      };
    }

    return json;
  }

  async wait(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async getConnectors() {
    return this.makeRequest('http-connectors', 'get');
  }

  async getOrganizations() {
    return this.makeRequest('http-organizations', 'get');
  }

  async getOrganizationAccounts(organizationId: string, connector: string) {
    const accounts = await this.makeRequest(`http-organizations/${organizationId}/accounts/${connector}`, 'get');
    accounts.push({displayName: 'Sample Account', id: DUMMY_ACCOUNT_ID});
    return accounts;
  }

  async getConfig(connector: string, connectorApiType: string, organizationId: string, accountId: string) {
    // Get connector config for the given connector-type, organization and provider account

    const url =
      getEndpointSuffix('config', connectorApiType, accountId) +
      '?organizationId=' +
      organizationId +
      '&accountId=' +
      encodeURIComponent(accountId);

    return this.makeRequest(url, 'get');
  }

  async getSchema(connector: string, connectorApiType: string, organizationId: string, accountId: string, config: any) {
    // Get connector schema

    const url =
      getEndpointSuffix('schema', connectorApiType, accountId) +
      '?organizationId=' +
      organizationId +
      '&accountId=' +
      encodeURIComponent(accountId);

    // config is non-extensible in angular case
    const configCopy = {...config};

    if (accountId === DUMMY_ACCOUNT_ID) {
      configCopy.connector = connector;
    }

    const configPost = {config: configCopy};
    return this.makeRequest(url, 'post', configPost);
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
    // Get connector report data
    const optionsBasic = {
      orderBy: options.orderBy,
      descending: options.descending,
      limit: options.limit,
    };

    // Simplify filters
    let filtersSimple = this.getFiltersSimplified(filters);
    console.log('Filters simple:', filtersSimple);

    // Use POST request (with config and filters in request body)
    const url =
      getEndpointSuffix('report', connectorApiType, accountId) +
      '?organizationId=' +
      organizationId +
      '&accountId=' +
      encodeURIComponent(accountId) +
      '&options=' +
      encodeURIComponent(JSON.stringify(optionsBasic)) +
      '&start=' +
      encodeURIComponent(String(dateRange.start)) +
      '&end=' +
      encodeURIComponent(String(dateRange.end)) +
      '&fields=' +
      fields.join(',') +
      '&aggregate=1';

    // config is non-extensible in angular case
    const configCopy = {...config};

    if (accountId === DUMMY_ACCOUNT_ID) {
      configCopy.connector = connector;
    }

    const body = {config: configCopy, filters: filtersSimple};
    return this.makeRequest(url, 'post', body);
  }

  getFiltersSimplified(filters: any): ReportFilter {
    // Simplify filter conditions
    let filtersSimple: any = Object.assign({}, filters);

    if (filters.conditionGroups) {
      // New filter format
      delete filtersSimple.id;
      delete filtersSimple.name;
      delete filtersSimple.connector;
      filtersSimple.conditionGroups = [];

      if (filters.conditionGroups) {
        filters.conditionGroups.forEach((g: any) => {
          const group = Object.assign({}, g);
          delete group.groupId;
          group.conditions = g.conditionsEditing.map((c: any) => {
            return {
              field: c.field.name,
              operator: c.operator,
              value: c.value,
              type: c.field.type,
            };
          });

          delete group.conditionsEditing;
          filtersSimple.conditionGroups.push(group);
        });
      }
    } else if (filters.conditions) {
      // Legacy filter
      filtersSimple.conditions = filters.conditions.map((f: any) => {
        return {
          field: f.field.name,
          operator: f.operator,
          value: f.value,
          type: f.field.type,
        };
      });
    }

    return filtersSimple;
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
    // Add data to sheet

    const isDebug = false; // PRODUCTION: Set to false

    const reportName = sheetName + ':' + cellName;
    let isError = false;
    let message = ''; // Non-error message
    let response;

    // Validate sheetName and cellName

    await Excel.run(async context => {
      const sheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
      await context.sync();

      if (sheet.isNullObject) {
        isError = true;
        message = 'Sheet does not exist: "' + sheetName + '"';
      } else {
        try {
          const range = sheet.getRange(cellName);
          await context.sync();
        } catch (e) {
          isError = true;
          message = 'Cell does not exist: "' + cellName + '"';
        }
      }
    });

    if (isError) {
      const errorInfo = {
        isError: true,
        message,
        reportId,
        reportName,
      };
      console.log('Error:', errorInfo);
      return errorInfo;
    }

    // Get report data

    const stringDateRange = {
      start: dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
      end: dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    response = await this.getData(
      connector,
      connectorApiType,
      organizationId,
      accountId,
      config,
      fields,
      filters,
      stringDateRange,
      options
    );

    // Handle error

    if (response === undefined) {
      const errorInfo = {
        isError: true,
        message: 'No response',
        reportId,
        reportName,
      };
      console.log('Response with error:', errorInfo);
      return errorInfo;
    } else if (response.isError) {
      const errorInfo = {
        ...response,
        reportId,
        reportName,
      };
      console.log('Response with error:', errorInfo);
      return errorInfo;
    }

    if (isDebug) {
      console.log('Report response schema:', response.schema);
      console.log('Report response data sample:', response.data.slice(0, 20));
    }

    // Remove fields that were not requested

    let schema = response.schema.filter((f: any) => fields.indexOf(f.name) > -1);
    let data = response.data;

    // Reformat data to be objects instead of arrays

    if (data.length > 0 && Array.isArray(data[0])) {
      const dataObjects: any[] = [];

      data.forEach((d: any) => {
        const dataObject: any = {};

        schema.forEach((f: any, i: number) => {
          dataObject[f.name] = d[i];
        });

        dataObjects.push(dataObject);
      });

      if (isDebug) {
        console.log('Data original:', data.slice(0, 20));
        console.log('Data reformatted:', dataObjects.slice(0, 20));
      }

      data = dataObjects;
    }

    // Sort fields, dimensions first then metrics in the order selected by the user

    schema = schema.sort((f1: any, f2: any) => {
      const fieldType1 = f1.semantics ? f1.semantics.conceptType : 'METRIC';
      const fieldType2 = f2.semantics ? f2.semantics.conceptType : 'METRIC';

      if (fieldType1 === 'DIMENSION' && fieldType2 === 'METRIC') {
        return -1;
      }

      if (fieldType2 === 'DIMENSION' && fieldType1 === 'METRIC') {
        return 1;
      }

      return fields.indexOf(f1.name) > fields.indexOf(f2.name) ? 1 : -1;
    });

    // Prepare column headers

    let columns;
    if (fieldNames && fieldNames.length > 0 && fieldNames[0] !== ' ') {
      columns = fieldNames;
    } else {
      columns = schema.map(f => this.cleanFieldName(f));
    }

    // Fill in gaps in the data (if possible)

    if (options.showAllTimeValues) {
      const results = this.addReportDataGaps(schema, data, options, stringDateRange);
      message = results.message;

      if (message !== '') {
        // Suppress non-error messages
        message = '';
      } else if (message === '') {
        data = results.dataAmended;

        // Truncate data to report limit
        data = data.slice(0, options.limit);
      }
    }

    // Format data

    const rows = [];
    const columnDecimalIndecies = [];

    data.forEach(d => rows.push(schema.map(f => d[f.name])));

    // Handle no data

    if (!options.showAllTimeValues && options.showNoData && data.length === 0) {
      rows.push(schema.map(f => 'No data'));
    } else {
      schema.forEach((f: any, index: number) => {
        if (f.semantics && f.semantics.conceptType === 'DIMENSION') {
          // Fix formatting of dimension values which are just a sequence of 12 or more digits (e.g. Campaign ID) by adding a prefix
          // Handle types TEXT and NUMBER

          let isNumber = true;
          if (f.semantics.semanticType === 'TEXT') {
            isNumber = false;
          }

          if (isDebug) {
            console.log('Field is dimension:', f, rows[0], index, rows[0][index]);
          }

          rows.forEach(rowValues => {
            if (
              rowValues[index] &&
              ((!isNumber && rowValues[index].match(/^[0-9]{12,}$/)) ||
                (isNumber && rowValues[index].toString().match(/^[0-9]{12,}$/)))
            ) {
              // Prefix value with apostrophe to force it to be text in Excel

              rowValues[index] = "'" + rowValues[index].toString();
            }
          });
        }

        // Fix percent values

        if (
          f.semantics &&
          f.semantics.conceptType === 'METRIC' &&
          (f.semantics.semanticType === 'PERCENT' || f.label.toLowerCase().indexOf('percent')) > -1
        ) {
          rows.forEach(rowValues => {
            rowValues[index] = rowValues[index] / 100.0;
          });
        }
      });

      // Distinguish decimal versus integer values for metrics by looking at values in first row

      schema.forEach((f: any, index: number) => {
        if (
          f.semantics &&
          f.semantics.conceptType === 'METRIC' &&
          (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')
        ) {
          if (rows.length > 0 && rows[0][index] && rows[0][index].toString().indexOf('.') !== -1) {
            columnDecimalIndecies.push(index);
          }
        }
      });

      // Format dates

      const locale = this.getLocale();

      schema.forEach((f: any, index: number) => {
        if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
          let indexRow = 0;
          rows.forEach(rowValues => {
            if (rowValues.length > index) {
              let dateFormatted = '';

              if (f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') === -1) {
                // Format some types (format with full month name to avoid issues in Spanish in Excel desktop)
                dateFormatted = rowValues[index];

                if (options.showReadableDates) {
                  switch (f.semantics.semanticType) {
                    case 'YEAR_QUARTER':
                      if (dateFormatted.length === 5) {
                        dateFormatted = 'Q' + dateFormatted.substr(4, 1) + ', ' + dateFormatted.substr(0, 4);
                      }
                      break; // '20213' => 'Q3, 2021'
                    case 'YEAR_MONTH':
                      if (dateFormatted.length === 6) {
                        dateFormatted =
                          this.getMonthName(Number(dateFormatted.substr(4, 2)) - 1, locale, true) +
                          ' ' +
                          dateFormatted.substr(0, 4);
                      }
                      break; // '202107' => 'Jul 2021'
                    case 'YEAR_WEEK':
                      dateFormatted = dateFormatted.toString();
                      if (dateFormatted.length === 6) {
                        dateFormatted = dateFormatted.substr(0, 4) + ' Week ' + dateFormatted.substr(4, 2);
                      }
                      break; // '202128' => '2021 Week 28'
                    case 'YEAR':
                      if (dateFormatted.length === 4) {
                        dateFormatted = dateFormatted.substr(0, 4);
                      }
                      break; // '2021' => '2021'
                    case 'QUARTER':
                      dateFormatted = 'Q' + dateFormatted;
                      break; // '3' => 'Q3'
                    case 'WEEK':
                      dateFormatted = 'Week ' + dateFormatted;
                      break; // '28' => 'Week 28'
                    case 'MONTH':
                      if (dateFormatted.length === 2) {
                        dateFormatted = this.getMonthName(Number(dateFormatted.substr(0, 2)) - 1, locale, true);
                      }
                      break; // '07' => 'July'
                    case 'MONTH_DAY':
                      if (dateFormatted.length === 4) {
                        dateFormatted =
                          this.getMonthName(Number(dateFormatted.substr(0, 2)) - 1, locale, true) +
                          ' ' +
                          dateFormatted.substr(2, 2);
                      }
                      break; // '0717' => 'Jul 17'
                    case 'DAY':
                      dateFormatted = dateFormatted;
                      break; // '17' => '17'
                    case 'DAY_OF_WEEK':
                      dateFormatted = this.getDayOfWeekName(Number(dateFormatted), locale);
                      break; // '6' => 'Saturday'
                  }
                }
              } else {
                let date;

                if (rowValues[index] instanceof Date) {
                  // The value was converted to a date when filling in gaps
                  date = rowValues[index];
                } else {
                  // Convert to Date object. NOTE: Value can be null
                  if (rowValues[index]) {
                    date = this.getDateFromStringData(rowValues[index], false);
                  }
                }

                if (date) {
                  // Update date for timezone of spreadsheet.
                  // date.setTime(date.getTime() + date.getTimezoneOffset() * 60 * 1000);

                  // Format dates
                  switch (f.semantics.semanticType) {
                    case 'YEAR_MONTH':
                      dateFormatted = date.getFullYear() + '/' + this.appendLeadingZeroes(date.getMonth() + 1);
                      break;
                    case 'YEAR_MONTH_DAY':
                      dateFormatted =
                        date.getFullYear() +
                        '/' +
                        this.appendLeadingZeroes(date.getMonth() + 1) +
                        '/' +
                        this.appendLeadingZeroes(date.getDate());
                      break;
                    case 'YEAR_MONTH_DAY_HOUR':
                      dateFormatted =
                        date.getFullYear() +
                        '/' +
                        this.appendLeadingZeroes(date.getMonth() + 1) +
                        '/' +
                        this.appendLeadingZeroes(date.getDate()) +
                        ' ' +
                        this.formatDateTime(date, true);
                      break;
                    case 'YEAR_MONTH_DAY_SECOND':
                      dateFormatted =
                        date.getFullYear() +
                        '/' +
                        this.appendLeadingZeroes(date.getMonth() + 1) +
                        '/' +
                        this.appendLeadingZeroes(date.getDate()) +
                        ' ' +
                        this.formatDateTime(date, false);
                      break;
                  }

                  // Test date
                  if (false && indexRow === 0) {
                    console.log('Date: ', rowValues[index], date.getTimezoneOffset(), date, dateFormatted);
                  }
                }
              }

              // Testing date formatting
              if (false && f.semantics.semanticType === 'MONTH_DAY') {
                console.log('Formatting date:', locale, rowValues[index], dateFormatted);
              }

              rowValues[index] = dateFormatted;
            }

            indexRow++;
          });
        }
      });

      // Handle null values in numeric fields

      schema.forEach((f: any, index: number) => {
        if (
          f.semantics &&
          (f.semantics.semanticType === 'NUMBER' ||
            f.semantics.semanticGroup === 'NUMERIC' ||
            f.semantics.semanticGroup === 'CURRENCY')
        ) {
          rows.forEach(rowValues => {
            rowValues[index] = Number(rowValues[index]);
          });
        }
      });
    }

    // Add report data to Excel sheet
    // Do NOT use a table in order to allow adjacent formulas that reference cells in the data

    const isUseTable = reportId.indexOf('table') > -1; // Trick to allow old behavior if necessary
    let rowOffsetTable = 0;
    let rangeHeaderString = '';
    let rangeHeaderMergeString = '';
    let rangeColumnsString = '';
    let rangeTableString = '';
    let rangeAllString = '';
    let reportTable;

    // Define ranges
    const reportRange = sheetName + '!' + cellName;
    const rowStart = this.spreadsheetGetRangeComponent(reportRange, 'startRow') as number; // 1-based
    const columnStart = this.spreadsheetGetRangeComponent(reportRange, 'startColumn') as string;
    const columnStartNumber = this.spreadsheetColumnLetterToNum(columnStart); // 1-based
    const columnEndNumber = columnStartNumber + schema.length - 1; // 1-based
    const columnEnd = this.spreadsheetColumnNumToLetter(columnEndNumber);
    // console.log('Report range rows and columns:', rowStart, columnStart, columnEnd, columnStartNumber, columnEndNumber);

    if (options.showHeader) {
      rangeHeaderString = this.spreadsheetGetRangeComponent(reportRange, 'start') as string;
      rangeHeaderMergeString = columnStart + rowStart.toString() + ':' + columnEnd + rowStart.toString();
      rowOffsetTable++;
    }

    if (options.showHeaderColumns && !isUseTable) {
      rangeColumnsString =
        columnStart + (rowStart + rowOffsetTable).toString() + ':' + columnEnd + (rowStart + rowOffsetTable).toString();
      rowOffsetTable++;
    }

    rangeTableString = columnStart + (rowStart + rowOffsetTable).toString() + ':' + columnEnd;
    if (isUseTable) {
      rangeTableString = rangeTableString + (rowStart + rowOffsetTable).toString();
    } else {
      rangeTableString = rangeTableString + (rowStart + rowOffsetTable + rows.length - 1).toString();
    }

    // Clear the range up to the row limit

    rangeAllString =
      columnStart + rowStart.toString() + ':' + columnEnd + (rowStart + rowOffsetTable + options.limit - 1).toString();

    if (isDebug) {
      console.log('Range selected for report: ' + reportRange);
      console.log('Range header: ' + rangeHeaderString, rangeHeaderMergeString);
      console.log('Range columns: ' + rangeColumnsString);
      console.log('Range table: ' + rangeTableString);
      console.log('Range all: ' + rangeAllString);

      console.log('Table ID: ' + reportId);
      console.log('Table columns:', columns);
      console.log('Table rows:', rows.length);
    }

    // Modify the sheet

    await Excel.run(async context => {
      const sheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
      await context.sync();

      if (sheet.isNullObject) {
        return;
      }

      // Retain column formatting by getting formatting from first data row (if data already exists)
      let isExistingFormatting = true;
      const existingColumnFormatting: Excel.RangeFormat[] = [];
      const existingColumnFormattingNumber: any = [];

      const rowCheck = rowStart + rowOffsetTable - 1;
      for (let colCheck = columnStartNumber - 1; colCheck <= columnEndNumber - 1; colCheck++) {
        const rangeCheck = sheet.getRangeByIndexes(rowCheck, colCheck, 1, 1); // 0-based indecies
        rangeCheck.load(['values', 'numberFormat']);
        rangeCheck.format.font.load(['bold', 'color', 'italic', 'name', 'size', 'underline', 'strikethrough']); // Must list explicitly
        rangeCheck.format.load([
          'fill',
          'horizontalAlignment',
          'verticalAlignment',
          'wrapText',
          'indentLevel',
          'shrinkToFit',
        ]); // Must list explicitly
        await context.sync();
        //console.log('Formatting existing for column:', rowCheck, colCheck, rangeCheck.values[0][0]);

        if (colCheck === columnStartNumber && rangeCheck.values[0][0] === '') {
          isExistingFormatting = false;
          break;
        }

        existingColumnFormatting.push(rangeCheck.format);
        existingColumnFormattingNumber.push(rangeCheck.numberFormat);
      }

      // Delete existing table (for legacy spreadsheets)
      const t = sheet.tables.getItemOrNullObject(reportId);
      if (t !== null) {
        // The property 'isNullObject' is not available on tables for some reason
        if (isDebug) {
          console.log('Delete existing table ...');
        }
        t.delete();
        await context.sync();
      }

      // Clear report range
      // If the report limit is very large, then clearing the full report range can "consume" a lot of unneeded cells, so clear only as needed
      // If the report range is small enough, then simply clear the full range

      if (options.limit <= 1000) {
        console.log('Clear report range (full):', rangeAllString);
        sheet.getRange(rangeAllString).clear();
      } else {
        console.log('Clear report range (search) ...');
        const row = rowStart;
        const column = columnStartNumber - 1; // 0-based
        let rowFirstEmpty = row + rowOffsetTable + options.limit;

        try {
          // Find the first empty cell after the report data, start looking after 2 header rows
          const rowStep = options.limit >= 100000 ? 5000 : 2000;
          const rowStartSearch = row + 2; // Start looking after 2 header rows
          const rowMax = rowStartSearch + options.limit + rowStep; // Check rowStep rows beyond last possible row

          for (let i = rowStartSearch; i <= rowMax; i += rowStep) {
            // console.log('Clear test row/column:', i, column);
            const rangeCheck = sheet.getRangeByIndexes(i, column, 1, 1);
            rangeCheck.load('values');
            await context.sync();

            // console.log('Clear test value:', i, rangeCheck.values[0][0] === '', rangeCheck.values[0][0]);
            if (rangeCheck.values[0][0] === '') {
              rowFirstEmpty = i;
              break;
            }
          }

          console.log('Clear to first empty cell:', row, rowFirstEmpty - row + 1, column, schema.length);
          const rangeClear = sheet.getRangeByIndexes(row, column, rowFirstEmpty - row + 1, schema.length);
          rangeClear.clear();
        } catch (e) {
          console.log('Clear report reange exception:', e);
        }

        console.log('Clear done');
      }

      // Sync the range clearing
      await context.sync();

      // Add report header

      if (options.showHeader) {
        const startText = dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start;
        const endText = dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end;
        const tableHeader = 'Report between ' + startText + ' and ' + endText;

        if (isDebug) {
          console.log('Add report header:', tableHeader);
        }

        const rangeHeader = sheet.getRange(rangeHeaderString);
        rangeHeader.values = [[tableHeader]];
        rangeHeader.format.autofitColumns();

        if (isUseTable) {
          // Match default table colors
          rangeHeader.format.fill.color = '#4472C4';
          rangeHeader.format.font.color = 'white';
        } else {
          rangeHeader.format.font.bold = true;
        }

        const rangeHeaderMerge = sheet.getRange(rangeHeaderMergeString);
        rangeHeaderMerge.merge();

        await context.sync();
      }

      if (options.showHeaderColumns && !isUseTable) {
        if (isDebug) {
          console.log('Add report columns:', columns);
        }

        const rangeColumns = sheet.getRange(rangeColumnsString);
        rangeColumns.values = [columns];
        rangeColumns.format.font.bold = true;
        await context.sync();
      }

      // Add report data

      if (isDebug) {
        console.log('Add report data rows:', rows.length);
      }
      if (isUseTable) {
        // Add data in an Excel table

        reportTable = sheet.tables.add(rangeTableString, true); // NOTE: Add headers = false creates a blank row and moves the data down.
        reportTable.name = reportId;
        reportTable.getHeaderRowRange().values = [columns];
        // reportTable.showHeaders = true; // NOTE: Setting this to false hide the headers but does not remove the header row.
        reportTable.rows.add(null, rows);

        // Auto-fit columns and rows

        if (isDebug) {
          console.log('Auto-fit columns and rows ...');
        }
        reportTable.getRange().format.autofitColumns();
        reportTable.getRange().format.autofitRows();
      } else {
        // Add data without an Excel table

        const rangeTable = sheet.getRange(rangeTableString);
        rangeTable.values = rows;

        // Auto-fit columns and rows

        if (isDebug) {
          console.log('Auto-fit columns and rows ...');
        }
        rangeTable.format.autofitColumns();
      }

      // Format metrics

      if (isDebug) {
        console.log('Format metrics ...');
      }
      schema.forEach((f: any, index: number) => {
        let numberFormat;

        if (f.semantics) {
          if (f.semantics.semanticType === 'DATETIME ' && f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') > -1) {
            // Allow spreadsheet locale to determine the date format instead of setting the format explicitly
            // numberFormat = [['yyyy-MM-dd']];
          } else if (f.semantics.semanticGroup === 'CURRENCY') {
            // Format currency, reference at https://www.xe.com/symbols.php  and  https://transferwise.com/gb/blog/world-currency-symbols
            const countryCode = f.semantics.semanticType.replace('CURRENCY_', '');
            const currencySymbol = this.spreadsheetGetCurrencyUnicode(countryCode); // EUR = '\u20AC#,##0.00'
            numberFormat = currencySymbol + '#,##0.00';
          } else if (f.semantics.conceptType === 'METRIC') {
            // Format numeric values with 2 places after decimal point
            if (f.semantics.semanticType === 'PERCENT' || f.label.toLowerCase().indexOf('percent') > -1) {
              numberFormat = '#0.##%';
            } else if (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC') {
              if (columnDecimalIndecies && columnDecimalIndecies.indexOf(index) > -1) {
                numberFormat = '#,##0.00';
              } else {
                numberFormat = '#,##0';
              }
            }
          }
        }

        // Apply column formatting for numbers
        const rangeColumnString =
          this.spreadsheetColumnNumToLetter(index + 1) +
          (rowStart + rowOffsetTable).toString() +
          ':' +
          this.spreadsheetColumnNumToLetter(index + 1) +
          (rowStart + rowOffsetTable + rows.length - 1).toString();

        const rangeColumn = sheet.getRange(rangeColumnString);

        if (numberFormat) {
          // console.log('Formatting number applied:', f.name, index, numberFormat);
          if (isUseTable) {
            reportTable.columns.getItemAt(index).getRange().numberFormat = [[numberFormat]];
          } else {
            rangeColumn.numberFormat = [[numberFormat]];
          }
        }

        // Apply existing column formatting
        if (isExistingFormatting) {
          //console.log('Formatting existing applied:', f.name, index);
          rangeColumn.set({
            format: {
              font: {
                bold: existingColumnFormatting[index].font.bold,
                color: existingColumnFormatting[index].font.color,
                italic: existingColumnFormatting[index].font.italic,
                name: existingColumnFormatting[index].font.name,
                size: existingColumnFormatting[index].font.size,
                underline: existingColumnFormatting[index].font.underline,
                strikethrough: existingColumnFormatting[index].font.strikethrough,
              },
              horizontalAlignment: existingColumnFormatting[index].horizontalAlignment,
              verticalAlignment: existingColumnFormatting[index].verticalAlignment,
              wrapText: existingColumnFormatting[index].wrapText,
              indentLevel: existingColumnFormatting[index].indentLevel,
              shrinkToFit: existingColumnFormatting[index].shrinkToFit,
            },
            numberFormat: existingColumnFormattingNumber[index],
          });

          // Don't apply number formatting to date columns
          if (f.semantics.semanticGroup !== 'DATETIME') {
            rangeColumn.set({
              numberFormat: existingColumnFormattingNumber[index],
            });
          }
        }
      });

      await context.sync();
    });

    // Return response for success

    const responseInfo = {
      isError: false,
      message,
      reportId,
      reportName,
      executionId: response.executionId ? response.executionId : '',
    };

    return responseInfo;
  }

  getLocale(): string {
    return Office.context.displayLanguage || 'en-US';
  }

  getDayOfWeekName(dayOfWeek: number, locale: string) {
    const date = new Date();
    const resultDate = new Date(date.getTime());
    resultDate.setDate(date.getDate() + ((7 + dayOfWeek - date.getDay()) % 7));
    return resultDate.toLocaleDateString(locale, {weekday: 'long'});
  }

  getMonthName(monthNumber: number, locale: string, isLong: boolean) {
    const date = new Date(2021, monthNumber, 1);
    return isLong
      ? date.toLocaleDateString(locale, {month: 'long'})
      : date.toLocaleDateString(locale, {month: 'short'});
  }

  addReportDataGaps(schema: any, data: any, options: any, stringDateRange: any): any {
    const dataAmended: any = [];
    let fieldNameDate = '';
    let timeGranularity = '';
    const isDebugShowAllTime = false;
    let message = '';

    if (false && isDebugShowAllTime) {
      // Remove some data for testing
      data.splice(1, 1);
      data.splice(5, 1);
    }

    // Use left-most date field

    let countDateFields = 0;
    for (const f of schema) {
      if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
        fieldNameDate = f.name;
        timeGranularity = f.semantics.semanticType;
        countDateFields++;
      }
    }

    // Gaps can in date range only be filled in when a single date field is used with type 'YEAR_MONTH_DAY' or 'YEAR_MONTH'

    if (countDateFields > 1 || (timeGranularity !== 'YEAR_MONTH_DAY' && timeGranularity !== 'YEAR_MONTH')) {
      message = 'Option "Show All Time" can only be used with a single date field, either "Date" or "Year Month".';
      fieldNameDate = '';
    }

    // First verify there are no duplicate dates in the data which can happen if multiple dimension values are selected

    const dateUnique: StringHash = {};
    let dateIsDuplicate = false;

    if (fieldNameDate !== '') {
      for (const datum of data) {
        if (dateUnique[datum[fieldNameDate]]) {
          dateIsDuplicate = true;
          message = 'Option "Show All Time" was not applied because multiple rows contain the same date.';
          break;
        } else {
          dateUnique[datum[fieldNameDate]] = true;
        }
      }
    }

    // If a date field was found, step through its values identifying and filling in gaps

    if (fieldNameDate !== '' && !dateIsDuplicate) {
      // Get expected start and end dates, adjusted for timezone of spreadsheet

      const dateRangeStart = this.getDateFromString(stringDateRange.start as string);
      let dateRangeEnd = this.getDateFromString(stringDateRange.end as string);

      if (timeGranularity === 'YEAR_MONTH') {
        // Adjust date range to use the 1st day of each month

        dateRangeStart.setDate(1);
        dateRangeEnd.setDate(1);
      }

      // Move the end date one tick beyond the desired end date
      dateRangeEnd = this.dateAdvance(dateRangeEnd, timeGranularity);

      if (isDebugShowAllTime) {
        console.log('Amending data for date range:', fieldNameDate, timeGranularity, dateRangeStart, dateRangeEnd);
      }

      // Step through data (in ascending date order)

      let dateExpected = new Date(dateRangeStart.getTime());
      const jMax = 10000; // Failsafe to prevent infinite loop
      let j = 0;
      let i = 0;

      if (options.descending) {
        i = data.length - 1;
      }

      while ((options.descending && i >= 0) || (!options.descending && i < data.length)) {
        const datum = data[i];
        let date;

        // Handle null date
        if (datum[fieldNameDate] === null) {
          options.descending ? i-- : i++;
          continue;
        }

        if (timeGranularity === 'YEAR_MONTH_DAY') {
          date = this.getDateFromStringData(datum[fieldNameDate], false);
        } else if (timeGranularity === 'YEAR_MONTH') {
          // '202109' using months 1-12
          const year = datum[fieldNameDate].substr(0, 4);
          const month = datum[fieldNameDate].substr(4, 2);
          date = new Date(year, month - 1, 1);
        }

        // Fill in gap

        while (!this.dateIsEqual(dateExpected, date, timeGranularity) && dateExpected <= dateRangeEnd) {
          const datumNew: any = {};

          for (const f of schema) {
            switch (f.semantics.conceptType) {
              case 'METRIC':
                datumNew[f.name] = 0;
                break;

              case 'DIMENSION':
                switch (f.semantics.semanticType.split('_')[0]) {
                  case 'NUMBER':
                    datumNew[f.name] = 0;
                    break;
                  case 'PERCENT':
                    datumNew[f.name] = 0;
                    break;
                  case 'CURRENCY':
                    datumNew[f.name] = 0;
                    break;
                  case 'TEXT':
                    datumNew[f.name] = '';
                    break;
                }
                break;
            }
          }

          if (timeGranularity === 'YEAR_MONTH_DAY') {
            datumNew[fieldNameDate] = new Date(dateExpected.getTime());
          } else if (timeGranularity === 'YEAR_MONTH') {
            const month = (dateExpected.getMonth() + 1).toString();
            datumNew[fieldNameDate] =
              dateExpected.getFullYear().toString() + (month.length === 2 ? month : '0' + month);
          }

          options.descending ? dataAmended.unshift(datumNew) : dataAmended.push(datumNew);
          if (isDebugShowAllTime) {
            console.log('Amended data (gap):', dateExpected, datumNew);
          }

          dateExpected = this.dateAdvance(dateExpected, timeGranularity);
          j++;
          if (j > jMax) {
            break;
          }
        }

        // Now add the current row of data, then advance date unless at end of date range

        if (timeGranularity === 'YEAR_MONTH_DAY') {
          datum[fieldNameDate] = this.getDateFromStringData(datum[fieldNameDate], false); // Convert to date for consistency with added rows
        }

        options.descending ? dataAmended.unshift(datum) : dataAmended.push(datum);
        if (isDebugShowAllTime) {
          console.log('Existing data:', dateExpected, datum);
        }

        if (!this.dateIsEqual(dateExpected, dateRangeEnd, timeGranularity)) {
          dateExpected = this.dateAdvance(dateExpected, timeGranularity);
        }

        // Next data

        options.descending ? i-- : i++;
      }

      // Add data at end if necessary

      while (!this.dateIsEqual(dateExpected, dateRangeEnd, timeGranularity) && dateExpected <= dateRangeEnd) {
        const datumNew: any = {};

        for (const f of schema) {
          switch (f.semantics.conceptType) {
            case 'METRIC':
              datumNew[f.name] = 0;
              break;

            case 'DIMENSION':
              switch (f.semantics.semanticType.split('_')[0]) {
                case 'NUMBER':
                  datumNew[f.name] = 0;
                  break;
                case 'PERCENT':
                  datumNew[f.name] = 0;
                  break;
                case 'CURRENCY':
                  datumNew[f.name] = 0;
                  break;
                case 'TEXT':
                  datumNew[f.name] = '';
                  break;
              }
              break;
          }
        }

        if (timeGranularity === 'YEAR_MONTH_DAY') {
          datumNew[fieldNameDate] = new Date(dateExpected.getTime());
        } else if (timeGranularity === 'YEAR_MONTH') {
          const month = (dateExpected.getMonth() + 1).toString();
          datumNew[fieldNameDate] = dateExpected.getFullYear().toString() + (month.length === 2 ? month : '0' + month);
        }

        options.descending ? dataAmended.unshift(datumNew) : dataAmended.push(datumNew);
        if (isDebugShowAllTime) {
          console.log('Amended data (end):', dateExpected, datumNew);
        }

        dateExpected = this.dateAdvance(dateExpected, timeGranularity);
        j++;
        if (j > jMax) {
          break;
        }
      }

      // Set amended data

      data = dataAmended;

      // Sort now that rows have been added

      if (options.orderBy) {
        // Sort null values after everything else
        const asc = options.descending ? -1 : 1;
        data.sort((a: any, b: any) => {
          if (a[options.orderBy] === b[options.orderBy]) {
            return 0;
          } else if (a[options.orderBy] === null) {
            return 1;
          } else if (b[options.orderBy] === null) {
            return -1;
          } else if (a[options.orderBy] > b[options.orderBy]) {
            return asc;
          } else {
            return -asc;
          }
        });
      }
    }

    return {message, dataAmended};
  }

  cleanFieldName(field: any) {
    return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label).replace(
      ' [collection]',
      ''
    );
  }

  // Helpers

  async isAdminUser(): Promise<boolean> {
    // Identify admin user by the API token snippet since I don't have a user email to compare
    if (this.apiKey === undefined) {
      return false;
    } else if (
      this.apiKey.indexOf('86b6-410a-b9a6-fb4c796a3068') !== -1 || // brian@powermyanalytics.com
      this.apiKey.indexOf('4af7-4c58-9fd3-21f6f6e58767') !== -1 || // support@powermyanalytics.com
      this.apiKey.indexOf('8231-42f5-9690-58604a549bb3') !== -1 || // dev@powermyanalytics.co
      this.apiKey.indexOf('f1f1-4e6c-98c5-b07b5ec0517e') !== -1 || // morgan.jones@powermyanalytics.com
      this.apiKey.indexOf('fd6f-41f9-8c2d-b873ba6cf9eb') !== -1 || // amit.moryossef@powermyanalytics.com
      this.apiKey.indexOf('8845-44ec-9369-60b87cd8ec71') !== -1 || // snir.yadid@powermyanalytics.com
      this.apiKey.indexOf('468f-48ec-9a3d-40f9e7ab735d') !== -1 || // amichay.miara@powermyanalytics.com
      this.apiKey.indexOf('4d54-41f0-8134-7c4b98d41ed0') !== -1 || // matthew.kretman@powermyanalytics.com
      this.apiKey.indexOf('f137-4860-9b09-7091f1648e8a') !== -1
    ) {
      // chris.araldi@powermyanalytics.com
      return true;
    }

    return false;
  }

  async getUserEmail(): Promise<string> {
    // Email is not available for Excel platforms
    return '';
  }

  async getSpreadsheetTimeZone(): Promise<string> {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  async getDocumentUrl(): Promise<string> {
    // Use Common API to get the URL of the current document
    // Note: The value of 'Office.context.document.url' is the url with the ORIGINAL file name, which does not update !

    return Office.context.document.url.toString();
  }

  async getDocumentProperties(): Promise<string> {
    // Use Common API to get the URL of the current document, including any changes to the file name

    // https://docs.microsoft.com/en-us/javascript/api/office/office.document?view=excel-js-preview
    // https://docs.microsoft.com/en-us/office/dev/add-ins/develop/specify-office-hosts-and-api-requirements

    // Shareable link: https://1drv.ms/x/s!BJ5EHE6EpHGFg3JtOonAQBbsMlSM?e=aheeFi
    // Doc link requires proper workbook title to work: https://d.docs.live.net/8571a4844e1c449e/Titled2.xlsx

    // Get document properties, if supported

    if (Office.context.document.getFilePropertiesAsync) {
      return new Promise((resolve, reject) => {
        try {
          Office.context.document.getFilePropertiesAsync(asyncResult => {
            // console.log("Callback result:", asyncResult);
            // console.log("Callback result value:", asyncResult.value); // WTF
            // console.log('Callback result URL:', asyncResult.value.url);

            if (asyncResult.status === Office.AsyncResultStatus.Succeeded) {
              resolve(asyncResult.value.url);
            } else {
              resolve('');
            }
          });
        } catch (error) {
          console.log(error);
          resolve('');
        }
      });
    } else {
      console.log("API method 'Office.context.document.getFilePropertiesAsync' is NOT supported");
      return '';
    }
  }

  async getAppsScriptVersion(): Promise<string> {
    return 'Excel';
  }

  // Date helpers to fill in gaps

  dateIsEqual(a: Date, b: Date, timeGranularity: string): boolean {
    let aIso = '';
    let bIso = '';

    switch (timeGranularity) {
      case 'YEAR_MONTH':
        aIso = a.toISOString().substr(0, 7);
        bIso = b.toISOString().substr(0, 7);
        break;
      case 'YEAR_MONTH_DAY':
        aIso = a.toISOString().substr(0, 10);
        bIso = b.toISOString().substr(0, 10);
        break;
      case 'YEAR_MONTH_DAY_HOUR':
        aIso = a.toISOString().substr(0, 13);
        bIso = b.toISOString().substr(0, 13);
        break;
      case 'YEAR_MONTH_DAY_MINUTE':
        aIso = a.toISOString().substr(0, 16);
        bIso = b.toISOString().substr(0, 16);
        break;
      case 'YEAR_MONTH_DAY_SECOND':
        aIso = a.toISOString().substr(0, 19);
        bIso = b.toISOString().substr(0, 19);
        break;
    }

    return aIso === bIso;
  }

  dateAdvance(date: Date, timeGranularity: string): Date {
    const dateNext = new Date(date.getTime());

    switch (timeGranularity) {
      case 'YEAR_MONTH':
        dateNext.setMonth(dateNext.getMonth() + 1);
        break;
      case 'YEAR_MONTH_DAY':
        dateNext.setDate(dateNext.getDate() + 1);
        break;
      case 'YEAR_MONTH_DAY_HOUR':
        dateNext.setHours(dateNext.getHours() + 1);
        break;
      case 'YEAR_MONTH_DAY_MINUTE':
        dateNext.setMinutes(dateNext.getMinutes() + 1);
        break;
      case 'YEAR_MONTH_DAY_SECOND':
        dateNext.setSeconds(dateNext.getSeconds() + 1);
        break;
    }

    return dateNext;
  }

  getDateFromStringData(dataDate: string, isUTC: boolean): Date {
    // Get date (in local timezone) from a string with formats used in API data

    let dateString = dataDate.trim();
    if (!isUTC) {
      dateString = dateString.replace('Z', '');
    }

    let date;
    if (isNaN(dateString as any)) {
      // 2020-10-02T00:00:00.000Z
      date = new Date(dateString);
    } else {
      // 202010 or 20201002
      const year = dateString.substr(0, 4);
      const month = dateString.substr(4, 2);
      const day = dateString.length > 6 ? dateString.substr(6, 2) : '01';
      const hour = dateString.length > 8 ? dateString.substr(8, 2) : '00';
      date = new Date(`${year}-${month}-${day}T${hour}:00:00`);
    }

    return date;
  }

  // Bug report

  async bugReport(endpoint: string, token: string, ticketData: any): Promise<any> {
    const url = this.backend + endpoint;

    let response;
    let json;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + token,
        },
        body: JSON.stringify(ticketData),
      });

      json = await response.json();
    } catch (e) {
      console.log(e);
      return {};
    }

    return json;
  }

  // Test Excel

  test() {}

  testOfficeDialog() {
    // Test Office dialog

    console.log('testOfficeDialog() ...');

    const options = {
      height: 30,
      width: 60,
      promptBeforeOpen: true,
    };

    const url =
      'https://hub.powermyanalytics.com/organizations/?response_type=code&client_id=PMA-GS-YW1pdA&redirect_uri=https:%2F%2Fpma-excel-addin.azurewebsites.net&state=test1&approval_prompt=force&scope=';

    Office.context.ui.displayDialogAsync(url, options, asyncResult => {
      console.log('testOfficeDialog callback:', asyncResult);

      if (asyncResult.status === Office.AsyncResultStatus.Failed) {
        console.log('testOfficeDialog failed to open');
      } else {
        console.log('testOfficeDialog opened successfully');
      }
    });
  }
}
