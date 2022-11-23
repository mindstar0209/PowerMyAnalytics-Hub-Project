import {Injectable} from '@angular/core';
import {DateRange, ReportOptions} from '../types/report.types';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {MatSnackBar, MatSnackBarConfig} from '@angular/material/snack-bar';
import {Authenticator} from '@microsoft/office-js-helpers';
import {v4 as uuid} from 'uuid';

declare var dataLayer; // GA

// PMAService is implemented for each environment (Google Sheets, Microsoft Excel, Mock)

@Injectable({
  providedIn: 'root',
})
export abstract class PMAService {
  constructor() {}

  readonly frontend = 'https://hub.powermyanalytics.com/organizations/';
  readonly backend = 'https://us-central1-power-my-analytics.cloudfunctions.net/'; // PRODUCTION: Uncomment this
  //readonly backend = 'http://localhost:5000/power-my-analytics/us-central1/'; // TESTING

  snackbar: MatSnackBar = null; // Shared from app component
  isSignedIn = false;
  apiKey = '';
  tokenOverride = ''; // Override apiKey in order to reproduce client errors
  trackers: any = null; // GA

  // Excel authentication, using API key explicitly (for desktop platforms) or using OfficeHelpers for Google auth

  authType = 'GoogleAuth'; // 'GoogleAuth' or 'ApiKey'
  authenticator: Authenticator;
  authProvider = 'pma3'; // Change this to clear cache
  authState = '';

  // Track platform and organization, for use in hub
  platform = '';
  organizationId: string;

  // API

  abstract getConnectors(): Promise<any>; // Could return Promise of explictly typed array of connectors
  abstract getOrganizations(): Promise<any>;

  abstract getOrganizationAccounts(organizationId: string, connector: string): Promise<any>;

  abstract getConfig(
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string
  ): Promise<any>;

  abstract getSchema(
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string,
    config: any
  ): Promise<any>;

  abstract getData(
    connector: string,
    connectorApiType: string,
    organizationId: string,
    accountId: string,
    config: any,
    fields: string[],
    filters: ReportFilter,
    dateRange: DateRange,
    options: ReportOptions
  ): Promise<any>;

  abstract addReportData(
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
  ): Promise<any>;

  // Helpers

  abstract isAdminUser(): Promise<boolean>;
  abstract getUserEmail(): Promise<string>; // Sheets only
  abstract getSpreadsheetTimeZone(): Promise<string>; // Sheets only
  abstract getDocumentUrl(): Promise<string>;

  abstract getDocumentProperties(): Promise<string>;

  abstract getAppsScriptVersion(): Promise<string>;

  // Bug report

  abstract bugReport(endpoint: string, token: string, ticketData: any): Promise<any>;

  // Authentication

  authRegister(): void {}

  authSignOut(): void {}

  authSignIn(): Promise<any> {
    return Promise.resolve({status: ''});
  }

  authReset() {}

  // Helper methods

  test(): void {}

  async showAlert(
    message: string,
    snackbarCloseButton: boolean,
    snackbarPosition: string,
    snackbarDuration: number,
    snackbarClass: string = '',
    isHandleLinks: boolean = true,
    linkLabel: string = ''
  ) {
    // Show alert using snackbar
    let snackbarOptions = {verticalPosition: snackbarPosition} as MatSnackBarConfig<any>;

    if (snackbarCloseButton) {
      // Use close button
      if (snackbarClass !== '') {
        snackbarOptions = {verticalPosition: snackbarPosition, panelClass: snackbarClass} as MatSnackBarConfig<any>;
      } else {
        snackbarOptions = {verticalPosition: snackbarPosition} as MatSnackBarConfig<any>;
      }

      this.snackbar.open(message, 'Close', snackbarOptions);
    } else {
      // Use duration before closing automatically
      if (snackbarClass !== '') {
        snackbarOptions = {
          duration: snackbarDuration,
          verticalPosition: snackbarPosition,
          panelClass: snackbarClass,
        } as MatSnackBarConfig<any>;
      } else {
        snackbarOptions = {duration: snackbarDuration, verticalPosition: snackbarPosition} as MatSnackBarConfig<any>;
      }

      this.snackbar.open(message, null, snackbarOptions);
    }
  }

  async getApiKeyLocalStorage() {
    // Get API key from local storage

    let apiKey = '';

    try {
      apiKey = localStorage.getItem('PmaApiKey');
    } catch (error) {
      console.log(error);
    }

    return apiKey;
  }

  async setApiKeyLocalStorage(apiKey: string) {
    // Set API key in local storage

    try {
      localStorage.setItem('PmaApiKey', apiKey);
    } catch (error) {
      console.log(error);
    }
  }

