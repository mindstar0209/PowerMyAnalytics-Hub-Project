import {ReportFilterConditionEdit, ReportFilterConditionGroup, ReportFilter} from "./Filter";

interface Dictionary<T = any> {
    [index: string]: T;
}

const REPORTS_SHEET = 'PMA Configuration';

const CONFIG_TITLES = [
    'ID', 'Name',
    'Sheet', 'Cell',
    'Connector ID', 'Organization ID', 'Account ID',
    'Configuration', 'Fields', 'Field Names', 'Filters',
    'Start Date', 'End Date', 'Date Range Name', 'Include Today',
    'Order By', 'Descending', 'Limit', 'Show Header', 'Show Header Columns', 'Show All Time', 'Show No Data', 'Show Grid Lines', 'Show Readable Dates',
    'Friendly', 'Execution ID', 'Error', 'Template ID'];

const isDebugTimezone = false; // PRODUCTION: Set to false

// Report interfaces

interface Report {
    'ID': string;
    'Name': string;
    'Sheet': string;
    'Cell': string;
    'Connector ID': string;
    'Organization ID': string;
    'Account ID': string;
    'Configuration': any;
    'Fields': string[];
    'Field Names': string[];
    'Filters': any;
    'Start Date': string;
    'End Date': string;
    'Date Range Name': string;
    'Include Today': boolean;
    'Order By': string;
    'Descending': boolean;
    'Limit': number;
    'Show Header': boolean;
    'Show Header Columns': boolean;
    'Show All Time': boolean;
    'Show No Data': boolean;
    'Show Grid Lines': boolean;
    'Show Readable Dates': boolean;
    'Friendly': string;
    'Execution ID': string;
    'Error': string;
    'Template ID': string;
}

// Reports management class

class Reports {
    rowsInstructions = [
        ['Power My Analytics Reports'],
        [''],
        ['All of the Power My Analytics reports are defined here, each in its own row.'],
        ["In general it is recommended to use the sidebar to create and edit reports. However, you can edit the following parameters of a report directly in this sheet."],
        ["Do NOT change the parameters 'Connector ID', 'Organization ID', 'Configuration', or 'Filters' fields since these have special formatting."],
        [''],
        ["1. The report 'Name'."],
        ["2. The report location, as 'Sheet' and 'Cell'.  The cell should be formatted simply like 'A1'."],
        ["3. The report 'Account ID' (if you know the correct account IDs for the specfic connector platform)."],
        ["4. The report 'Start Date' and 'End Date'.  Changing these dates will only take effect if you are NOT using one of the predfined date ranges which updates automatically."],
        ["5. The report 'Fields'. Because the field names are NOT the same as the more friendly field labels, the field names should only be copied from another report which was defined using the sidebar."],
        ["6. The report options which have 'TRUE' or 'FALSE' values."],
        [''],
        ['You can also add new reports and remove existing reports.'],
        [''],
        ["1. To add a new report, copy and paste an existing report row, and modify the location of the new report so that it does not overlap any existing reports."],
        ["    Provide the name of an existing sheet for the new report in the 'Sheet' column, and provide the cell for the new report in the 'Cell' column.  You can leave the report 'ID' as is. A unique 'ID' for the report will be generated automatically."],
        [''],
        ["2. To delete a report, simply delete the report row."],
        [''],
        ["AFTER editing this sheet, click outside of the report rows. Then refresh the report list in the sidebar by clicking the button with 3 dots, and choosing 'Update Report List' from the menu."],
        ['Do NOT delete or rename this sheet. You CAN hide this sheet.'],
        ['Do NOT delete or modify the report column headers on this sheet.'],
        ['']
    ];

    getReportsSheet(spreadsheetId: string = '') {
        // Get report sheet, create one if doesn't exist

        const spreadsheet = getSpreadsheet(spreadsheetId);
        let sheet = spreadsheet.getSheetByName(REPORTS_SHEET);

        if (!sheet) {
            const currentSheet = spreadsheet.getActiveSheet();
            sheet = spreadsheet.insertSheet(REPORTS_SHEET, 0);
            spreadsheet.setActiveSheet(currentSheet);
        }

        // Protect PMA config sheet
        // NOTE: Do not do this because it only prevents others (not the owner) from editing the sheet
        //this.protectConfigSheet(sheet);

        return sheet;
    }

    protectConfigSheet(sheet: GoogleAppsScript.Spreadsheet.Sheet) {
        // Remove all sheet protections in the spreadsheet

        var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);

        for (var i = 0; i < protections.length; i++) {
            var protection = protections[i];
            console.log('Sheets: ' + 'Protection to remove:', protection.getDescription());
            protection.remove();
        }

        // Protect the entire sheet

        var protection = sheet.protect().setDescription('Protected PMA config sheet');
        //var me = Session.getEffectiveUser();
        //protection.addEditor(me);
        protection.removeEditors(protection.getEditors());
        protection.addEditor('brian.diloreto@powermyanalytics.com');

        // Check protections

        var protections = sheet.getProtections(SpreadsheetApp.ProtectionType.SHEET);

        for (var i = 0; i < protections.length; i++) {
            var protection = protections[i];
            console.log('Sheets: ' + 'Protection:', protection.getDescription());
        }

        // Protect a specific range

