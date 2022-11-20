import {Injectable} from '@angular/core';
import {PMAServiceMicrsoftExcel} from './pma.service.excel';
import {DateRange, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';

// Implement PMA Service for Hub

@Injectable({
  providedIn: 'root',
})
export class PMAServiceHub extends PMAServiceMicrsoftExcel {
  requestSource = 'hub';
  // iframeParentUrl = 'http://localhost:4200'; // TESTING
  iframeParentUrl = 'https://hub.powermyanalytics.com'; // PRODUCTION: Uncomment this

  constructor() {
    super();
    this.isSignedIn = true;

    // Listen for data posted from parent window
    window.addEventListener(
      'message',
      event => {
        // console.log("Received message from parent window:", event);
        if (event.origin !== this.iframeParentUrl) {
          return;
        }
      },
      false
    );
  }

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
    // Either return data directly, or when using iframes post the report data to parent window (letting parent know the request has started)
    if (!isReturnData) {
      const requestInfo = {status: 'requestStart'};
      window.parent.postMessage(JSON.stringify(requestInfo), this.iframeParentUrl);
    }

    // Get report data
    const stringDateRange = {
      start: dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
      end: dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
      predefinedRangeName: dateRange.predefinedRangeName,
      isIncludeToday: dateRange.isIncludeToday,
    };

    const reportName = 'Report';
    let message = ''; // Non-error message
    const response = await this.getData(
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
        status: 'requestError',
        message: 'No response',
        reportId,
        reportName,
      };

      console.log('Response with error:', errorInfo);

      // Let parent window know the request failed
      if (!isReturnData) {
        window.parent.postMessage(JSON.stringify(errorInfo), this.iframeParentUrl);
      }

      return errorInfo;
    } else if (response.isError) {
      const errorInfo = {
        ...response,
        status: 'requestError',
        reportId,
        reportName,
      };

      console.log('Response with error:', errorInfo);

      // Let parent window know the request failed
      if (!isReturnData) {
        window.parent.postMessage(JSON.stringify(errorInfo), this.iframeParentUrl);
      }

      return errorInfo;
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

    // Format dates

    const locale = this.getLocale();

    schema.forEach((f: any, index: number) => {
      if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
        for (const datum of data) {
          if (datum[f.name]) {
            let dateFormatted = '';

            if (f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') === -1) {
              // Format some types
              dateFormatted = datum[f.name];

              if (options.showReadableDates) {
                switch (f.semantics.semanticType) {
                  case 'YEAR_QUARTER':
                    if (dateFormatted.length === 5) {
                      dateFormatted = dateFormatted.substr(0, 4) + ' Q' + dateFormatted.substr(4, 1);
                    }
                    break;
                  case 'YEAR_MONTH':
                    if (dateFormatted.length === 6) {
                      dateFormatted = dateFormatted.substr(0, 4) + '/' + dateFormatted.substr(4, 2);
                    }
                    break;
                  case 'YEAR_WEEK':
                    dateFormatted = dateFormatted.toString();
                    if (dateFormatted.length === 6) {
                      dateFormatted = dateFormatted.substr(0, 4) + ' Week ' + dateFormatted.substr(4, 2);
                    }
                    break;
                  case 'QUARTER':
                    dateFormatted = 'Q' + dateFormatted;
                    break;
                  case 'WEEK':
                    dateFormatted = 'Week ' + dateFormatted;
                    break;
                  case 'MONTH_DAY':
                    if (dateFormatted.length === 4) {
                      dateFormatted = dateFormatted.substr(0, 2) + '/' + dateFormatted.substr(2, 2);
                    }
                    break;
                  case 'DAY_OF_WEEK':
                    dateFormatted = this.getDayOfWeekName(Number(dateFormatted), locale);
                    break;
                }
              }
            } else {
              let date;

              if (datum[f.name] instanceof Date) {
                // The value was converted to a date when filling in gaps
                date = datum[f.name];
              } else {
                // Convert to Date object
                date = this.getDateFromStringData(datum[f.name], false);
              }

              // Update date for timezone of spreadsheet
              // date.setTime(date.getTime() + date.getTimezoneOffset() * 60 * 1000);

              // Format date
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
            }

            datum[f.name] = dateFormatted;
          }
        }
      }
    });

    // Set report header
    const startText = dateRange.start instanceof Date ? this.getStringFromDate(dateRange.start) : dateRange.start;
    const endText = dateRange.end instanceof Date ? this.getStringFromDate(dateRange.end) : dateRange.end;
    const header = 'Report between ' + startText + ' and ' + endText;

    const reportData = {
      status: 'requestData',
      header, // isAddHeader ? header : '',
      schema,
      data,
    };

    // Post report data to parent window
    if (!isReturnData) {
      const postData = JSON.stringify(reportData);
      // console.log("Send report data to parent:", postData);
      window.parent.postMessage(postData, this.iframeParentUrl);
    }

    // Return response for success (optionally with the report data)
    const responseInfo = {
      isError: false,
      message,
      reportId,
      reportName,
      executionId: response.executionId ? response.executionId : '',
      reportData: isReturnData ? reportData : {},
    };

    return responseInfo;
  }

  getLocale(): string {
    return 'en-US';
  }

  async getDocumentUrl(): Promise<string> {
    return 'hub';
  }

  async getDocumentProperties(): Promise<string> {
    return 'hub';
  }

  async getAppsScriptVersion(): Promise<string> {
    return 'hub';
  }
}