  makeRequest(endpoint: string, requestMethod: string, requestPayload?: any): Promise<any> {
    // Excel only
    return Promise.resolve({status: ''});
  }

  getGuid(): string {
    return uuid();
  }

  getGuidOld(): string {
    const guidReplace = c => {
      // tslint:disable
      const r = (Math.random() * 16) | 0; // tslint:disable
      const v = c === 'x' ? r : (r & 0x3) | 0x8; // tslint:disable
      return v.toString(16);
    };

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, guidReplace);
  }

  getGuidReportId(): string {
    return 'PMA' + this.getGuid().replace(/-/g, ''); // Make sure this starts with a letter !!!!
  }

  // Date handling

  appendLeadingZeroes(n: number): string {
    if (n <= 9) {
      return '0' + n;
    }
    return n.toString();
  }

  getDateFromString(date: string) {
    // Get date from a string with format '2020-10-05' (in local time)

    const year = date.substr(0, 4);
    const month = date.substr(5, 2);
    const day = date.substr(8, 2);

    return new Date(`${year}-${month}-${day}T00:00:00`);
  }

  getStringFromDate(date: Date): string {
    // Get string from date without converting to UTC

    return (
      date.getFullYear() +
      '-' +
      this.appendLeadingZeroes(date.getMonth() + 1) +
      '-' +
      this.appendLeadingZeroes(date.getDate())
    );
  }

  formatDateTime(date, isHours) {
    // Format time, optionally return time with hours only and AM/PM

    let hours = date.getHours();
    let minutes = date.getMinutes();
    let seconds = date.getSeconds();

    let strTime = '';

    if (isHours) {
      const ampm = hours >= 12 ? 'pm' : 'am';
      hours = hours % 12;
      hours = hours ? hours : 12; // the hour '0' should be '12'

      strTime = hours.toString() + ':00 ' + ampm;
    } else {
      seconds = seconds < 10 ? '0' + seconds : seconds;
      minutes = minutes < 10 ? '0' + minutes : minutes;

      hours = hours < 10 ? '0' + hours : hours;
      strTime = hours + ':' + minutes + ':' + seconds;
    }

    return strTime;
  }

  getDateRange(predefinedRangeName: string, startCustom: Date, isIncludeToday: boolean): any {
    // Get date range for predefined range name
    let start = new Date();
    let end = new Date();

    const yesterday = new Date();
    yesterday.setDate(new Date().getDate() - 1);

    const prevMonday = new Date();
    prevMonday.setDate(prevMonday.getDate() - ((prevMonday.getDay() + 6) % 7));

    if (predefinedRangeName.indexOf(':') > -1) {
      // Dynamic date ranges, e.g. 'Last X days:45' or 'X months ago:2'
      const parts = predefinedRangeName.split(':');
      const rangeName = parts[0];
      const periods = Number(parts[1]);

      switch (rangeName) {
        case 'Last X days':
          start.setDate(start.getDate() - periods + 1);
          break;

        case 'Last X weeks (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - 2);
          break;

        case 'Last X weeks (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - 1);
          break;

        case 'Last X weeks, excluding current (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (8 + 7 * (1 - 2)) - 1);
          break;

        case 'Last X weeks, excluding current (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (7 + 7 * (1 - 2)) - 1);
          break;

        case 'Last X months':
          start.setMonth(start.getMonth() - periods + 1, 1);
          break;

        case 'Last X months, excluding current':
          start.setMonth(start.getMonth() - periods + 1, 1);
          end.setDate(0);
          break;

        case 'X months ago':
          start.setMonth(start.getMonth() - periods, 1);
          end.setMonth(end.getMonth() - periods + 1, 1);
          end.setDate(0);
          break;

        case 'X weeks ago (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (8 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (8 + 7 * (periods - 2)) - 1);
          break;

        case 'X weeks ago (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - (7 + 7 * (periods - 1)));
          end.setDate(prevMonday.getDate() - (7 + 7 * (periods - 2)) - 1);
          break;

        case 'This month to yesterday (X years ago)':
          start.setDate(1);
          end = yesterday;
          start.setFullYear(start.getFullYear() - periods);
          end.setFullYear(end.getFullYear() - periods);
          break;

        case 'This month to date (X years ago)':
          start.setDate(1);
          start.setFullYear(start.getFullYear() - periods);
          end.setFullYear(end.getFullYear() - periods);
          break;
      }
    } else {
      switch (predefinedRangeName) {
        case 'Custom start to date':
          start = startCustom;
          break;

        case 'Custom start to yesterday':
          start = startCustom;
          end = yesterday;
          break;

        case 'Today':
          break;

        case 'Yesterday':
          start = yesterday;
          end = yesterday;
          break;

        case 'Last 7 days':
          start.setDate(start.getDate() - 6);
          break;

        case 'Last 28 days':
          start.setDate(start.getDate() - 27);
          break;

        case 'Last 30 days':
          start.setDate(start.getDate() - 29);
          break;

        case 'Last 13 months':
          start.setMonth(start.getMonth() - 13, 1);
          break;

        case 'This week (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - 1);
          end.setDate(prevMonday.getDate() + 5);
          break;

        case 'This week (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - 0);
          end.setDate(prevMonday.getDate() + 6);
          break;

        case 'Last week (Sun-Sat)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - 8);
          end.setDate(prevMonday.getDate() - 2);
          break;

        case 'Last week (Mon-Sun)':
          start = new Date(prevMonday.getTime());
          end = new Date(prevMonday.getTime());
          start.setDate(prevMonday.getDate() - 7);
          end.setDate(prevMonday.getDate() - 1);
          break;

        case 'Last month':
          start.setMonth(start.getMonth() - 1, 1);
          end.setDate(0);
          break;

        case 'This month to date':
          start.setDate(1);
          break;

        case 'This month to yesterday':
          start.setDate(1);
          end = yesterday;
          break;

        case 'This year to date':
          start.setDate(1);
          start.setMonth(0);
          break;

        default: // Default to 'Last 30 days'
          start.setDate(start.getDate() - 29);
          break;
      }
    }

    // Handle option 'Include Today'
    let isIncludeTodayRelevant = true;

    if (
      ['Custom', 'Today', 'Last month'].indexOf(predefinedRangeName) !== -1 ||
      predefinedRangeName.toLowerCase().indexOf('month to date') !== -1 ||
      predefinedRangeName.toLowerCase().indexOf('yesterday') !== -1 ||
      predefinedRangeName.toLowerCase().indexOf('this week') !== -1 || // Weeks is complicated
      predefinedRangeName.toLowerCase().indexOf('last week') !== -1 || // Weeks is complicated
      predefinedRangeName.toLowerCase().indexOf('last x weeks') !== -1 || // Weeks is complicated
      predefinedRangeName.toLowerCase().indexOf('ago') !== -1 ||
      predefinedRangeName.toLowerCase().indexOf('excluding') !== -1
    ) {
      isIncludeTodayRelevant = false;
    }

    if (isIncludeTodayRelevant && !isIncludeToday) {
      // Adjust end date
      end.setDate(end.getDate() - 1);

      // Also adjust start date unless the start date should be fixed
      if (
        predefinedRangeName !== 'Custom start to date' &&
        predefinedRangeName !== 'This year to date' &&
        predefinedRangeName !== 'Last 13 months' &&
        predefinedRangeName.indexOf('Last X months') === -1
      ) {
        start.setDate(start.getDate() - 1);
      }
    }

    return {
      start,
      end,
    };
  }

  // Helper methods (spreadsheet)

  spreadsheetColumnNumToLetter(column: number): string {
    let temp;
    let letter = '';

    while (column > 0) {
      temp = (column - 1) % 26;
      letter = String.fromCharCode(temp + 65) + letter;
      column = (column - temp - 1) / 26;
    }
    return letter;
  }

  spreadsheetColumnLetterToNum(letter: string): number {
    let column = 0;
    const length = letter.length;

    for (let i = 0; i < length; i++) {
      column += (letter.charCodeAt(i) - 64) * Math.pow(26, length - i - 1);
    }
    return column;
  }

  spreadsheetGetRangeComponent(range: string, component: string): string | number {
    // Parse the sheet range and return one of its components.  "Sheet1!AA" or "Sheet1!AA1:BB14"

    if (range === 'hub') {
      return range;
    }

    const regexRangeSingleCell = /^([^!]+)!([A-Z]+)([0-9]+)$/i;
    const regexRangeMultiCell = /^([^!]+)!([A-Z]+)([0-9]+):([A-Z]+)?([0-9]+)$/i;

    let isRangeMultiCell = true;
    let rangeParts = range.match(regexRangeMultiCell);

    if (rangeParts === null) {
      isRangeMultiCell = false;
      rangeParts = range.match(regexRangeSingleCell);
    }

    if (rangeParts === null) {
      return 'Malformed address';
    }

    const sheeName = rangeParts[1];

    const cellStartColumn = rangeParts[2];
    const cellStartRow = parseInt(rangeParts[3], 10);

    let cellEndColumn = '';
    let cellEndRow = 0;

    if (isRangeMultiCell) {
      cellEndColumn = rangeParts[4];
      cellEndRow = parseInt(rangeParts[5], 10);
    }

    const cellStart = cellStartColumn + cellStartRow.toString();
    const cellEnd = cellEndColumn + cellEndRow.toString();
    const cellRange = cellStart + ':' + cellEnd;

    switch (component) {
      case 'sheet':
        return sheeName;
      case 'range':
        return cellRange;
      case 'start':
        return cellStart;
      case 'end':
        return cellEnd;
      case 'startRow':
        return cellStartRow;
      case 'startColumn':
        return cellStartColumn;
      case 'endRow':
        return cellEndRow;
      case 'endColumn':
        return cellEndColumn;
      default:
        return cellRange;
    }
  }

  spreadsheetGetCurrencyUnicode(countryCode: string): string {
    // Get Unicode symbol for given country currency

    const currencies = {
      '': {name: 'US Dollar', symbol: '$'},
      EUR: {name: 'Euro', symbol: '€'},
      GBP: {name: 'British Pound Sterling', symbol: '£'},
      ILS: {name: 'Israeli New Shekel', symbol: '₪'},
      AED: {name: 'United Arab Emirates Dirham', symbol: 'dh'},
      ALL: {name: 'Albanian Lek', symbol: 'Lek'},
      ARS: {name: 'Argentine Pesos', symbol: '$'},
      AUD: {name: 'Australian Dollar', symbol: '$'},
      BDT: {name: 'Bangladeshi Taka', symbol: '৳'},
      BGN: {name: 'Bulgarian Lev', symbol: 'lev'},
      BOB: {name: 'Bolivian Boliviano', symbol: 'Bs'},
      BRL: {name: 'Brazilian Real', symbol: 'R$'},
      CAD: {name: 'Canadian Dollar', symbol: '$'},
      CDF: {name: 'Congolese Franc', symbol: 'FrCD'},
      CHF: {name: 'Swiss Franc', symbol: 'CHF'},
      CLP: {name: 'Chilean Peso', symbol: '$'},
      CNY: {name: 'Chinese Yuan', symbol: '¥'},
      COP: {name: 'Colombian Peso', symbol: '$'},
      CRC: {name: 'Costa Rican Colon', symbol: '₡'},
      CZK: {name: 'Czech Koruna', symbol: 'Kč'},
      DKK: {name: 'Danish Krone', symbol: 'kr.'},
      DOP: {name: 'Dominican Peso', symbol: 'RD$'},
      EGP: {name: 'Egyptian Pound', symbol: '£'},
      ETB: {name: 'Ethiopian Birr', symbol: 'Birr'},
      HKD: {name: 'Hong Kong Dollar', symbol: '$'},
      HRK: {name: 'Croatian Kuna', symbol: 'kn'},
      HUF: {name: 'Hungarian Forint', symbol: 'Ft'},
      IDR: {name: 'Indonesian Rupiah', symbol: 'Rp'},
      INR: {name: 'Indian Rupee', symbol: '₹'},
      IRR: {name: 'Iranian Rial', symbol: 'Rial'},
      ISK: {name: 'Icelandic Krona', symbol: 'kr'},
      JMD: {name: 'Jamaican Dollar', symbol: '$'},
      JPY: {name: 'Japanese Yen', symbol: '¥'},
      KRW: {name: 'South Korean Won', symbol: '₩'},
      LKR: {name: 'Sri Lankan Rupee', symbol: 'Rs'},
      LTL: {name: 'Lithuanian Litas', symbol: 'Lt'},
      MNT: {name: 'Mongolian Tugrik', symbol: '₮'},
      MVR: {name: 'Maldivian Rufiyaa', symbol: 'Rf'},
      MXN: {name: 'Mexican Peso', symbol: '$'},
      MYR: {name: 'Malaysian Ringgit', symbol: 'RM'},
      NOK: {name: 'Norwegian Krone', symbol: 'kr'},
      NZD: {name: 'New Zealand Dollar', symbol: '$'},
      PAB: {name: 'Panamanian Balboa', symbol: 'B/.'},
      PEN: {name: 'Peruvian Nuevo Sol', symbol: 'S/.'},
      PHP: {name: 'Philippine Peso', symbol: '₱'},
      PKR: {name: 'Pakistani Rupee', symbol: 'Rs'},
      PLN: {name: 'Polish Zloty', symbol: 'zł'},
      RON: {name: 'Romanian Leu', symbol: 'RON'},
      RSD: {name: 'Serbian Dinar', symbol: 'din'},
      RUB: {name: 'Russian Ruble', symbol: '₽'},
      SAR: {name: 'Saudi Riyal', symbol: 'Rial'},
      SEK: {name: 'Swedish Krona', symbol: 'kr'},
      SGD: {name: 'Singapore Dollar', symbol: '$'},
      THB: {name: 'Thai Baht', symbol: '฿'},
      TRY: {name: 'Turkish Lira', symbol: '₺'},
      TWD: {name: 'New Taiwan Dollar', symbol: 'NT$'},
      TZS: {name: 'Tanzanian Shilling', symbol: 'TSh'},
      UAH: {name: 'Ukrainian Hryvnia', symbol: 'грн.'},
      USD: {name: 'US Dollar', symbol: '$'},
      UYU: {name: 'Uruguayan Peso', symbol: '$'},
      VEF: {name: 'Venezuela Bolivar Fuerte', symbol: 'Bs'},
      VND: {name: 'Vietnamese Dong', symbol: '₫'},
      YER: {name: 'Yemeni Rial', symbol: 'Rial'},
      ZAR: {name: 'South African Rand', symbol: 'R'},
    };

    let currency = currencies[countryCode];

    if (!currency) {
      currency = currencies[''];
    }

    return currency.symbol;
  }

  // Google Analytics tracking

  async getGaTrackers(organizationId: string) {
    // Get GA tracking info for the organization

    let json;

    try {
      const endpoint = 'http-sheets/tracking?organizationId=' + organizationId;
      const url = this.backend + endpoint;

      const res = await fetch(url, {
        method: 'GET',
        headers: {Authorization: 'Bearer ' + this.apiKey},
      });

      json = await res.json();
    } catch (error) {
      console.log('getGaTrackers() error:', error);
    }

    return json;
  }

  // Sheets integration

  async getSheetsIntegration(organizationId: string) {
    let json = 'No integration';

    try {
      const endpoint = 'http-organizations/' + organizationId + '/integration/sheets';
      const url = this.backend + endpoint;

      const response = await fetch(url, {
        method: 'GET',
        headers: {Authorization: 'Bearer ' + this.apiKey},
      });

      const responseCode = response.status;
      if (responseCode === 400) {
        return json;
      }

      json = await response.json();
    } catch (error) {
      console.log('getSheetsIntegration() error:', error);
    }

    return json;
  }

  // Sheets templates

  async getTemplates() {
    let json = [];

    try {
      const endpoint = 'http-sheets/templates';
      const url = this.backend + endpoint;

      const response = await fetch(url, {
        method: 'GET',
        headers: {Authorization: 'Bearer ' + this.apiKey},
      });

      json = await response.json();
    } catch (error) {
      console.log('getTemplates() error:', error);
    }

    return json;
  }

  // Filters

  async getFilters() {
    let json = [];

    try {
      const endpoint = 'http-sheets/filters';
      const url = this.backend + endpoint;
      const apiKey = this.tokenOverride !== '' ? this.tokenOverride : this.apiKey;

      const response = await fetch(url, {
        method: 'GET',
        headers: {Authorization: 'Bearer ' + apiKey},
      });

      json = await response.json();
    } catch (error) {
      console.log('getFilters() error:', error);
    }

    return json;
  }

  async updateReportFilter(
    filterName: string,
    filterJson: string,
    organizationId: string,
    connector: string
  ): Promise<string> {
    let reportFilterIdUpdated = '';

    try {
      const endpoint = 'http-sheets/filters/update?organizationId=' + organizationId;
      const url = this.backend + endpoint;
      const apiKey = this.tokenOverride !== '' ? this.tokenOverride : this.apiKey;
      const filterData = {filterName, filterJson, organizationId, connector};

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(filterData),
      });

      const json = await response.json();
      reportFilterIdUpdated = json.reportFilterIdUpdated;
    } catch (error) {
      console.log('updateReportFilter() error:', error);
    }

    return reportFilterIdUpdated;
  }

  async deleteReportFilter(filterId: string, organizationId: string): Promise<void> {
    try {
      const endpoint = 'http-sheets/filters/delete/' + filterId + '?organizationId=' + organizationId;
      const url = this.backend + endpoint;
      const apiKey = this.tokenOverride !== '' ? this.tokenOverride : this.apiKey;

      await fetch(url, {
        method: 'DELETE',
        headers: {Authorization: 'Bearer ' + apiKey},
      });
    } catch (error) {
      console.log('deleteReportFilter() error:', error);
    }
  }
}