        //var protection = sheet.getRange('A:Z').protect();
        //protection.setDescription('Protected for use by PMA');
        //protection.removeEditors(protection.getEditors());
    }

    getReports(spreadsheetId: string = '', isAdjustTimezone: boolean = false): Report[] {
        // Get a list of reports in the PMA config sheet
        // NOTE: This method may re-write the PMA config sheet if the spreadsheet does not contain all of the configuration columns

        let reports: Report[] = [];
        let isUpdateColumnsRequired = '';
        let isUpdateAddInstructions = false;

        // Ensure the PMA config sheet exists

        const sheet = this.getReportsSheet(spreadsheetId);
        const spreadsheet = getSpreadsheet(spreadsheetId);
        const timezoneName = spreadsheet.getSpreadsheetTimeZone();

        // First get column headers and header row index (row indecies are 1-based)

        const columnIndexMax = 30; // 25th column (A25) is used for last refresh date
        let rowIndexHeaders = 0;
        let columnHeaders: any[] = [];

        for (let i = 1; i < 100; i++) {
            let range: any[] = [];
            range = sheet.getRange(i, 1, 1, columnIndexMax).getValues()[0];

            if (range[0] === 'ID') {
                rowIndexHeaders = i;
                columnHeaders = range;
                break;
            }
        }

        // Check if I need to move report rows after instructions

        if (rowIndexHeaders != this.rowsInstructions.length + 1) {
            console.log('Sheets: ' + 'Need to move report rows after instructions', rowIndexHeaders);
            isUpdateAddInstructions = true;
        }

        // Get reports one line at a time

        for (let i = rowIndexHeaders + 1; i > 0; i++) {
            let range: any[] = [];
            range = sheet.getRange(i, 1, 1, columnIndexMax).getValues()[0];

            // Break if the first cell of a report row is blank

            if (range[0] === '') {
                break;
            }

            // Build the report object

            const obj: any = {};
            columnHeaders.forEach((t, j) => {
                if (t !== '') {
                    obj[t] = range[j];
                }
            });

            // Ensure newer report properties are set

            if (obj['Name'] == undefined) {
                obj['Name'] = 'Unnamed';
                isUpdateColumnsRequired = 'Name';
            }

            if (obj['Name'] instanceof Date) { // Handle people using dates/times as a report name
                obj['Name'] = obj['Name'].toISOString().substr(0,10);
            }

            if (obj['Include Today'] == undefined) {
                obj['Include Today'] = 'FALSE';
                isUpdateColumnsRequired = 'Include Today';
            }

            if (obj['Date Range Name'] == undefined || obj['Date Range Name'] == 'None') {
                obj['Date Range Name'] = 'Custom';
                isUpdateColumnsRequired = 'Date Range Name';
            }

            if (obj['Show Header'] == undefined) {
                obj['Show Header'] = 'TRUE';
                isUpdateColumnsRequired = 'Show Header';
            }

            if (obj['Show Header Columns'] == undefined) {
                obj['Show Header Columns'] = 'TRUE';
                isUpdateColumnsRequired = 'Show Header';
            }

            if (obj['Show All Time'] == undefined) {
                obj['Show All Time'] = 'FALSE';
                isUpdateColumnsRequired = 'Show All Time';
            }

            if (obj['Show No Data'] == undefined) {
                obj['Show No Data'] = 'TRUE';
                isUpdateColumnsRequired = 'Show No Data';
            }

            if (obj['Show Grid Lines'] == undefined) {
                obj['Show Grid Lines'] = 'TRUE';
                isUpdateColumnsRequired = 'Show Grid Lines';
            }

            if (obj['Show Readable Dates'] == undefined) {
                obj['Show Readable Dates'] = 'TRUE';
                isUpdateColumnsRequired = 'Show Readable Dates';
            }

            if (obj['Friendly'] == undefined) {
                obj['Friendly'] = '{}';
                isUpdateColumnsRequired = 'Friendly';
            }

            if (obj['Field Names'] == undefined) {
                obj['Field Names'] = ' '; // Space intended
                isUpdateColumnsRequired = 'Field Names';
            }

            if (obj['Filters'] == undefined) {
                obj['Filters'] = '{}';
                isUpdateColumnsRequired = 'Filters';
            }

            if (obj['Execution ID'] == undefined) {
                obj['Execution ID'] = ' '; // Space intended 
                isUpdateColumnsRequired = 'Execution ID';
            }

            if (obj['Error'] == undefined) {
                obj['Error'] = ' '; // Space intended 
                isUpdateColumnsRequired = 'Error';
            }

            if (obj['Template ID'] == undefined) {
                obj['Template ID'] = ' '; // Space intended
                isUpdateColumnsRequired = 'Template ID';
            }

            // Migrate from sheet number to sheet name

            if (!isNaN(obj['Sheet'])) {
                const sheetMigrate = getSheetById(obj['Sheet'], spreadsheetId);

                if (sheetMigrate !== undefined) {
                    const sheetName = sheetMigrate.getName();
                    console.log('Sheets: ' + 'Migrating from sheet number to sheet name', obj['Sheet'], sheetName);
                    obj['Sheet'] = sheetName;
                    isUpdateColumnsRequired = 'Sheet migration';
                }
            }

            // Convert dates.  If they are not valid replace them with today's date.

            if (!(obj['Start Date'] instanceof Date) || !(obj['End Date'] instanceof Date)) {
                console.log('Sheets: ' + 'PMA config invalid (dates):', obj['Start Date'], obj['End Date']);
                obj['Start Date'] = new Date();
                obj['End Date'] = new Date();
            }

            // Adjust the dates into the timezone of the spreadsheet

            if (isAdjustTimezone) {
                if (isDebugTimezone) { console.log('Sheets: ' + 'getReports() dates before adjustment:', timezoneName, obj['Start Date'], obj['End Date']); }
                obj['Start Date'] = adjustTimezoneMoment(obj['Start Date'], timezoneName);
                obj['End Date'] = adjustTimezoneMoment(obj['End Date'], timezoneName);
                if (isDebugTimezone) { console.log('Sheets: ' + 'getReports() dates after adjustment:', timezoneName, obj['Start Date'], obj['End Date']); }
            }

            // Convert other fields to proper data types

            obj['Limit'] = parseInt(obj['Limit']);
            if (isNaN(obj['Limit'])) {
                console.log('Sheets: ' + 'PMA config invalid (limit):', obj);
                obj['Limit'] = 100;
            }

            try {
                obj['Configuration'] = JSON.parse(obj['Configuration']);
            } catch (e) {
                console.log('Sheets: ' + 'PMA config invalid (configuration):', e, obj);
                obj['Configuration'] = {};
            }

            try {
                obj['Filters'] = JSON.parse(obj['Filters']);

                // Convert legacy filters to new format
                if (obj['Filters'].conditions) {
                    obj['Filters'] = this.migrateFilter(obj['Filters']);
                    isUpdateColumnsRequired = 'Filters';
                }
            } catch (e) {
                console.log('Sheets: ' + 'PMA config invalid (filters):', e, obj);
                obj['Filters'] = {};
            }

            try {
                obj['Start Date'] = formatDate(obj['Start Date']);
                obj['End Date'] = formatDate(obj['End Date']);

                obj['Fields'] = obj['Fields'].split(',');
                obj['Field Names'] = (obj['Field Names'] === '' || obj['Field Names'] === ' ') ? [] : obj['Field Names'].split(',');

                obj['Include Today'] = obj['Include Today'] === 'TRUE' || obj['Include Today'] === true;
                obj['Descending'] = obj['Descending'] === 'TRUE' || obj['Descending'] === true;
                obj['Show Header'] = obj['Show Header'] === 'TRUE' || obj['Show Header'] === true;
                obj['Show Header Columns'] = obj['Show Header Columns'] === 'TRUE' || obj['Show Header Columns'] === true;
                obj['Show All Time'] = obj['Show All Time'] === 'TRUE' || obj['Show All Time'] === true;
                obj['Show No Data'] = obj['Show No Data'] === 'TRUE' || obj['Show No Data'] === true;
                obj['Show Grid Lines'] = obj['Show Grid Lines'] === 'TRUE' || obj['Show Grid Lines'] === true;
                obj['Show Readable Dates'] = obj['Show Readable Dates'] === 'TRUE' || obj['Show Readable Dates'] === true;
            } catch (e) {
                console.log('Sheets: ' + 'PMA config invalid (other fields):', e, obj);
            }

            // Ensure report ID is unique

            const reportDuplicate = reports.find(r => r['ID'] === obj['ID']);
            if (reportDuplicate) {
                obj['ID'] = getGuidReportId();
                isUpdateColumnsRequired = 'ID Duplicate';
            }

            // Validate sheet and cell

            const messageInvalid = this.validateReportLocation(spreadsheetId, obj['Sheet'], obj['Cell']);
            if (messageInvalid === '') {
                // Clear error if it is an 'Invalid' error

                if (obj['Error'].match(/^Invalid:/)) {
                    obj['Error'] = ' '; // Space intended
                    //isUpdateColumnsRequired = 'Error: clear';
                }
            } else {
                obj['Error'] = 'Invalid: ' + messageInvalid;
                //isUpdateColumnsRequired = 'Error: invalid';
            }

            // Add report

            reports.push(obj as Report);
        }

        // Update config sheet to contain new columns if necessary

        if (isUpdateColumnsRequired !== '' || isUpdateAddInstructions) {
            console.log('Sheets: ' + 'Config sheet re-write:', isUpdateColumnsRequired, isUpdateAddInstructions ? 'add instructions' : '');
            this.setReports(reports, spreadsheetId);
        }

        return reports;
    }

    migrateFilter(filters: any): ReportFilter {
        // Convert legacy filter to new filter format
        const filterNew: ReportFilter = {
            conditionGroups: []
        } as ReportFilter;

        if (filters.behaviorAndOr === 'and' && filters.conditions.length > 0) {
            // Create a single condition group containing all of the legacy conditions
            const conditionsNew: ReportFilterConditionEdit[] = [];

            filters.conditions.forEach((c: any) => {
                conditionsNew.push({
                    conditionId: getGuid(),
                    field: c.field,
                    operator: c.operator,
                    value: c.value
                } as ReportFilterConditionEdit);
            });

            filterNew.conditionGroups.push({
                groupId: getGuid(),
                includeExclude: filters.behaviorIncludeExclude,
                conditionsEditing: conditionsNew
            } as ReportFilterConditionGroup);
        } else if (filters.behaviorAndOr === 'or') {
            // Create multiple condition groups, one for each of the legacy conditions
            filters.conditions.forEach((c: any) => {
                const conditionNew = {
                    conditionId: getGuid(),
                    field: c.field,
                    operator: c.operator,
                    value: c.value
                } as ReportFilterConditionEdit;

                filterNew.conditionGroups.push({
                    groupId: getGuid(),
                    includeExclude: filters.behaviorIncludeExclude,
                    conditionsEditing: [conditionNew]
                } as ReportFilterConditionGroup);
            });
        }

        return filterNew;
    }

    setReports(reports: Report[], spreadsheetId: string = '') {
        // Re-write all of the reports in the configuration sheet

        // Use locking to prevent concurrent writes to the spreadsheet in order to prevent issues with multiple users editing the sheet
        // When getDocumentLock() is "called outside of the context of a containing document" (e.g. when executed in the context of
        // an apps-script clock trigger for scheduled refresh), then locking is not available and the lock returned == null
        // Because I can't use locking in the context of scheduled refresh, there is a risk of editing/refreshing manually at the moment of scheduled refresh

        let lock = LockService.getDocumentLock();
        //console.log('Sheets: ' + 'Got lock object', lock, new Date().toISOString());

        if (lock !== null) {
            // Actually acquire the lock
            //console.log('Sheets: ' + 'Get lock', new Date().toISOString());
            lock.tryLock(5000);
        }

        if (lock !== null && !lock.hasLock()) {
            const message = 'Failed to get document lock and update the PMA configuration sheet';
            console.log('Sheets: ' + 'Exception in setReports():' + message);
            dbLog('', 'setReports', 'LockService', message);
            throw new Error(message);
        }

        if (lock !== null) {
            //console.log('Sheets: ' + 'Acquired lock', new Date().toISOString());
            //Utilities.sleep(10000); // Test the lock
        }

        // Clear the sheet

        const sheet = this.getReportsSheet(spreadsheetId);
        sheet.clear();

        // Freeze the first row. NOTE: The first row is no longer the column headers
        //sheet.setFrozenRows(1);

        // Set header row

        const theadRange = sheet.getRange(1 + this.rowsInstructions.length, 1, 1, CONFIG_TITLES.length);
        theadRange.setFontWeight("bold");
        theadRange.setValues([CONFIG_TITLES]);

        // Set report rows, converting report fields to strings 

        const rows = reports.map((o) => {
            return this.getReportRow(o);
        });

        if (rows.length > 0) {
            const tbodyRange = sheet.getRange(2 + this.rowsInstructions.length, 1, rows.length, CONFIG_TITLES.length);
            tbodyRange.setValues(rows);
        }

        // Set the instruction rows

        //console.log('Sheets: ' + 'Set instructions', this.rowsInstructions);
        const rangeInstructions = sheet.getRange(1, 1, this.rowsInstructions.length, 1);
        rangeInstructions.setValues(this.rowsInstructions);
        let rangeFormat = sheet.getRange(1, 1, 1, 1);
        rangeFormat.setFontWeight('bold').setFontSize(18);

        // Release document lock

        if (lock !== null && lock.hasLock()) {
            lock.releaseLock();
            //console.log('Sheets: ' + 'Released lock', new Date().toISOString());
        }
    }

    addReports(reportsToAdd: Report[]) {
        const reports: Report[] = this.getReports('', true); // CHANGED
        reportsToAdd.map(r => reports.push(r));
        this.setReports(reports);
    }

    addReport(
        id: string, name: string,
        sheet: string, cell: string,
        connector: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, friendly: string) {
        // Add a report

        //console.log('Sheets: ' + 'Adding report:', id, sheet, cell);

        const reports: Report[] = this.getReports('', true); // CHANGED

        reports.push({
            'ID': id,
            'Name': name,
            'Sheet': sheet,
            'Cell': cell,
            'Connector ID': connector,
            'Organization ID': organizationId,
            'Account ID': accountId,
            'Configuration': config,
            'Fields': fields,
            'Field Names': fieldNames,
            'Filters': filters,
            'Start Date': dateRange.start,
            'End Date': dateRange.end,
            'Date Range Name': dateRange.predefinedRangeName,
            'Include Today': dateRange.isIncludeToday,
            'Order By': options.orderBy,
            'Descending': options.descending,
            'Limit': options.limit,
            'Show Header': options.showHeader,
            'Show Header Columns': options.showHeaderColumns,
            'Show All Time': options.showAllTimeValues,
            'Show No Data': options.showNoData,
            'Show Grid Lines': options.showGridLines,
            'Show Readable Dates': options.showReadableDates,
            'Friendly': friendly,
            'Execution ID': ' ',
            'Error': ' ',
            'Template ID': ' '
        } as Report);

        this.setReports(reports);
    }

    updateReport(
        spreadsheetId: string,
        id: string, name: string,
        sheet: string, cell: string,
        connector: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, friendly: string, templateId: string) {

        const stringDateRange = {
            start: dateRange.start instanceof Date ? getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
            end: dateRange.end instanceof Date ? getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10)
        };

        var reportUpdated = {
            'ID': id,
            'Name': name,
            'Sheet': sheet,
            'Cell': cell,
            'Connector ID': connector,
            'Organization ID': organizationId,
            'Account ID': accountId,
            'Configuration': config,
            'Fields': fields,
            'Field Names': fieldNames,
            'Filters': filters,
            'Start Date': stringDateRange.start,
            'End Date': stringDateRange.end,
            'Date Range Name': dateRange.predefinedRangeName,
            'Include Today': dateRange.isIncludeToday,
            'Order By': options.orderBy,
            'Descending': options.descending,
            'Limit': options.limit,
            'Show Header': options.showHeader,
            'Show Header Columns': options.showHeaderColumns,
            'Show All Time': options.showAllTimeValues,
            'Show No Data': options.showNoData,
            'Show Grid Lines': options.showGridLines,
            'Show Readable Dates': options.showReadableDates,
            'Friendly': friendly,
            'Execution ID': ' ',
            'Error': ' ',
            'Template ID': templateId
        } as Report;

        // Update the single report row. Rows and column indecies are 1-based

        var reports: Report[] = this.getReports(spreadsheetId, true); // CHANGED
        const rowIndex = this.rowsInstructions.length + 2 + reports.findIndex(r => r.ID == id);
        const columnIndex = 1;
        const columnCount = CONFIG_TITLES.length;

        const spreadsheet = getSpreadsheet(spreadsheetId);
        const sheetObject = spreadsheet.getSheetByName(REPORTS_SHEET);
        if (sheetObject) {
            const range = sheetObject.getRange(rowIndex, columnIndex, 1, columnCount);
            const reportRow = this.getReportRow(reportUpdated);
            //console.log('Sheets: ' + 'Update report:', rowIndex, columnIndex, columnCount, [reportRow]);

            reportUpdated['Sheet'] = "'" + reportUpdated['Sheet']; // Prevent intepretation of sheet name as a Date
            range.setValues([reportRow]);
        }
    }

    updateReportTemplateDateRange(spreadsheetId: string, dateRange: DateRange) {
        // Update the date range for all template reports
        const spreadsheet = getSpreadsheet(spreadsheetId);
        const sheet = spreadsheet.getSheetByName(REPORTS_SHEET);
        if (sheet) {
            const stringDateRange = {
                start: dateRange.start instanceof Date ? getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
                end: dateRange.end instanceof Date ? getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10)
            };

            const rowIndexStart = this.rowsInstructions.length + 2;
            const columnIndex = 1 + CONFIG_TITLES.indexOf('Start Date');
            const columnCount = 4; // 'Start Date', 'End Date', 'Date Range Name', 'Include Today'

            const reports = this.getReports('', true); // CHANGED

            reports.forEach((report, i) => {
                if (report['Template ID'] != ' ') {
                    const rowIndex = rowIndexStart + i;
                    const range = sheet.getRange(rowIndex, columnIndex, 1, columnCount);
                    const rowValues = [[stringDateRange.start, stringDateRange.end, dateRange.predefinedRangeName, dateRange.isIncludeToday ? 'TRUE' : 'FALSE']];

                    console.log('Sheets: ' + 'Update template report date range:', rowIndex, columnIndex, rowValues);
                    range.setValues(rowValues);
                }
            });  
        }
    }

    getReportRow(report: Report) {
        const r: any = {};
        Object.keys(report).forEach((k) => r[k] = report[k as keyof Report]);

        r['Configuration'] = JSON.stringify(r['Configuration']);
        r['Fields'] = r['Fields'] ? r['Fields'].join(',') : '';
        r['Field Names'] = (r['Field Names'] && r['Field Names'].length > 0 && r['Field Names'][0] !== ' ') ? r['Field Names'].join(',') : ' '; // Space intended
        r['Filters'] = JSON.stringify(r['Filters']);
        r['Descending'] = r['Descending'] ? 'TRUE' : 'FALSE';
        r['Include Today'] = r['Include Today'] ? 'TRUE' : 'FALSE';
        r['Show Header'] = r['Show Header'] ? 'TRUE' : 'FALSE';
        r['Show Header Columns'] = r['Show Header Columns'] ? 'TRUE' : 'FALSE';
        r['Show All Time'] = r['Show All Time'] ? 'TRUE' : 'FALSE';
        r['Show No Data'] = r['Show No Data'] ? 'TRUE' : 'FALSE';
        r['Show Grid Lines'] = r['Show Grid Lines'] ? 'TRUE' : 'FALSE';
        r['Show Readable Dates'] = r['Show Readable Dates'] ? 'TRUE' : 'FALSE';
        
        r['Sheet'] = "'" + r['Sheet']; // Prevent intepretation of sheet name as a Date

        return CONFIG_TITLES.map(t => r[t]);
    }

    updateReportResult(spreadsheetId: string, reportId: string, executionId: string, error: string, reports?: Report[]) {
        // Update report exeuction results

        // Get the report list if it is is not provided. The report list is provided for efficiency when refreshing all reports
        if (!reports || reports.length === 0) {
            reports = this.getReports(spreadsheetId, true); // CHANGED
        }

        // Rows and column indecies are 1-based
        const rowIndex = this.rowsInstructions.length + 2 + reports.findIndex(r => r.ID === reportId);
        const columnIndex = 1 + CONFIG_TITLES.indexOf('Execution ID');
        const columnCount = 2;

        const spreadsheet = getSpreadsheet(spreadsheetId);
        const sheet = spreadsheet.getSheetByName(REPORTS_SHEET);
        if (sheet) {
            const range = sheet.getRange(rowIndex, columnIndex, 1, columnCount);
            const rowValues = [[executionId, error]];
            //console.log('Sheets: ' + 'Update report execution results:', rowIndex, columnIndex, reportId, rowValues);
            range.setValues(rowValues);
        }
    }

    async refreshReports(reportId: string, spreadsheetId: string, tokenOverride: string,
                        isScheduledRefresh: boolean = false,
                        isScheduledHourly: boolean = false,
                        isScheduledHourlyUpdateAll: boolean = false) {
        // Refresh all reports, or the single report with the given ID

        let reports: Report[] = this.getReports(spreadsheetId, true);
        let isReportsFiltered = false;

        if (reportId !== '') {
            reports = reports.filter(r => r.ID == reportId);
            isReportsFiltered = true;
        }

        console.log('Sheets: ' + reports.length + ' reports will be refreshed', spreadsheetId);

        // First update the date ranges in the config sheet

        const spreadsheet = getSpreadsheet(spreadsheetId);
        const timezoneName = spreadsheet.getSpreadsheetTimeZone();

        let reportWasUpdated = false;

        reports.map(report => {
            if (report['Date Range Name'] !== 'Custom') {
                reportWasUpdated = true;
                if (isDebugTimezone) { console.log('Sheets: ' + 'Updating date range before report refresh:', spreadsheetId, report); }

                let start = getDateFromString(report['Start Date']);
                let end = getDateFromString(report['End Date']);

                if (isDebugTimezone) {
                    console.log('Sheets: ' + 'Report date range (strings from spreadsheet):', spreadsheetId, report['Start Date'], report['End Date']);
                    console.log('Sheets: ' + 'Report date range (before update):', spreadsheetId, start, end);
                }

                // Get date range in the timzeone of the spreadsheet

                let dateRange = getDateRange(report['Date Range Name'], start, report['Include Today'], timezoneName);
                start = dateRange.start;
                end = dateRange.end;

                if (isDebugTimezone) { console.log('Sheets: ' + 'Report date range (after update):', spreadsheetId, start, end); }

                this.updateReport(
                    spreadsheetId,
                    report['ID'],
                    report['Name'],
                    report['Sheet'],
                    report['Cell'],
                    report['Connector ID'],
                    report['Organization ID'],
                    report['Account ID'],
                    report['Configuration'],
                    report['Fields'],
                    report['Field Names'],
                    report['Filters'],
                    {
                        start: start,
                        end: end,
                        predefinedRangeName: report['Date Range Name'],
                        isIncludeToday: report['Include Today']
                    },
                    {
                        limit: report['Limit'],
                        orderBy: report['Order By'],
                        descending: report['Descending'],
                        showHeader: report['Show Header'],
                        showHeaderColumns: report['Show Header Columns'],
                        showAllTimeValues: report['Show All Time'],
                        showNoData: report['Show No Data'],
                        showGridLines: report['Show Grid Lines'],
                        showReadableDates: report['Show Readable Dates']
                    },
                    report['Friendly'],
                    report['Template ID']);
            }
        });

        // Get updated list of reports if necessary

        if (reportWasUpdated) {
            reports = this.getReports(spreadsheetId, true);

            if (reportId != '') {
                reports = reports.filter(r => r.ID == reportId);
                isReportsFiltered = true;
            }

            // When this is an hourly scheduled refresh only update reports with a date range "to yesterday" or 'Custom' one or two times per day

            if (isScheduledHourly && !isScheduledHourlyUpdateAll) {
                reports = reports.filter(r => r['Date Range Name'].toLowerCase().indexOf('yesterday') === -1 && r['Date Range Name'].toLowerCase() !== 'custom');
                isReportsFiltered = true;
            }
        }

        // Update spreadsheet usage for each report's organization when this is a scheduled refresh

        try {
            if (isScheduledRefresh) {
                console.log('Sheets: ' + 'Update spreadsheet usage for each report', spreadsheetId);

                reports.forEach(report => {
                    updateSpreadsheetUsage(report['Organization ID']);
                });
            }
        } catch (e) {
            console.log('Sheets: ' + 'Exception in updateSpreadsheetUsage():', e);
            dbLog('', 'updateSpreadsheetUsage', e.name, e.message);
        }

        // Refresh reports

        const results = await Promise.all(reports.map(report => {
            console.log('Sheets: ' + 'Refreshing report:', spreadsheetId, report);

            return addReportData(
                report['ID'],
                report['Sheet'],
                report['Cell'],
                report['Show Header'],
                report['Connector ID'],
                report['Connector ID'] === 'facebook_instagram_ads' ? 'facebook_ads' : report['Connector ID'], // connectorApiType is not in PMA config sheet
                report['Organization ID'],
                report['Account ID'],
                report['Configuration'],
                report['Fields'],
                report['Field Names'],
                report['Filters'],
                {
                    start: report['Start Date'],
                    end: report['End Date'],
                    predefinedRangeName: report['Date Range Name'],
                    isIncludeToday: report['Include Today']
                },
                {
                    limit: report['Limit'],
                    orderBy: report['Order By'],
                    descending: report['Descending'],
                    showHeader: report['Show Header'],
                    showHeaderColumns: report['Show Header Columns'],
                    showAllTimeValues: report['Show All Time'],
                    showNoData: report['Show No Data'],
                    showGridLines: report['Show Grid Lines'],
                    showReadableDates: report['Show Readable Dates']
                },
                tokenOverride,
                spreadsheetId);
        }));

        // Update latest executionId and error for each report, providing the report list for efficiency when refreshing all reports

        console.log('Sheets: ' + 'Update latest executionId and error for each report:', spreadsheetId);

        results.map(result => {
            this.updateReportResult(
                spreadsheetId,
                result.reportId,
                result.executionId ? result.executionId : ' ',
                result.isError ? result.message : ' ',
                isReportsFiltered ? [] : reports);
        });

        console.log('Sheets: ' + 'Refresh reports completed:', spreadsheetId);

        return results;
    }

    removeReport(id: string) {
        // Remove the given report

        let reports: Report[] = this.getReports('', true); // CHANGED
        reports = reports.filter(r => r['ID'] != id);
        this.setReports(reports);
    }

    removeReportsForTemplate() {
        // Remove all template reports (which use explicit field names for the columns)

        var reports: Report[] = this.getReports('', true); // CHANGED
        reports = reports.filter(r => r['Template ID'] === ' ');
        this.setReports(reports);
    }

    moveReport(id: string, sheetName: string, cellName: string) {
        // Move the given report to the selected range

        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

        let reports: Report[] = this.getReports('', true); // CHANGED
        const reportsUpdated = reports.map(report => {
            if (report['ID'] === id) {
                // Clear the old report range

                const sheetOld = spreadsheet.getSheetByName(report['Sheet']);
                if (sheetOld) {
                    const cellOld = sheetOld.getRange(report['Cell']);
                    const fieldsCountOld = report['Fields'].length;

                    console.log('Sheets: ' + 'Move report (clear range):', cellOld.getRow(), cellOld.getColumn(), fieldsCountOld);
                    const range = sheetOld.getRange(cellOld.getRow(), cellOld.getColumn(), 10000, fieldsCountOld);
                    range.clear();
                }

                // Set new report location

                report['Sheet'] = sheetName;
                report['Cell'] = cellName;
            }

            return report;
        });

        // Set updated reports

        this.setReports(reportsUpdated);
    }

    async duplicateReport(id: string, sheetName: string, cellName: string, reportId: string, tokenOverride: string) {
        // Duplicate the given report at the selected range

        let reports: Report[] = this.getReports('', true); // CHANGED
        const report = reports.find(r => r.ID == id);
        if (report) {
            //console.log('Sheets: ' + 'Duplicating report:', id, sheetName, cellName);

            const result = await addReportData(
                reportId,
                sheetName,
                cellName,
                report['Show Header'],
                report['Connector ID'],
                report['Connector ID'] === 'facebook_instagram_ads' ? 'facebook_ads' : report['Connector ID'], // connectorApiType is not in PMA config sheet
                report['Organization ID'],
                report['Account ID'],
                report['Configuration'],
                report['Fields'],
                report['Field Names'],
                report['Filters'],
                {
                    start: report['Start Date'],
                    end: report['End Date'],
                    predefinedRangeName: report['Date Range Name'],
                    isIncludeToday: report['Include Today']
                },
                {
                    limit: report['Limit'],
                    orderBy: report['Order By'],
                    descending: report['Descending'],
                    showHeader: report['Show Header'],
                    showHeaderColumns: report['Show Header Columns'],
                    showAllTimeValues: report['Show All Time'],
                    showNoData: report['Show No Data'],
                    showGridLines: report['Show Grid Lines'],
                    showReadableDates: report['Show Readable Dates']
                },
                tokenOverride,
                '');

            // Add the report to the config sheet

            //console.log('Sheets: ' + 'Duplicating report config:', reportId, sheetName, cellName);

            this.addReport(
                reportId,
                report['Name'] + ' copy',
                sheetName,
                cellName,
                report['Connector ID'],
                report['Organization ID'],
                report['Account ID'],
                report['Configuration'],
                report['Fields'],
                report['Field Names'],
                report['Filters'],
                {
                    start: report['Start Date'],
                    end: report['End Date'],
                    predefinedRangeName: report['Date Range Name'],
                    isIncludeToday: report['Include Today']
                },
                {
                    limit: report['Limit'],
                    orderBy: report['Order By'],
                    descending: report['Descending'],
                    showHeader: report['Show Header'],
                    showHeaderColumns: report['Show Header Columns'],
                    showAllTimeValues: report['Show All Time'],
                    showNoData: report['Show No Data'],
                    showGridLines: report['Show Grid Lines'],
                    showReadableDates: report['Show Readable Dates']
                },
                report['Friendly']);

            this.updateReportResult(
                '',
                result.reportId,
                result.executionId ? result.executionId : ' ',
                result.isError ? result.message : ' ',
                reports);
        }
    }

    sheetExists(sheetName: string): boolean {
        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
        let sheet = spreadsheet.getSheetByName(sheetName);

        return sheet != null;
    }

    getSheetName(): string {
        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
        const sheet = spreadsheet.getActiveSheet();

        return sheet.getName();
    }

    getSheetRange(): string {
        let sheetRange = ''; // 'Sheet2!A1'

        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
        const sheet = spreadsheet.getActiveSheet();

        let cell: GoogleAppsScript.Spreadsheet.Range = sheet.getCurrentCell() as GoogleAppsScript.Spreadsheet.Range;

        if (cell) {
            sheetRange = sheet.getName() + '!' + cell.getA1Notation();
        }

        return sheetRange;
    }

    validateReportCreate(fieldsCount: number, rowsCount: number): string {
        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
        const sheet = spreadsheet.getActiveSheet();

        // Verify config sheet is not active

        if (sheet.getName() == REPORTS_SHEET) {
            return "You can't create a report on the PMA configuration sheet.";
        }

        // Verify a cell is selected

        const cell = sheet.getCurrentCell() as GoogleAppsScript.Spreadsheet.Range;
        if (!cell) {
            return 'Select a single cell to position the report.';
        }

        // Verify report range does not overlap an existing report

        let rangeFull = sheet.getName() + '!' + cell.getA1Notation();
        let tableOverlapping = this.addReportIsOverlap('', rangeFull, fieldsCount, rowsCount);

        if (tableOverlapping) {
            return 'The new report which spans ' + rowsCount.toString() + ' rows would overlap the existing report at ' +
                tableOverlapping.Sheet + ':' + tableOverlapping.Cell;
        }

        return '';
    }

    validateReportUpdate(id: string, reportRange: string, fieldsCount: number, rowsCount: number): string {
        // Verify updated report range does not overlap an existing report

        let tableOverlapping = this.addReportIsOverlap(id, reportRange, fieldsCount, rowsCount);
        if (tableOverlapping) {
            return 'The report which spans ' + rowsCount.toString() + ' rows would overlap the existing report at ' +
                tableOverlapping.Sheet + ':' + tableOverlapping.Cell;
        }

        return '';
    }

    validateReportMove(id: string, reportRange: string, fieldsCount: number, rowsCount: number): string {
        const rangeParts = reportRange.split('!');
        const sheetName = rangeParts[0];
        const cellName = rangeParts[1];

        // Verify range is not on config sheet

        if (sheetName == REPORTS_SHEET) {
            return "You can't create a report on the PMA configuration sheet.";
        }

        // Verify a single cell is selected

        if (cellName.split(':').length > 1) {
            return 'Select a single cell to position the report.';
        }

        // Verify updated report range does not overlap an existing report

        let tableOverlapping = this.addReportIsOverlap(id, reportRange, fieldsCount, rowsCount);
        if (tableOverlapping) {
            return 'The report which spans ' + rowsCount.toString() + ' row would overlap the existing report at ' +
                tableOverlapping.Sheet + ':' + tableOverlapping.Cell;
        }

        return '';
    }

    validateReportLocation(spreadsheetId: string, sheetName: string, cellName: string) {
        // Validate sheet and cell after edits to PMA config sheet
        let validationMessage = '';
        const spreadsheet = getSpreadsheet(spreadsheetId);

        const sheet = spreadsheet.getSheetByName(sheetName);
        if (!sheet) {
            validationMessage = 'Report sheet';
        }

        try {
            const cell = spreadsheet.getRange(cellName);
        } catch (e) {
            validationMessage = 'Report cell';
        }

        return validationMessage;
    }

    addReportIsOverlap(id: string, reportAddress: string, columnsCount: number, rowsCount: number) {
        // Check for overlap with existing reports (column-wise)

        const sheet = this.spreadsheetGetRangeComponent(reportAddress, 'sheet') as string;
        const startColumn = this.spreadsheetGetRangeComponent(reportAddress, 'startColumn') as string;
        const startRow = this.spreadsheetGetRangeComponent(reportAddress, 'startRow') as number;

        console.log('Sheets: ' + 'Check report overlap:', sheet, startColumn, columnsCount, rowsCount);
 
        let overlapExists: boolean = false;
        let overlapReport: Report = {} as Report;

        var reports: Report[] = this.getReports('', true); // CHANGED
        reports.forEach((report) => {
            // Check for overlap with existing report, using count of fields to determine table columns

            if (report.ID != id) {
                const sheetExisting = report.Sheet + '!' + report.Cell;
                const startColumnExistingLetter = this.spreadsheetGetRangeComponent(sheetExisting, 'startColumn') as string;
                const startColumnExisting = this.spreadsheetColumnLetterToNum(startColumnExistingLetter);
                const columnsCountExisting = report.Fields.length;
                const startRowExisting = this.spreadsheetGetRangeComponent(sheetExisting, 'startRow') as number;
                const rowsCountExisting = report.Limit + (report['Show Header'] ? 1 : 0) + (report['Show Header Columns'] ? 1 : 0);

                console.log('Sheets: ' + 'Check report overlap, compare to report at:', sheetExisting, startColumnExisting, columnsCountExisting, startRowExisting, rowsCountExisting);

                if (report.Sheet == sheet && this.addReportIsOverlapCompare(
                    this.spreadsheetColumnLetterToNum(startColumn),
                    this.spreadsheetColumnLetterToNum(startColumn) + columnsCount - 1,
                    startColumnExisting,
                    startColumnExisting + columnsCountExisting - 1,
                    startRow, startRow + rowsCount - 1,
                    startRowExisting, startRowExisting + rowsCountExisting - 1)) {
                    // Overlap exists

                    overlapExists = true;
                    overlapReport = report;
                }
            }
        });

        if (overlapExists) {
            return overlapReport;
        }
        else {
            return null;
        }
    }

    addReportIsOverlapCompare(
        startColumn: number, endColumn: number,
        startColumnExisting: number, endColumnExisting: number,
        startRow: number, endRow: number,
        startRowExisting: number, endRowExisting: number): boolean {

        let isOverlapColumns = false;
        let isOverlapRows = false;

        if ((startColumn >= startColumnExisting && startColumn <= endColumnExisting) ||
            (endColumn >= startColumnExisting && endColumn <= endColumnExisting)) {
            isOverlapColumns = true;
        }

        if ((startRow >= startRowExisting && startRow <= endRowExisting) ||
            (endRow >= startRowExisting && endRow <= endRowExisting)) {
            isOverlapRows = true;
        }

        return (isOverlapColumns && isOverlapRows);
    }
  
    // Helper methods (spreadsheet)

    spreadsheetColumnNumToLetter(column: number): string {
        var temp, letter = '';

        while (column > 0) {
            temp = (column - 1) % 26;
            letter = String.fromCharCode(temp + 65) + letter;
            column = (column - temp - 1) / 26;
        }

        return letter;
    }

    spreadsheetColumnLetterToNum(letter: string): number {
        var column = 0, length = letter.length;

        for (var i = 0; i < length; i++) {
            column += (letter.charCodeAt(i) - 64) * Math.pow(26, length - i - 1);
        }

        return column;
    }

    spreadsheetGetRangeComponent(range: string, component: string): string | number {
        // Parse the range and return one of its components.  "Sheet1!AA" or "Sheet1!AA1:BB14"

        const regex_range_single_cell = /^([^!]+)!([A-Z]+)([0-9]+)$/i;
        const regex_range_multi_cell = /^([^!]+)!([A-Z]+)([0-9]+):([A-Z]+)?([0-9]+)$/i;

        var is_range_multi_cell = true;
        var range_parts = range.match(regex_range_multi_cell);

        if (range_parts == null) {
            is_range_multi_cell = false;
            range_parts = range.match(regex_range_single_cell);
        }

        if (range_parts == null) {
            return 'Malformed address';
        }

        var sheet_name = range_parts[1];

        var cell_start_column = range_parts[2];
        var cell_start_row = parseInt(range_parts[3]);

        var cell_end_column = '';
        var cell_end_row = 0;

        if (is_range_multi_cell) {
            cell_end_column = range_parts[4];
            cell_end_row = parseInt(range_parts[5]);
        }

        var cell_start = cell_start_column + cell_start_row.toString();
        var cell_end = cell_end_column + cell_end_row.toString();
        var range = cell_start + ':' + cell_end;

        switch (component) {
            case "sheet": return sheet_name; break;
            case "range": return range; break;
            case "start": return cell_start; break;
            case "end": return cell_end; break;
            case "startRow": return cell_start_row; break;
            case "startColumn": return cell_start_column; break;
            case "endRow": return cell_end_row; break;
            case "endColumn": return cell_end_column; break;
            default: return range;
        }
    }

    // Template

    async createSheet(sheetName: string) {
        // Create sheet if it does not exist

        const spreadsheet = getSpreadsheet('');
        let sheet = spreadsheet.getSheetByName(sheetName);

        if (!sheet) {
            sheet = spreadsheet.insertSheet(sheetName, 0);
        }

        // Protect PMA config sheet
        // NOTE: Do not do this because it only prevents others (not the owner) from editing the sheet
        //this.protectConfigSheet(sheet);

        return sheet;
    }

    async deleteSheet(sheetName: string) {
        // Delete the single named sheet
        const spreadsheet = getSpreadsheet('');
        
        try {
            let sheet = spreadsheet.getSheetByName(sheetName);
            if (sheet != null) {
                spreadsheet.deleteSheet(sheet);
            }
        } catch (e) {
            console.log('Sheets: ' + 'Exception in deleteSheet():', e);
            dbLog('', 'deleteSheet', e.name, e.message);
        }
    }

    async deleteSheetsDashboard(sheetsExclude: string[]) {
        // Delete all dashboard sheets
        const spreadsheet = getSpreadsheet('');
        
        try {
            const sheetsAll = spreadsheet.getSheets();
            for (const sheetSource of sheetsAll) {
                let sheetSourceName = sheetSource.getName();

                if (sheetSourceName !== REPORTS_SHEET && sheetsExclude.indexOf(sheetSourceName) === -1) {
                    let sheet = spreadsheet.getSheetByName(sheetSourceName);
                    if (sheet != null) {
                        spreadsheet.deleteSheet(sheet);
                    }
                }
            }
        } catch (e) {
            console.log('Sheets: ' + 'Exception in deleteSheetsDashboard():', e);
            dbLog('', 'deleteSheetsDashboard', e.name, e.message);
        }
    }

    async addTemplateMerged(sheetNameMerged: string, formulaMerged: string) {
        // Get merge sheet

        const spreadsheet = getSpreadsheet('');
        let sheet = spreadsheet.getSheetByName(sheetNameMerged);

        if (!sheet) {
            return;
        }

        // Add merge query at cell A1

        let range = sheet.getRange(1, 1, 1, 1);
        let row = [formulaMerged];
        range.setValues([row]);
    }

    async copySheet(spreadsheetIdSource: string, spreadsheetIdDestination: string, sheetsInclude: string[], sheetsExclude: string[]) {
        // Copy sheets from source to destination spreadsheet

        try {
            const spreadsheetSource = SpreadsheetApp.openById(spreadsheetIdSource);
            const spreadsheetDestination = SpreadsheetApp.openById(spreadsheetIdDestination);
            const sheets: any = [];

            if (spreadsheetSource && spreadsheetDestination) {
                // Get sheets to copy, using inclusive list or exclusive list (for dashboards)
                const sheetsAll = spreadsheetSource.getSheets();

                for (const sheetSource of sheetsAll) {
                    const sheetSourceName = sheetSource.getName();

                    if (sheetsInclude.length > 0) {
                        if (sheetsInclude.indexOf(sheetSourceName) > -1) {
                            sheets.push(sheetSource);
                        }
                    } else {
                        if (sheetSourceName !== REPORTS_SHEET && sheetsExclude.indexOf(sheetSourceName) === -1) {
                            sheets.push(sheetSource);
                        }
                    }
                }

                // Copy the sheets, renaming each sheet in the destination because the name was prepanded with 'Copy of '
                for (const sheetSource of sheets) {
                    const sheetNameSource = sheetSource.getName();
                    const sheetDestination = sheetSource.copyTo(spreadsheetDestination);
                    sheetDestination.setName(sheetNameSource);
                }
            }
        } catch(e) {
            console.log('Sheets: ' + 'copySheet exception:', spreadsheetIdSource, spreadsheetIdDestination, getSpreadsheetOwner(), e);
            throw e;
        }
    }

    async getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]) {
        // Get chart ranges in either the single named sheet or in all dashboard sheets
        const sheets: any = [];
        const chartRanges: any = {};
        const spreadsheetSource = SpreadsheetApp.openById(spreadsheetIdSource);

        if (spreadsheetSource) {
            // Get all dashboard sheets
            const sheetsAll = spreadsheetSource.getSheets();
            for (const sheetSource of sheetsAll) {
                let sheetSourceName = sheetSource.getName();
                if (sheetSourceName !== REPORTS_SHEET && sheetsExclude.indexOf(sheetSourceName) === -1) {
                    sheets.push(sheetSource);
                }
            }

            // Get chart ranges for all charts in each sheet
            for (const sheetSource of sheets) {
                const sheetNameSource = sheetSource.getName();
                const charts = sheetSource.getCharts();
                const chartsRange = [];

                for (var i in charts) {
                    const chart = charts[i];
                    const chartId = chart.getChartId();
                    const options = chart.getOptions();
                    const ranges = chart.getRanges();

                    // A chart can have more than one range, but use only the first range
                    if (ranges.length > 0) {
                        const range = ranges[0];
                        chartsRange.push(range.getA1Notation());
                    }
                }

                // Collect ranges for each sheet

                chartRanges[sheetNameSource] = chartsRange;
            }
        }

        return chartRanges;
    }

    async setChartRanges(sheetNameData: string, chartRanges: any) {
        // Set chart ranges for all charts in each sheet
        const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();

        for (const sheetName of Object.keys(chartRanges)) {
            const ranges = chartRanges[sheetName];
            const sheet = spreadsheet.getSheetByName(sheetName);

            if (sheet) {
                // Apply ranges to charts in the original order
                const charts = sheet.getCharts();
                for (var i in charts) {
                    const rangeWithSheet = "'" + sheetNameData + "'!" + ranges[i];
                    const range = sheet.getRange(rangeWithSheet);
                    console.log('Sheets: ' + 'setChartRanges for sheet, chart range:', i, rangeWithSheet);
    
                    let chart = charts[i];
                    chart = chart.modify()
                        .addRange(range)
                        .setOption('applyAggregateData',0)
                        .setOption('chartArea.backgroundColor', {stroke: 'white', strokeWidth: 0})
                        .build();
    
                    sheet.updateChart(chart);
                }
            }
        }
    }
}

