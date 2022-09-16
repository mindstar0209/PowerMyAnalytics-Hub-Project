import {ReportFilter} from "./Filter";

interface DateRange {
    start: string | Date;
    end: string | Date;
    predefinedRangeName: string;
    isIncludeToday: boolean;
}

interface ReportOptions {
    orderBy: string;
    descending: boolean;
    limit: number;
    showHeader: boolean; // Date range header
    showHeaderColumns: boolean; // Column headers
    showAllTimeValues: boolean;
    showNoData: boolean;
    showGridLines: boolean;
    showReadableDates: boolean;
}

class OAuth {
    readonly backend = 'https://us-central1-power-my-analytics.cloudfunctions.net/';

    readonly oAuth = {
        serviceName: 'pma', // Authentication service
        type: 'OAUTH2', // oAuth type
        clientId: 'PMA-GDS-YW1pdA', // Public client/application ID
        clientSecret: '79ca3fdc7d11e22763adaa6c08e31c1c99eababe', // Private key/secret
        //authorizationURL: 'https://hub.powermyanalytics.com/organizations/', // Authorization URL
        authorizationURL: 'https://hub.powermyanalytics.com/organizations/?orgRoute=providers', // Authorization URL
        tokenURL: this.backend + 'http-thirdParty-token' // Access token URL
    };

    constructor() {
    }

    getAuthType() {
        return { type: this.oAuth.type };
    }

    getOAuthService(): GoogleAppsScriptOAuth2.OAuth2Service { // This builds an OAuth2 service
        return OAuth2.createService(this.oAuth.serviceName)
            .setAuthorizationBaseUrl(this.oAuth.authorizationURL)
            .setTokenUrl(this.oAuth.tokenURL)
            .setClientId(this.oAuth.clientId)
            .setClientSecret(this.oAuth.clientSecret)
            .setPropertyStore(PropertiesService.getUserProperties())
            .setScope('')
            .setCallbackFunction('authCallback')
            .setParam('approval_prompt', 'force');
    }

    authCallback(request: object) { // returns the OAuth2Service
        const autoClose = '<script>if (window.top) { window.top.close() }</script>';
        const authorized = this.getOAuthService().handleCallback(request);
        if (authorized) {
            //return HtmlService.createHtmlOutput('Success! You can close this tab.' + autoClose);
            // TESTING: http://localhost:4200/organizations?sheets=1
            // PRODUCTION: https://hub.powermyanalytics.com/organizations?sheets=1
            return HtmlService.createHtmlOutput(
                '<html>' +
                '<head><meta http-equiv="refresh" content="0;url=https://hub.powermyanalytics.com/organizations?sheets=1" /><title>Login successful</title></head>' +
                '<body>Login successful</body>' +
                '</html>');
        }
        return HtmlService.createHtmlOutput('Denied. You can close this tab');
    }

    isAuthValid() {
        const service = this.getOAuthService();
        return service ? service.hasAccess() : false;
    }

    resetAuth() { // This will allow the user to re-authenticate with the external OAuth2 provider.
        this.getOAuthService().reset();
    }

    get3PAuthorizationUrls() { // Returns the authorization url if service is defined.
        const service = this.getOAuthService();
        return service ? service.getAuthorizationUrl() : false;
    }
}

class API extends OAuth {

    isAdminUser() {
        try {
            const email: string = Session.getEffectiveUser().getEmail();
            return [
                'brian.diloreto@powermyanalytics.com',
                'morgan.jones@powermyanalytics.com',
                'amit.moryossef@powermyanalytics.com',
                'amitmoryossef@gmail.com',
                'snir.yadid@powermyanalytics.com',
                'amichay.miara@powermyanalytics.com',
                'michi.miara@gmail.com',
                'matthew.kretman@powermyanalytics.com',
                'chris.araldi@powermyanalytics.com',
                'support@powermyanalytics.com'
            ].indexOf(email) > -1;
        } catch (e) {
            // Could fail with unknown error if no access to effective user
            console.log('Sheets: ' + 'Exception in isAdminUser():', e);
            return false;
        }
    }