// Report API

const reports = new Reports();

function getReportsList(spreadsheetId: string) {
    let reportList = reports.getReports(spreadsheetId, true);
    // console.log('Sheets: ' + 'getReportsList', reportList); // If the data contains a property that is a Date, the data is not returned and no exception is thrown
    return reportList;
}

function removeReport(id: string, sheet: string, cell: string) {
    reports.removeReport(id);
}

function removeReportsForTemplate() {
    reports.removeReportsForTemplate();
}

function refreshReports(id: string, isScheduledRefresh: boolean = false) {
    return reports.refreshReports(id, '', '', isScheduledRefresh);
}

function sheetExists(sheet: string) {
    return reports.sheetExists(sheet);
}

function getSheetName() {
    return reports.getSheetName();
}

function getSheetRange() {
    return reports.getSheetRange();
}

function validateReportCreate(fieldsCount: number, rowsCount: number) {
    return reports.validateReportCreate(fieldsCount, rowsCount);
}

function validateReportUpdate(id: string, reportRange: string, fieldsCount: number, rowsCount: number) {
    return reports.validateReportUpdate(id, reportRange, fieldsCount, rowsCount);
}

function validateReportMove(id: string, reportRange: string, fieldsCount: number, rowsCount: number) {
    return reports.validateReportMove(id, reportRange, fieldsCount, rowsCount);
}

function validateReportLocation(sheetName: string, cellName: string) {
    return reports.validateReportLocation('', sheetName, cellName);
}

function addReport(
    id: string, name: string,
    sheet: string, cell: string,
    connector: string, organizationId: string, accountId: string,
    config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, friendly: string) {

    return reports.addReport(
        id, name,
        sheet, cell,
        connector, organizationId, accountId,
        config, fields, fieldNames, filters, dateRange, options, friendly);
}

function addReports(reportsToAdd: Report[]) {
    return reports.addReports(reportsToAdd);
}

function updateReport(
    id: string, name: string,
    sheet: string, cell: string,
    connector: string, organizationId: string, accountId: string,
    config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, friendly: string, templateId: string) {

    const spreadsheetId = '';

    return reports.updateReport(
        spreadsheetId,
        id, name,
        sheet, cell,
        connector, organizationId, accountId,
        config, fields, fieldNames, filters, dateRange, options, friendly, templateId);
}

function updateReportTemplateDateRange(dateRange: DateRange) {
    const spreadsheetId = '';
    return reports.updateReportTemplateDateRange(spreadsheetId, dateRange);
}

function updateReportResult(id: string, executionId: string, error: string) {
    const spreadsheetId = '';
    return reports.updateReportResult(spreadsheetId, id, executionId, error);
}