    makeRequest(endpoint: string, tokenOverride: string, requestMethod: string, requestPayload?: any) {
        const errorPma = 'Request failed! Please contact Power My Analytics for support.';
        const errorAuth = 'Please re-authenticate with Power My Analytics';
        const errorServer = 'The server encountered an error and could not complete your request. Please try again in 30 seconds.';
        const errorServerTimout = 'Request timed out. Please try again later, or reduce the date range or number of accounts requested.';
        const errorServerUnable = 'Unable to handle the request. Please reduce the date range or number of accounts requested.';

        let token;

        if (tokenOverride != '') {
            token = tokenOverride; // Used for scheduled refresh or admin override
        }
        else {
            token = this.getOAuthService().getAccessToken();
        }

        const separator = endpoint.indexOf('?') > -1 ? '&' : '?';
        let url = this.backend + endpoint + separator + 'source=google_sheets';

        let isReportRequest = false;
        if (url.indexOf('-report') > -1) {
            isReportRequest = true;
        }

        // Request compressed report data
        if (isReportRequest) {
            url = url + '&compress=1';
        }

        console.log('Sheets: ' + 'Requesting:', url, token, requestMethod, JSON.stringify(requestPayload));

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
        let triesMax = 3;
        while (tries < triesMax || (asyncId && !asyncTimeout)) {
            try {
                if (requestMethod === 'get') {
                    response = UrlFetchApp.fetch(url, {
                        headers: { Authorization: 'Bearer ' + token },
                        muteHttpExceptions: true
                    });
                } else if (requestMethod === 'post') {
                    response = UrlFetchApp.fetch(url, {
                        method: 'post',
                        headers: { Authorization: 'Bearer ' + token },
                        contentType: 'application/json',
                        payload: JSON.stringify(requestPayload),
                        muteHttpExceptions: true
                    });
                }

                resCode = response.getResponseCode();
                text = response.getContentText();
                json = JSON.parse(text);
                tries = triesMax;

                // Handle async report requests
                if ('asyncId' in json) {
                    // The async request did not complete yet so try again after a delay
                    asyncId = json.asyncId;
                    if (url.indexOf('asyncId') === -1) {
                        url = url + '&asyncId=' + asyncId;
                    }

                    // Try up to 5 minutes, since apps-script can run for 6 minutes and the original request (which timed out) took 60 seconds, and allow time to add data to sheet
                    const elapsedSeconds = (Date.now() - requestStart) / 1000;
                    if (elapsedSeconds > 4 * 60) {
                        asyncTimeout = true;
                    } else {
                        Utilities.sleep(10000);
                    }

                    //console.log('Sheets: ' + 'Report request async check:', asyncId, (Date.now() - requestStart) / 1000, url);
                } else if (!('asyncId' in json) && url.indexOf('asyncId') > -1) {
                    // The async request completed
                    console.log('Sheets: ' + 'Report request async completed.', asyncId);
                    asyncId = undefined;
                }
            } catch (e) {
                // Retry request for specific errors when JSON is not returned
                exceptionMessage = e.message;

                if (resCode === 408 && isReportRequest && url.indexOf('async') === -1) {
                    // The synchronous report request timed out so use async method
                    url += '&async';
                    requestStart = Date.now();
                    tries = 0;
                    console.log('Sheets: ' + 'Report request async, try async method after synchronous timeout.', url, JSON.stringify(requestPayload), token);
                } else if (text.indexOf('Please try again in 30 seconds') > -1 || text.indexOf('Error: could not handle the request') > -1) {
                    console.log('Sheets: ' + 'Retry request:', resCode, tries, text, url);
                    tries++;
                }
                else {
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
            } else if (resCode === 408 || (resCode === 202 && asyncTimeout)) {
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

            const requestInfo = 'Code: ' + resCode + ', URL: ' + url;
            console.log('Sheets: ' + 'Request error:', requestInfo, token, errorMessage, exceptionMessage, text, json);

            // Show alert now when this is NOT a report request. For report requests the error propogates to the app and is shown there.
            if (!isReportRequest) {
                // Handle error message containing a hyperlink
                if (errorMessage.indexOf('http') > -1) {
                    showAlertWithLink(errorMessage, '');
                } else {
                    showAlert(errorMessage);
                }
            }

            return {
                isError: true,
                message: errorMessage,
                executionId: json && json.executionId ? json.executionId : null,
                asyncId: asyncId || ''
            };
        }

        return json;
    }

    wait(ms: number) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    setTable(
        data: any[],
        schema: any[],
        fieldNames: string[],
        sheet: GoogleAppsScript.Spreadsheet.Sheet,
        cell: GoogleAppsScript.Spreadsheet.Range,
        dateRange: DateRange,
        options: ReportOptions,
        reportId: string,
        isDebug: boolean) {
        // Build column names (optionally using explicit column names for multi-connector templates)
        let columns;
        if (fieldNames && fieldNames.length > 0 && fieldNames[0] == 'template') {
            // Single-connector templates do not use explicit column names
            fieldNames = [];
        }
        
        if (fieldNames && fieldNames.length > 0 && fieldNames[0] != ' ') {
            columns = fieldNames;
            //console.log('Sheets: ' + 'Using fieldNames', columns, fieldNames.length, 'x1', fieldNames[0], 'x2');
        }
        else {
            columns = schema.map(f => this.cleanFieldName(f));
            //console.log('Sheets: ' + 'Using schema', columns);
        }

        const table: any[] = [];
        if (options.showHeaderColumns) {
            table.push(columns);
        }

        // Build table data, optionally showing 'No data' when there is no data
        data.forEach((d) => table.push(schema.map(f => d[f.name])));
        if (data.length == 0 && options.showNoData) {
            table.push(schema.map(f => 'No data'));
        }

        // Set table range (excluding date-range header)
        const column = cell.getColumn();
        const row = cell.getRow();
        const rowOffsetHeaderDateRange = options.showHeader ? 1 : 0;
        const rowOffsetHeaderColumns = options.showHeaderColumns ? 1 : 0;
        const range = sheet.getRange(row + rowOffsetHeaderDateRange, column, table.length, columns.length);
        //console.log('Sheets: ' + 'setTable', fieldNames, columns, schema, limit, table.length, columns.length);

        // Retain column formatting by getting formatting from first data row (if data already exists)
        const rangeFormatting = sheet.getRange(row + rowOffsetHeaderDateRange + rowOffsetHeaderColumns, column, 1, columns.length);
        let isExistingFormatting = false;
        let formattingTextStyles: any[] = [];
        let formattingHorizontal: any[] = [];
        let formattingVertical: any[] = [];
        let formattingWrap: any[] = [];
        let formattingNumber: any[] = [];

        const rangeFormattingCheck = rangeFormatting.getValues()[0];
        if (rangeFormattingCheck[0] !== '') {
            isExistingFormatting = true;
            formattingTextStyles = rangeFormatting.getTextStyles();
            formattingHorizontal = rangeFormatting.getHorizontalAlignments();
            formattingVertical = rangeFormatting.getVerticalAlignments();
            formattingWrap = rangeFormatting.getWraps(); // getWraps() incorrectly returns true by default even though text is not wrapped
            formattingNumber = rangeFormatting.getNumberFormats();
            console.log('Sheets: ' + 'Formatting sampled from row, column:', row + rowOffsetHeaderDateRange + rowOffsetHeaderColumns, column);
        }

        // Clear report range
        /*
        If the report limit is very large, like 100K, then clearing the full report range can "consume" more than Google Sheets limit of 10M usable cells
        In this case, clear the report range only up to the first empty cell after the existing data to avoid "consuming" more than necessary of the 10M usable cells
        If the report range is small enough, then simply clear the full range
        */
        if (isDebug) {
            console.log('Sheets: ' + 'Report clear range:', reportId, new Date().toISOString());
        }
        if (options.limit <= 1000) {
            const rangeClear = sheet.getRange(row, column, options.limit + rowOffsetHeaderDateRange + rowOffsetHeaderColumns, schema.length);
            rangeClear.clear();
        } else {
            // console.log('Sheets: ' + 'Clear start', new Date().toISOString());
            let rowFirstEmpty = options.limit + rowOffsetHeaderDateRange + rowOffsetHeaderColumns;
            let rangeClear;
            try {
                // Find the first empty cell after the report data 
                const rowStep = options.limit >= 100000 ? 5000 : 2000;
                const rowStartSearch = row + 2; // Start looking after 2 header rows
                const rowMax = rowStartSearch + options.limit + rowStep; // Check rowStep rows beyond last possible row

                for (let i = rowStartSearch; i <= rowMax; i += rowStep) {
                    let rangeCheck: any[] = sheet.getRange(i, column, 1, 1).getValues()[0];

                    // console.log('Sheets: ' + 'Clear test:', i, rangeCheck[0] === '', rangeCheck[0]);
                    if (rangeCheck[0] === '') {
                        rowFirstEmpty = i;
                        break;
                    }
                }

                // console.log('Sheets: ' + 'Clear to first empty cell:', row, rowFirstEmpty - row + 1);
                rangeClear = sheet.getRange(row, column, rowFirstEmpty - row + 1, schema.length);
                rangeClear.clear();
            } catch(e: any) {
                console.log('Sheets: ' + 'Clear exception:', e);

                if (e.message && e.message.indexOf('limit of 10000000') > -1) {
                    // Remove all report rows up to the last used row to fix a spreadsheet that has already consumed the 10M cells
                    const rowLast = sheet.getLastRow();
                    if (rowLast > row) {
                        sheet.deleteRows(row, rowLast - row + 1);
                        console.log('Sheets: ' + 'Clear up to last row:', rowLast);
                    }
                }

                // Clear report range again
                // console.log('Sheets: ' + 'Clear to first empty cell (again):', row, rowFirstEmpty - row + 1);
                rangeClear = sheet.getRange(row, column, rowFirstEmpty - row + 1, schema.length);
                rangeClear.clear();
            }
            // console.log('Sheets: ' + 'Clear done', new Date().toISOString());
        }

        // Set optional grid lines (including header columns)
        if (options.showGridLines) {
            const rowCount = data.length + rowOffsetHeaderDateRange + rowOffsetHeaderColumns;
            if (rowCount > 0) {
                const fullRangeData = sheet.getRange(row, column, rowCount, schema.length);
                fullRangeData.setBorder(true, true, true, true, true, true);
            }
        }

        // Set table column names with bold font
        if (options.showHeaderColumns) {
            const theadRange = sheet.getRange(row + rowOffsetHeaderDateRange, column, 1, schema.length);
            theadRange.setFontWeight('bold');
        }

        // Set table date-range header with bold font
        if (options.showHeader) {
            const tableDateRange = sheet.getRange(row, column, 1, schema.length);
            tableDateRange.mergeAcross();
            const startText = dateRange.start instanceof Date ? getStringFromDate(dateRange.start) : dateRange.start;
            const endText = dateRange.end instanceof Date ? getStringFromDate(dateRange.end) : dateRange.end;
            tableDateRange.setValue('Report between ' + startText + ' and ' + endText);
            tableDateRange.setFontWeight('bold');
        }

        // Set table data
        if (isDebug) {
            console.log('Sheets: ' + 'Report insert data:', reportId, new Date().toISOString());
        }
        range.setValues(table);

        // Set column formatting. https://developers.google.com/sheets/api/guides/formats
        // NOTE: Formula fields may not have the semanticType property

        // Distinguish decimal versus integer values for metrics by looking at values in first row
        let columnDecimalIndecies: number[] = [];
        schema.forEach((f: any, index: number) => {
            if (f.semantics && f.semantics.conceptType === 'METRIC' && (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC')) {
                if (data.length > 0 && data[0][f.name] && data[0][f.name].toString().indexOf('.') != -1) {
                    columnDecimalIndecies.push(index);
                }
            }
        });
        //console.log('Sheets: Decimal column indecies:', columnDecimalIndecies);

        if (isDebug) {
            console.log('Sheets: ' + 'Report format columns:', reportId, new Date().toISOString());
        }
        schema.forEach((f, i) => {
            if (f.semantics) {
                const colRange = sheet.getRange(row + rowOffsetHeaderDateRange + rowOffsetHeaderColumns, column + i, table.length, 1);

                if (f.semantics.semanticGroup === 'DATETIME' && f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') > -1) {    
                    // Allow spreadsheet locale to determine the date format instead of setting the format explicitly
                    //colRange.setNumberFormat('yyyy-MM-dd'); 
                } else if (f.semantics.semanticGroup === 'CURRENCY') {
                    const countryCode = f.semantics.semanticType.replace('CURRENCY_', '');
                    const currencySymbol = '[$' + this.spreadsheetGetCurrencyUnicode(countryCode) + ']'; // [$CHF]
                    const numberFormat = currencySymbol + '#,##0.00;' + currencySymbol + '(#,##0.00)';
                    //console.log('Sheets: ' + 'Format column as currency:', countryCode, numberFormat);
                    colRange.setNumberFormat(numberFormat);
                } else if (f.semantics.semanticType === 'PERCENT') {
                    colRange.setNumberFormat('#0.##%'); // Percent
                } else if (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC') {
                    // Format as number (integer or decimal), ensuring zero values are displayed
                    if (columnDecimalIndecies && columnDecimalIndecies.indexOf(i) > -1) {
                        colRange.setNumberFormat('#,##0.00');
                    }
                    else {
                        colRange.setNumberFormat('#,##0');
                    }
                } else {
                    colRange.setNumberFormat('@'); // Plain Text
                }

                // Apply existing column formatting
                if (isExistingFormatting) {
                    // console.log('Sheets: ' + 'Formatting set for column BEGIN:', f.name, i, new Date().toISOString());
                    try {
                        if (formattingTextStyles.length > 0 && formattingTextStyles[0].length > i) {
                            const formatColumnStyles = [];
                            const formatColumnHorizontal = [];
                            const formatColumnVertical = [];
                            const formatColumnWrap = [];
                            const formatColumnNumber = [];

                            for (let r = 0 ; r < table.length; r++) {
                                formatColumnStyles.push([formattingTextStyles[0][i].copy().build()]);
                                formatColumnHorizontal.push([formattingHorizontal[0][i]]);
                                formatColumnVertical.push([formattingVertical[0][i]]);
                                formatColumnWrap.push([formattingWrap[0][i]]);
                                formatColumnNumber.push([formattingNumber[0][i]]);
                            }

                            colRange.setTextStyles(formatColumnStyles);
                            colRange.setHorizontalAlignments(formatColumnHorizontal);
                            colRange.setVerticalAlignments(formatColumnVertical);
                            //colRange.setWraps(formatColumnWrap); // Buggy

                            // Don't apply number formatting to date columns
                            if (f.semantics.semanticGroup !== 'DATETIME') {
                                colRange.setNumberFormats(formatColumnNumber);
                            }
                        }
                    } catch(e) {
                        console.log('Sheets: ' + 'Formatting exception', e);
                    }
                    // console.log('Sheets: ' + 'Formatting set for column END:', f.name, i, new Date().toISOString());
                }
            }
        });

        // For templates, add datasource in additional column. TODO: remove when V1 templates are obsolete
        if (false && fieldNames && fieldNames.length > 0) {
            let sheetName = sheet.getSheetName();
            let tableAdditional = [];

            tableAdditional.push(['Source']);
            for (let i = 0; i < table.length - 1; i++) { // Table includes header
                tableAdditional.push([sheetName]);
            }

            const columnDataSource = range.getLastColumn() + 1;
            const rangeDataSource = sheet.getRange(row + rowOffsetHeaderDateRange, columnDataSource, table.length, 1);
            rangeDataSource.setValues(tableAdditional);
        }
    }

    spreadsheetGetCurrencyUnicode(countryCode: string): string {
        // Get Unicode symbol for given country currency

        const currencies: any = {
            '': { name: 'US Dollar', symbol: '$' },
            'EUR': { name: 'Euro', symbol: '€' },
            'GBP': { name: 'British Pound Sterling', symbol: '£' },
            'ILS': { name: 'Israeli New Shekel', symbol: '₪' },
            'AED': { name: 'United Arab Emirates Dirham', symbol: 'dh' },
            'ALL': { name: 'Albanian Lek', symbol: 'Lek' },
            'ARS': { name: 'Argentine Pesos', symbol: '$' },
            'AUD': { name: 'Australian Dollar', symbol: '$' },
            'BDT': { name: 'Bangladeshi Taka', symbol: '৳' },
            'BGN': { name: 'Bulgarian Lev', symbol: 'lev' },
            'BOB': { name: 'Bolivian Boliviano', symbol: 'Bs' },
            'BRL': { name: 'Brazilian Real', symbol: 'R$' },
            'CAD': { name: 'Canadian Dollar', symbol: '$' },
            'CDF': { name: 'Congolese Franc', symbol: 'FrCD' },
            'CHF': { name: 'Swiss Franc', symbol: 'CHF' },
            'CLP': { name: 'Chilean Peso', symbol: '$' },
            'CNY': { name: 'Chinese Yuan', symbol: '¥' },
            'COP': { name: 'Colombian Peso', symbol: '$' },
            'CRC': { name: 'Costa Rican Colon', symbol: '₡' },
            'CZK': { name: 'Czech Koruna', symbol: 'Kč' },
            'DKK': { name: 'Danish Krone', symbol: 'kr.' },
            'DOP': { name: 'Dominican Peso', symbol: 'RD$' },
            'EGP': { name: 'Egyptian Pound', symbol: '£' },
            'ETB': { name: 'Ethiopian Birr', symbol: 'Birr' },
            'HKD': { name: 'Hong Kong Dollar', symbol: '$' },
            'HRK': { name: 'Croatian Kuna', symbol: 'kn' },
            'HUF': { name: 'Hungarian Forint', symbol: 'Ft' },
            'IDR': { name: 'Indonesian Rupiah', symbol: 'Rp' },
            'INR': { name: 'Indian Rupee', symbol: '₹' },
            'IRR': { name: 'Iranian Rial', symbol: 'Rial' },
            'ISK': { name: 'Icelandic Krona', symbol: 'kr' },
            'JMD': { name: 'Jamaican Dollar', symbol: '$' },
            'JPY': { name: 'Japanese Yen', symbol: '¥' },
            'KRW': { name: 'South Korean Won', symbol: '₩' },
            'LKR': { name: 'Sri Lankan Rupee', symbol: 'Rs' },
            'LTL': { name: 'Lithuanian Litas', symbol: 'Lt' },
            'MNT': { name: 'Mongolian Tugrik', symbol: '₮' },
            'MVR': { name: 'Maldivian Rufiyaa', symbol: 'Rf' },
            'MXN': { name: 'Mexican Peso', symbol: '$' },
            'MYR': { name: 'Malaysian Ringgit', symbol: 'RM' },
            'NOK': { name: 'Norwegian Krone', symbol: 'kr' },
            'NZD': { name: 'New Zealand Dollar', symbol: '$' },
            'PAB': { name: 'Panamanian Balboa', symbol: 'B/.' },
            'PEN': { name: 'Peruvian Nuevo Sol', symbol: 'S/.' },
            'PHP': { name: 'Philippine Peso', symbol: '₱' },
            'PKR': { name: 'Pakistani Rupee', symbol: 'Rs' },
            'PLN': { name: 'Polish Zloty', symbol: 'zł' },
            'RON': { name: 'Romanian Leu', symbol: 'RON' },
            'RSD': { name: 'Serbian Dinar', symbol: 'din' },
            'RUB': { name: 'Russian Ruble', symbol: '₽' },
            'SAR': { name: 'Saudi Riyal', symbol: 'Rial' },
            'SEK': { name: 'Swedish Krona', symbol: 'kr' },
            'SGD': { name: 'Singapore Dollar', symbol: '$' },
            'THB': { name: 'Thai Baht', symbol: '฿' },
            'TRY': { name: 'Turkish Lira', symbol: '₺' },
            'TWD': { name: 'New Taiwan Dollar', symbol: 'NT$' },
            'TZS': { name: 'Tanzanian Shilling', symbol: 'TSh' },
            'UAH': { name: 'Ukrainian Hryvnia', symbol: 'грн.' },
            'USD': { name: 'US Dollar', symbol: '$' },
            'UYU': { name: 'Uruguayan Peso', symbol: '$' },
            'VEF': { name: 'Venezuela Bolivar Fuerte', symbol: 'Bs' },
            'VND': { name: 'Vietnamese Dong', symbol: '₫' },
            'YER': { name: 'Yemeni Rial', symbol: 'Rial' },
            'ZAR': { name: 'South African Rand', symbol: 'R' },
        };

        var currency = currencies[countryCode];

        if (!currency) {
            currency = currencies[''];
        }

        return currency.symbol;
    }

    cleanFieldName(field: any) {
        return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, 2).join(' (') : field.label)
            .replace(' [collection]', '');
    }

    getData(
        connector: string,
        connectorApiType: string,
        organizationId: string,
        accountId: string,
        config: any,
        fields: string[],
        filters: ReportFilter,
        dateRange: DateRange,
        options: ReportOptions,
        tokenOverride: string) {

        let optionsBasic = {
            orderBy: options.orderBy,
            descending: options.descending,
            limit: options.limit
        };

        // Simplify filters
        let filtersSimple = this.getFiltersSimplified(filters);
        console.log('Filters simple:', filtersSimple);

        let url = 'connectors-' + connectorApiType.replace('_', '-') + '-report';
        url += '?organizationId=' + organizationId;
        url += '&accountId=' + encodeURIComponent(accountId);
        url += '&options=' + encodeURIComponent(JSON.stringify(optionsBasic));
        url += '&start=' + encodeURIComponent(String(dateRange.start)) + '&end=' + encodeURIComponent(String(dateRange.end));
        url += '&fields=' + fields.join(',');
        url += '&aggregate';

        const body = { config: config, filters: filtersSimple };
        return this.makeRequest(url, tokenOverride, 'post', body);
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
                        type: c.field.type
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
                    type: f.field.type
                };
            });
        }
        
        return filtersSimple;
    }

    async addReportData(
        reportId: string, sheetName: string, cellName: string, isAddHeader: boolean,
        connector: string, connectorApiType: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions,
        tokenOverride: string, spreadsheetId: string) {

        const isDebug = true; // PRODUCTION: Set to false
        const isDebugDetail = false; // PRODUCTION: Set to false

        const reportName = sheetName + ':' + cellName;
        let message = ''; // Non-error message
        let response;
        let sheet;
        let cell;

        try {
            const spreadsheet = getSpreadsheet(spreadsheetId);
            const timezoneName = spreadsheet.getSpreadsheetTimeZone();
            const locale = this.getLocale(spreadsheet);
            //console.log('Sheets: ' + 'Locale and timezone:', locale, timezoneName);

            // Validate sheetName and cellName
            sheet = spreadsheet.getSheetByName(sheetName);
            if (!sheet) {
                let errorInfo = {
                    isError: true,
                    message: 'Sheet does not exist: "' + sheetName + '"',
                    reportId: reportId,
                    reportName: reportName
                };
                return errorInfo;
            }

            try {
                cell = spreadsheet.getRange(cellName);
            } catch (e) {
                let errorInfo = {
                    isError: true,
                    message: 'Cell does not exist: "' + cellName + '"',
                    reportId: reportId,
                    reportName: reportName
                };
                return errorInfo;
            }

            // Get report data
            if (isDebug) {
                console.log('Sheets: ' + 'Report get data:', spreadsheetId, reportId, new Date().toISOString());
            }
            response = this.getData(connector, connectorApiType, organizationId, accountId, config, fields, filters, dateRange, options, tokenOverride);

            // Handle error
            if (response == undefined) {
                let errorInfo = {
                    isError: true,
                    message: 'No response',
                    reportId: reportId,
                    reportName: reportName
                };
                return errorInfo;
            }
            else if (response.isError) {
                let errorInfo = {
                    ...response,
                    reportId: reportId,
                    reportName: reportName
                };
                return errorInfo;
            }

            if (isDebug) {
                console.log('Sheets: ' + 'Report response received:', spreadsheetId, reportId, response.data.length, new Date().toISOString());
            }
            if (isDebugDetail) {
                console.log('Sheets: ' + 'Report response schema:', spreadsheetId, response.schema);
                console.log('Sheets: ' + 'Report response data sample:', spreadsheetId, response.data.slice(0, 20));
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

                if (isDebugDetail) {
                    console.log('Sheets: ' + 'Data original:', spreadsheetId, data.slice(0,20));
                    console.log('Sheets: ' + 'Data reformatted:', spreadsheetId, dataObjects.slice(0,20));
                }

                data = dataObjects;
            }
            
            // Sort fields, dimensions first then metrics in the order selected by the user
            schema = schema.sort((f1: any, f2: any) => {
                const f1_type = f1.semantics ? f1.semantics.conceptType : 'METRIC';
                const f2_type = f2.semantics ? f2.semantics.conceptType : 'METRIC';

                if (f1_type == 'DIMENSION' && f2_type == 'METRIC') {
                    return -1;
                }

                if (f2_type == 'DIMENSION' && f1_type == 'METRIC') {
                    return 1;
                }

                return fields.indexOf(f1.name) > fields.indexOf(f2.name) ? 1 : -1;
            });

            // Fill in gaps in the data (if possible)
            let showAllTimeWasApplied = false;
            if (options.showAllTimeValues) {
                if (isDebug) {
                    console.log('Sheets: ' + 'Report fill date gaps:', spreadsheetId, reportId, new Date().toISOString());
                }
                const results = this.addReportDataGaps(schema, data, options, dateRange, timezoneName);
                message = results.message;

                if (message !== '') {
                    // Suppress non-error messages
                    message = '';
                } else if (message === '') {
                    showAllTimeWasApplied = true;
                    data = results.dataAmended;

                    // Truncate data to report limit
                    data = data.slice(0, options.limit);
                }
            }

            // Format dates
            if (isDebug) {
                console.log('Sheets: ' + 'Report format dates:', spreadsheetId, reportId, new Date().toISOString());
            }
            schema.forEach((f: any) => {
                if (f.semantics && f.semantics.semanticGroup === 'DATETIME') {
                    let index = 0;
                    for (const datum of data) {
                        if (f.name in datum) {
                            if (isDebugDetail && index === 0) {
                                console.log('Sheets: ' + 'DATETIME field senamtics:', f, datum[f.name]);
                            }

                            if (f.semantics.semanticType.indexOf('YEAR_MONTH_DAY') === -1) {
                                let dateFormatted = datum[f.name];

                                if (options.showReadableDates) {
                                    switch (f.semantics.semanticType) {
                                        case 'YEAR_QUARTER': if (dateFormatted.length == 5) { dateFormatted = 'Q' + dateFormatted.substr(4, 1) + ', ' + dateFormatted.substr(0, 4); } break; // '20213' => 'Q3, 2021'
                                        case 'YEAR_MONTH': if (dateFormatted.length == 6) { dateFormatted = this.getMonthName(Number(dateFormatted.substr(4, 2)) - 1, locale, false) + ' ' + dateFormatted.substr(0, 4); } break; // '202107' => 'Jul 2021'
                                        case 'YEAR_WEEK': dateFormatted = dateFormatted.toString(); if (dateFormatted.length == 6) { dateFormatted = dateFormatted.substr(0, 4) + ' Week ' + dateFormatted.substr(4, 2); } break; // '202128' => '2021 Week 28'
                                        case 'YEAR': if (dateFormatted.length == 4) { dateFormatted = dateFormatted.substr(0, 4); } break; // '2021' => '2021'
                                        case 'QUARTER': dateFormatted = 'Q' + dateFormatted; break; // '3' => 'Q3'
                                        case 'WEEK': dateFormatted = 'Week ' + dateFormatted; break; // '28' => 'Week 28'
                                        case 'MONTH': if (dateFormatted.length == 2) { dateFormatted = this.getMonthName(Number(dateFormatted.substr(0, 2)) - 1, locale, true); } break; // '07' => 'July'
                                        case 'MONTH_DAY': if (dateFormatted.length == 4) { dateFormatted = this.getMonthName(Number(dateFormatted.substr(0, 2)) - 1, locale, false) + ' ' + dateFormatted.substr(2, 2); } break; // '0717' => 'Jul 17'
                                        case 'DAY': dateFormatted = dateFormatted; break; // '17' => '17'
                                        case 'DAY_OF_WEEK': dateFormatted = this.getDayOfWeekName(Number(dateFormatted), locale); break; // '6' => 'Saturday'
                                    }
                                }

                                datum[f.name] = dateFormatted;
                            } else {
                                // Convert string to date (if the value was not already been converted to a date when filling in gaps)
                                if (!showAllTimeWasApplied) {
                                    // Create a date in the timzeone of the spreadsheet
                                    if (isDebugTimezone && index == 0) { console.log('Sheets: ' + 'Report date (adjust):', spreadsheetId, datum[f.name]); }
                                    if (datum[f.name] === null) { // Catch bug
                                        // console.log('Sheets: ' + 'Report date was null:', f.name, datum);
                                    } else {
                                        const dateString = getProperDateString(datum[f.name]);
                                        datum[f.name] = moment.tz(dateString, timezoneName).toDate();
                                    }
                                    if (isDebugTimezone && index == 0) { console.log('Sheets: ' + 'Report date (adjusted):', spreadsheetId, datum[f.name]); }
                                }
                            }
                        }

                        index++;
                    }
                }
            });

            // Handle null values in numeric fields
            schema.forEach((f: any) => {
                if (f.semantics && (f.semantics.semanticType === 'NUMBER' || f.semantics.semanticGroup === 'NUMERIC' || f.semantics.semanticGroup === 'CURRENCY')) {
                    for (const datum of data) {
                        if (f.name in datum) {
                            datum[f.name] = Number(datum[f.name]);
                        }
                    }
                }
            });

            // Add data to sheet
            this.setTable(data, schema, fieldNames, sheet, cell, dateRange, options, reportId, isDebug);
            if (isDebug) {
                console.log('Sheets: ' + 'Report set data done:', spreadsheetId, reportId, new Date().toISOString());
            }
        } catch (e) {
            console.log('Sheets: ' + 'Exception in addReportData():', spreadsheetId, e);
            dbLog(organizationId, 'addReportData', e.name, e.message);

            let errorInfo = {
                isError: true,
                message: e.message,
                reportId: reportId,
                reportName: reportName
            };
            return errorInfo;
        }

        // Return response for success
        let responseInfo = {
            isError: false,
            message: message,
            reportId: reportId,
            reportName: reportName,
            executionId: response.executionId ? response.executionId : ''
        };

        return responseInfo;
    }

    addReportDataGaps(schema: any, data: any, options: any, dateRange: any, timezoneName: string): any {
        const dataAmended: any = [];
        let fieldNameDate = ''
        let timeGranularity = '';
        let isDebugShowAllTime = false; // PRODUCTION: Set to false
        let message = '';

        // Remove some data for testing
        if (isDebugShowAllTime && false) {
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

        let dateUnique: StringHash = {};
        let dateIsDuplicate = false;

        if (fieldNameDate !== '') {
            for (let i = 0; i < data.length; i++) {
                const datum = data[i];

                if (dateUnique[datum[fieldNameDate]]) {
                    dateIsDuplicate = true;
                    message = 'Option "Show All Time" was not applied because multiple rows contain the same date.';
                    // console.log('Sheets: ' + 'Show All Time warning for data:', data);
                    console.log('Sheets: ' + 'Show All Time warning for duplicate dates:', fieldNameDate, dateUnique);
                    break;
                }
                else {
                    dateUnique[datum[fieldNameDate]] = true;
                }
            }
        }

        // If a date field was found, step through its values identifying and filling in gaps

        if (fieldNameDate !== '' && !dateIsDuplicate) {
            // Get expected start and end dates

            let dateRangeStart = moment.tz((dateRange.start as string) + 'T00:00:00', timezoneName).toDate();
            let dateRangeEnd = moment.tz((dateRange.end as string) + 'T00:00:00', timezoneName).toDate();

            if (timeGranularity === 'YEAR_MONTH') {
                // Adjust date range to use the 1st day of each month

                dateRangeStart.setDate(1);
                dateRangeEnd.setDate(1);
            }
      
            // Move the end date one tick beyond the desired end date

            //dateRangeEnd = dateAdvance(dateRangeEnd, timeGranularity);
            dateRangeEnd = dateAdvanceTimezone(dateRangeEnd, timeGranularity, timezoneName);

            // Step through data

            let dateExpected = new Date(dateRangeStart.getTime());
            if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amending data for date range:', fieldNameDate, timeGranularity, dateRangeStart, dateRangeEnd, dateExpected); }
 
            let j = 0, jMax = 10000; // Failsafe to prevent infinite loop
            let i = 0;

            if (options.descending) {
                i = data.length - 1;
            }

            while ((options.descending && i >= 0) || (!options.descending && i < data.length)) {
                const datum = data[i];
                if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amending. Data date:', datum[fieldNameDate]); }
    
                // Handle null date
                if (datum[fieldNameDate] === null) {
                    console.log('Sheets: ' + 'Amending. Data date is null. Skipping.');
                    (options.descending) ? i-- : i++;
                    continue;
                }

                let date;
                if (timeGranularity === 'YEAR_MONTH_DAY') {
                    date = moment.tz(getProperDateString(datum[fieldNameDate]), timezoneName).toDate();
                } else if (timeGranularity === 'YEAR_MONTH') { // '202109' using months 1-12
                    const year = datum[fieldNameDate].substr(0, 4);
                    const month = datum[fieldNameDate].substr(4, 2);
                    date = new Date(year, month - 1, 1);

                    const dateString = getStringFromDate(date) + 'T00:00:00';
                    date = moment.tz(dateString, timezoneName).toDate();
                }

                // Fill in gap

                if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amended data (compare):', dateExpected, date, dateExpected.toISOString().substr(0,10), date.toISOString().substr(0,10)); }
                while (!dateIsEqual(dateExpected, date, timeGranularity) && dateExpected <= dateRangeEnd) {
                    const datumNew: any = {};

                    for (const f of schema) {
                        switch (f.semantics.conceptType) {
                            case 'METRIC':
                                datumNew[f.name] = 0;
                                break;

                            case 'DIMENSION':
                                switch (f.semantics.semanticType.split('_')[0]) {
                                    case 'NUMBER': datumNew[f.name] = 0; break;
                                    case 'PERCENT': datumNew[f.name] = 0; break;
                                    case 'CURRENCY': datumNew[f.name] = 0; break;
                                    case 'TEXT': datumNew[f.name] = ''; break;
                                }
                                break;
                        }
                    }

                    const dateGap = dateExpected;

                    if (timeGranularity === 'YEAR_MONTH_DAY') {
                        datumNew[fieldNameDate] = dateGap;
                    } else if (timeGranularity === 'YEAR_MONTH') {
                        const month = (dateGap.getMonth() + 1).toString();
                        datumNew[fieldNameDate] = dateGap.getFullYear().toString() + (month.length === 2 ? month : '0' + month);
                    }

                    (options.descending) ? dataAmended.unshift(datumNew) : dataAmended.push(datumNew);
                    if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amended data (gap):', dateExpected, datumNew); }

                    //dateExpected = dateAdvance(dateExpected, timeGranularity);
                    dateExpected = dateAdvanceTimezone(dateExpected, timeGranularity, timezoneName);

                    j++; if (j > jMax) { break; }
                }

                // Now add the current row of data, then advance date unless at end of date range

                if (timeGranularity === 'YEAR_MONTH_DAY') {
                    datum[fieldNameDate] = moment.tz(getProperDateString(datum[fieldNameDate]), timezoneName).toDate(); // Convert to date for consistency with added rows
                }

                (options.descending) ? dataAmended.unshift(datum) : dataAmended.push(datum);
                if (isDebugShowAllTime) { console.log('Sheets: ' + 'Existing data:', dateExpected, datum, datum[fieldNameDate] instanceof Date); }
                //if (isDebugShowAllTime) { console.log('Sheets: ' + 'Compare current date to end date:', dateExpected, dateRangeEnd); }
                
                if (!dateIsEqual(dateExpected, dateRangeEnd, timeGranularity)) {
                    //dateExpected = dateAdvance(dateExpected, timeGranularity);
                    dateExpected = dateAdvanceTimezone(dateExpected, timeGranularity, timezoneName);
                    if (isDebugShowAllTime) { console.log('Sheets: ' + 'Expected date advanced to:', dateExpected); }
                }

                // Next data

                (options.descending) ? i-- : i++;
            }

            // Add data at end if necessary

            if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amended data (compare end):', dateExpected, dateRangeEnd); }
            while (!dateIsEqual(dateExpected, dateRangeEnd, timeGranularity) && dateExpected <= dateRangeEnd) {
                const datumNew: any = {};

                for (const f of schema) {
                    switch (f.semantics.conceptType) {
                        case 'METRIC':
                            datumNew[f.name] = 0;
                            break;

                        case 'DIMENSION':
                            switch (f.semantics.semanticType.split('_')[0]) {
                                case 'NUMBER': datumNew[f.name] = 0; break;
                                case 'PERCENT': datumNew[f.name] = 0; break;
                                case 'CURRENCY': datumNew[f.name] = 0; break;
                                case 'TEXT': datumNew[f.name] = ''; break;
                            }
                            break;
                    }
                }

                const dateEnd = dateExpected;
   
                if (timeGranularity === 'YEAR_MONTH_DAY') {
                    datumNew[fieldNameDate] = dateEnd;
                } else if (timeGranularity === 'YEAR_MONTH') {
                    const month = (dateEnd.getMonth() + 1).toString();
                    datumNew[fieldNameDate] = dateEnd.getFullYear().toString() + (month.length === 2 ? month : '0' + month);
                }

                (options.descending) ? dataAmended.unshift(datumNew) : dataAmended.push(datumNew);
                if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amended data (end):', dateExpected, datumNew); }

                //dateExpected = dateAdvance(dateExpected, timeGranularity);
                dateExpected = dateAdvanceTimezone(dateExpected, timeGranularity, timezoneName);

                j++; if (j > jMax) { break; }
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

        if (isDebugShowAllTime) { console.log('Sheets: ' + 'Amended data (final):', data.slice(0,20)); }

        return { message, dataAmended };
    }

    getLocale(spreadsheet: GoogleAppsScript.Spreadsheet.Spreadsheet): string {
        return spreadsheet.getSpreadsheetLocale().replace('_', '-');
    }

    getDayOfWeekName(dayOfWeek: number, locale: string) {
        const date = new Date();
        var resultDate = new Date(date.getTime());
        resultDate.setDate(date.getDate() + (7 + dayOfWeek - date.getDay()) % 7);
        return resultDate.toLocaleDateString(locale, { weekday: 'long' });
    }

    getMonthName(monthNumber: number, locale: string, isLong: boolean) {
        const date = new Date(2021, monthNumber, 1);
        return isLong ? date.toLocaleDateString(locale, { month: 'long' }) : date.toLocaleDateString(locale, { month: 'short' });
    }

    updateSpreadsheetUsage(organizationId: string) {
        const url = this.backend + 'http-organizations/' + organizationId + '/spreadsheet';
        const tokenAuth = this.getOAuthService().getAccessToken();

        try {
            const response = UrlFetchApp.fetch(url, {
                method: 'post',
                headers: { Authorization: 'Bearer ' + tokenAuth },
                contentType: 'application/json',
                payload: '{}',
                muteHttpExceptions: true
            });
        } catch (e) {
            console.log('Sheets: ' + 'Exception in updateSpreadsheetUsage():', e);
            dbLog(organizationId, 'updateSpreadsheetUsage', e.name, e.message);
        }
    }

    bugReport(endpoint: string, token: string, ticketData: any) {
        // Create a ticket in Zoho Desk, and PMA support as viewer of Spreadsheet

        const bugEmail = 'support@powermyanalytics.com';
        const url = this.backend + endpoint;
        const tokenAuth = this.getOAuthService().getAccessToken(); // Param token is not used in Sheets version of this method

        let json;
        try {
            const response = UrlFetchApp.fetch(url, {
                method: 'post',
                headers: { Authorization: 'Bearer ' + tokenAuth },
                contentType: 'application/json',
                payload: JSON.stringify(ticketData),
                muteHttpExceptions: true
            });

            json = JSON.parse(response.getContentText());
        } catch (e) {
            console.log('Sheets: ' + 'Exception in bugReport():', e);
            dbLog('', 'bugReport', e.name, e.message);
            return {};
        }

        // Add PMA support as viewer of Spreadsheet

        SpreadsheetApp.getActiveSpreadsheet().addViewers([bugEmail]);

        return json;
    }

    getDocumentUrl() {
        return SpreadsheetApp.getActiveSpreadsheet().getUrl();
    }

    getUserEmail() {
        return Session.getActiveUser().getEmail();
    }

    getSpreadsheetTimeZone(): Promise<string> {
        const spreadsheet = getSpreadsheet('');
        //console.log('Sheets: getSpreadsheetTimeZone', spreadsheet.getSpreadsheetTimeZone());
        return spreadsheet.getSpreadsheetTimeZone();
    }

    getAccessToken() {
        return this.getOAuthService().getAccessToken();
    }

    async getSheetsIntegration(organizationId: string) {
        const endpoint = 'http-organizations/' + organizationId + '/integration/sheets';
        const url = this.backend + endpoint;
        const tokenAuth = this.getOAuthService().getAccessToken();

        let json = 'No integration';

        try {
            const response = UrlFetchApp.fetch(url, {
                method: 'get',
                headers: { Authorization: 'Bearer ' + tokenAuth },
                muteHttpExceptions: true
            });

            const responseCode = response.status;
            if (responseCode == 400) {
                return json;
            }

            json = JSON.parse(response.getContentText());
        } catch (e) {
            console.log('Sheets: ' + 'Exception in getSheetsIntegration():', e);
            dbLog(organizationId, 'getSheetsIntegration', e.name, e.message);
        }

        return json;
    }
}


const api = new API();

// Auth
function authCallback(request: object) {
    return api.authCallback(request);
}

function get3PAuthorizationUrls() {
    return api.get3PAuthorizationUrls();
}

// Utility function to list all available connectors
function getConnectors(tokenOverride: string) {
    return api.makeRequest('http-connectors', tokenOverride, 'get');
}

// Utility function to list all user's organizations
function getOrganizations(tokenOverride: string) {
    return api.makeRequest('http-organizations', tokenOverride, 'get');
}

// Utility function to list all user's organization accounts
function getOrganizationAccounts(organizationId: string, connector: string, tokenOverride: string) {
    return api.makeRequest(`http-organizations/${organizationId}/accounts/${connector}`, tokenOverride, 'get');
}

// Utility function to get config for a connector
function getConfig(connector: string, connectorApiType: string, organizationId: string, accountId: string, tokenOverride: string) {
    let url = 'connectors-' + connectorApiType.replace('_', '-') + '-config';
    url += '?organizationId=' + organizationId;
    url += '&accountId=' + encodeURIComponent(accountId);

    return api.makeRequest(url, tokenOverride, 'get')
}

// Utility function to get schema for a connector given a config
function getSchema(connector: string, connectorApiType: string, organizationId: string, accountId: string, config: any, tokenOverride: string) {
    let url = 'connectors-' + connectorApiType.replace('_', '-') + '-schema';
    url += '?organizationId=' + organizationId;
    url += '&accountId=' + encodeURIComponent(accountId);
    url += '&lang=' + SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetLocale();

    const configPost = { config: config };
    return api.makeRequest(url, tokenOverride, 'post', configPost);
}

// Utility function to get report data
function getData(
    connector: string, connectorApiType: string, organizationId: string, accountId: string,
    config: any, fields: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, tokenOverride: string) {

    return api.getData(connector, connectorApiType, organizationId, accountId, config, fields, filters, dateRange, options, tokenOverride);
}

function addReportData(
    reportId: string, sheetName: string, cellName: string, isAddHeader: boolean,
    connector: string, connectorApiType: string, organizationId: string, accountId: string,
    config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions,
    tokenOverride: string, spreadsheetId: string) {

    return api.addReportData(
        reportId, sheetName, cellName, isAddHeader,
        connector, connectorApiType, organizationId, accountId,
        config, fields, fieldNames, filters, dateRange, options,
        tokenOverride, spreadsheetId);
}

// Bug report

function bugReport(endpoint: string, token: string, ticketData: any) {
    return api.bugReport(endpoint, token, ticketData);
}

// Spreadsheet usage for scheduled refresh

function updateSpreadsheetUsage(organizationId: string) {
    return api.updateSpreadsheetUsage(organizationId);
}

// Filters

function getFilters(tokenOverride: string) {
    return api.makeRequest('http-sheets/filters', tokenOverride, 'get');
}

// Helpers

function getDocumentUrl() {
    return api.getDocumentUrl();
}

function getUserEmail() {
    return api.getUserEmail();
}

function getSpreadsheetTimeZone() {
    return api.getSpreadsheetTimeZone();
}

function getAccessToken() {
    return api.getAccessToken();
}

function isAdminUser() {
    return api.isAdminUser();
}

function getAppsScriptVersion() {
    return '173'; // PRODUCTION: Change to the next deployed version of apps script
}