function duplicateReport(
    id: string, sheet: string, cell: string,
    reportId: string, tokenOverride: string) {

    return reports.duplicateReport(
        id, sheet, cell,
        reportId, tokenOverride);
}

function moveReport(id: string, sheet: string, cell: string) {
    return reports.moveReport(id, sheet, cell);
}

function createSheet(sheetName: string) {
    return reports.createSheet(sheetName);
}

function deleteSheet(sheetName: string) {
    return reports.deleteSheet(sheetName);
}

// Templates

function deleteSheetsDashboard(sheetsExclude: string[]) {
    return reports.deleteSheetsDashboard(sheetsExclude);
}

function addTemplateMerged(sheetNameMerged: string, formulaMerged: string) {
    return reports.addTemplateMerged(sheetNameMerged, formulaMerged);
}

function copySheet(spreadsheetIdSource: string, spreadsheetIdDestination: string, sheetsInclude: string[], sheetsExclude: string[]) {
    return reports.copySheet(spreadsheetIdSource, spreadsheetIdDestination, sheetsInclude, sheetsExclude);
}

function getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]) {
    return reports.getChartRanges(spreadsheetIdSource, sheetsExclude);
}

function setChartRanges(sheetNameData: string, chartRanges: any) {
    return reports.setChartRanges(sheetNameData, chartRanges);
}
