import {Injectable} from '@angular/core';
import {CONFIG_TITLES, DateRange, Report, ReportOptions} from '../types/report.types';
import {ReportFilter, ReportFilterConditionGroup, ReportFilterConditionEdit} from '@pma/shared/types/filter/filter';
import {ReportsService} from './reports.service.interface';
import {PMAService} from '../services/pma.service.interface';

// Implement Reports service for Excel

@Injectable({
  providedIn: 'root',
})
export class ReportsServiceMicrosoftExcel extends ReportsService {
  sheetPmaConfigID = '';
  rowsInstructions = [
    ['Power My Analytics Reports'],
    [''],
    ['All of the Power My Analytics reports are defined here, each in its own row.'],
    [
      'In general it is recommended to use the sidebar to create and edit reports. However, you can edit the following parameters of a report directly in this sheet.',
    ],
    [
      "Do NOT change the parameters 'Connector ID', 'Organization ID', 'Configuration', or 'Filters' fields since these have special formatting.",
    ],
    [''],
    ["1. The report 'Name'."],
    ["2. The report location, as 'Sheet' and 'Cell'.  The cell should be formatted simply like 'A1'."],
    ["3. The report 'Account ID' (if you know the correct accounts IDs for the specfic connector platform)."],
    [
      "4. The report 'Start Date' and 'End Date'.  Changing these dates will only take effect if you are NOT using one of the predfined date ranges which updates automatically.",
    ],
    [
      "5. The report 'Fields'. Because the field names are NOT the same as the more friendly field labels, the field names should only be copied from another report which was defined using the sidebar.",
    ],
    ["6. The report options which have 'TRUE' or 'FALSE' values."],
    [''],
    ['You can also add new reports and remove existing reports.'],
    [''],
    [
      '1. To add a new report, copy and paste an existing report row, and modify the location of the new report so that it does not overlap any existing reports.',
    ],
    [
      "    Provide the name of an existing sheet for the new report in the 'Sheet' column, and provide the cell for the new report in the 'Cell' column.  You can leave the report 'ID' as is. A unique 'ID' for the report will be generated automatically.",
    ],
    [''],
    ['2. To delete a report, simply delete the report row.'],
    [''],
    [
      "AFTER editing this sheet, refresh the report list in the sidebar by clicking the button with 3 dots, and choosing 'Update Report List' from the menu.",
    ],
    ['Do NOT delete or rename this sheet. You CAN hide this sheet.'],
    ['Do NOT delete or modify the report column headers on this sheet.'],
    [''],
  ];

  isDebug = false; // PRODUCTION: Set to false

  constructor(public pmaService: PMAService) {
    super();
    this.initialize();
  }

  async initialize() {
    this.isReportListLoading = true;
    await this.refreshReportsList();
    this.isReportListLoading = false;

    // Excel-specific initialization which expects the PMA config sheet to exist

    // this.protectConfigSheet(environment.production); // Now allowing editing of PMA config sheet
    this.eventHandlerRegister();
    this.rangeChangeEventHandler(null);
  }

  async protectConfigSheet(isProtect: boolean) {
    // Protect the PMA config sheet

    return await Excel.run(async context => {
      const sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
      await context.sync();

      // console.log('Protect sheet:', isProtect, sheet);

      if (!sheet.isNullObject) {
        sheet.load('protection/protected');
        await context.sync();

        if (isProtect && !sheet.protection.protected) {
          sheet.protection.protect();
        } else if (!isProtect && sheet.protection.protected) {
          sheet.protection.unprotect();
        }
      }
    });
  }

  // Event handling

  eventHandlerRegister() {
    Excel.run(async context => {
      // Handle change in selected range anywhere in the workbook

      // console.log("Register event handler: onSelectionChanged");
      context.workbook.onSelectionChanged.add(this.rangeChangeEventHandler.bind(this));

      // Handle change of data in PMA config worksheet

      // console.log("Register event handler: onChanged");
      const sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
      await context.sync();

      if (!sheet.isNullObject) {
        sheet.onChanged.add(this.editEventHandler.bind(this));
      }
    });
  }

  async rangeChangeEventHandler(event) {
    // Note: The event param does not contain the selection info

    return await Excel.run(async context => {
      // Get selected range

      const range = context.workbook.getSelectedRange();
      range.load('address');
      await context.sync();

      this.rangeChange(range.address);
    });
  }

  rangeChange(range) {
    this.rangeCurrent = range;
    this.rangeChangedSource.next(range);
  }

  async editEventHandler(event) {
    // When a single cell was edited on the PMA config sheet, revert to original text (or empty string)
    // NOTE: Reverting the value causes a inifinite loop, so avoid using this method to prevent edits

    return await Excel.run(async context => {
      const details = event.details;
      const address = event.address;

      // console.log('event.changeType:', event.changeType);
      // console.log(`Change at ${address}: was ${details.valueBefore}(${details.valueTypeBefore}),` + ` now is ${details.valueAfter}(${details.valueTypeAfter})`);

      if (event.changeType === Excel.DataChangeType.rangeEdited && details) {
        // This was a single cell edit because event.details is defined

        if (event.worksheetId === this.sheetPmaConfigID) {
          const rangeEdited = event.getRangeOrNullObject(context);
          await context.sync();

          if (!rangeEdited.isNullObject) {
            // rangeEdited.values = [[details.valueAfter]];
            // await context.sync();
          }
        }
      }
    });
  }

  // Report list

  async refreshReportsList() {
    this.reportList = await this.getReportsList();
    this.sortReportList();
  }

  getDateFromExcel(excelDateValue) {
    // Excel stores dates and times as a number representing the number of days since 1900-Jan-0, plus a fractional portion of
    // a 24 hour day: ddddd.tttttt . This is called a serial date, or serial date-time.

    return new Date((excelDateValue - (25567 + 2)) * 86400 * 1000);
  }

  async getReportsList(spreadsheetId: string = '') {
    // Get a list of reports in the PMA config sheet
    const reports: Report[] = [];

    let isUpdateColumnsRequired = '';
    let isUpdateAddInstructions = false;

    try {
      // Ensure the PMA config sheet exists first

      let sheet = await this.getReportsSheet();

      await Excel.run(async context => {
        // Get config sheet

        sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
        await context.sync();

        if (!sheet.isNullObject) {
          const columnIndexMax = 30; // 25th column (A25) is used for last refresh date
          let rowIndexHeaders = 0;
          let columnHeaders = [];

          // First get column headers and header row index (row indecies are 0-based)

          for (let i = 0; i < 100; i++) {
            const rangeRow = sheet.getRangeByIndexes(i, 0, 1, columnIndexMax);
            rangeRow.load('values');
            await context.sync();

            if (rangeRow.values[0][0] === 'ID') {
              rowIndexHeaders = i;
              columnHeaders = rangeRow.values[0];
              break;
            }
          }

          // Check if I need to move report rows after instructions

          if (rowIndexHeaders !== this.rowsInstructions.length) {
            console.log('Need to move report rows after instructions', rowIndexHeaders);
            isUpdateAddInstructions = true;
          }

          // Get reports one line at a time

          for (let i = rowIndexHeaders + 1; i > 0; i++) {
            // Get values from current line

            const rangeRow = sheet.getRangeByIndexes(i, 0, 1, columnIndexMax);
            rangeRow.load('values');
            await context.sync();
            // console.log('Report row values:', i, rangeRow.values[0]);

            // Break if the first cell of a report row is blank

            if (rangeRow.values[0][0] === '') {
              break;
            }

            // Build the report object
            // NOTE: Excel converts the strings "TRUE" and "FALSE" to booleans which cannot be compared to an empty string !!

            const obj: any = {};
            columnHeaders.forEach((t, j) => {
              if (rangeRow.values[0][j] !== '' || typeof rangeRow.values[0][j] === 'boolean') {
                obj[t] = rangeRow.values[0][j];
              }
            });

            if (this.isDebug) {
              // console.log('Row (from spreadsheet) 1:', i, Object.assign({}, obj), obj['Start Date'], typeof(obj['Start Date']));
            }

            // Ensure newer report properties are set

            if (obj.Name === undefined) {
              obj.Name = 'Unnamed';
              isUpdateColumnsRequired = 'Name';
            }

            if (obj['Include Today'] === undefined) {
              obj['Include Today'] = 'FALSE';
              isUpdateColumnsRequired = 'Include Today';
            }

            if (obj['Date Range Name'] === undefined || obj['Date Range Name'] === 'None') {
              obj['Date Range Name'] = 'Custom'; // There's no way to know what pre-defined range was chosen
              isUpdateColumnsRequired = 'Date Range Name';
            }

            if (obj['Show Header'] === undefined) {
              obj['Show Header'] = 'TRUE';
              isUpdateColumnsRequired = 'Show Header';
            }

            if (obj['Show Header Columns'] === undefined) {
              obj['Show Header Columns'] = 'TRUE';
              isUpdateColumnsRequired = 'Show Header Columns';
            }

            if (obj['Show All Time'] === undefined) {
              obj['Show All Time'] = 'FALSE';
              isUpdateColumnsRequired = 'Show All Time';
            }

            if (obj['Show No Data'] === undefined) {
              obj['Show No Data'] = 'TRUE';
              isUpdateColumnsRequired = 'Show No Data';
            }

            if (obj['Show Grid Lines'] === undefined) {
              obj['Show Grid Lines'] = 'TRUE';
              isUpdateColumnsRequired = 'Show Grid Lines';
            }

            if (obj['Show Readable Dates'] === undefined) {
              obj['Show Readable Dates'] = 'TRUE';
              isUpdateColumnsRequired = 'Show Readable Dates';
            }

            if (obj.Friendly === undefined) {
              obj.Friendly = '{}';
              isUpdateColumnsRequired = 'Friendly';
            }

            if (obj['Field Names'] === undefined) {
              obj['Field Names'] = ' '; // Space intended
              isUpdateColumnsRequired = 'Field Names';
            }

            if (obj['Filters'] === undefined) {
              obj['Filters'] = '{}';
              isUpdateColumnsRequired = 'Filters';
            }

            if (obj['Execution ID'] === undefined) {
              obj['Execution ID'] = ' '; // Space intended
              isUpdateColumnsRequired = 'Execution ID';
            }

            if (obj.Error === undefined) {
              obj.Error = ' '; // Space intended
              isUpdateColumnsRequired = 'Error';
            }

            if (obj['Template ID'] === undefined) {
              obj['Template ID'] = ' '; // Space intended
              isUpdateColumnsRequired = 'Template ID';
            }

            // Convert dates from Excel representation.  If they are not valid replace them with today's date.

            try {
              const dateExcelStart = this.getDateFromExcel(obj['Start Date']);
              const dateExcelEnd = this.getDateFromExcel(obj['End Date']);

              // Adjust from UTC to user timezone
              dateExcelStart.setTime(dateExcelStart.getTime() + dateExcelStart.getTimezoneOffset() * 60 * 1000);
              dateExcelEnd.setTime(dateExcelEnd.getTime() + dateExcelEnd.getTimezoneOffset() * 60 * 1000);

              obj['Start Date'] = this.formatDate(dateExcelStart);
              obj['End Date'] = this.formatDate(dateExcelEnd);

              if (this.isDebug) {
                console.log('Date range (from spreadsheet) 1:', i, dateExcelStart, dateExcelEnd);
                console.log('Date range (from spreadsheet) 2:', i, obj['Start Date'], obj['End Date']);
              }
            } catch (e) {
              console.log('PMA config invalid (dates):', obj['Start Date'], obj['Start Date']);
              obj['Start Date'] = this.formatDate(new Date());
              obj['End Date'] = this.formatDate(new Date());
            }

            // Convert other fields to proper data types

            obj.Limit = parseInt(obj.Limit, 10);
            if (isNaN(obj.Limit)) {
              console.log('PMA config invalid (limit):', obj);
              obj.Limit = 100;
            }

            try {
              obj.Configuration = JSON.parse(obj.Configuration);
            } catch (e) {
              console.log('PMA config invalid (configuration):', e, obj);
              obj.Configuration = {};
            }

            try {
              obj.Filters = JSON.parse(obj.Filters);

              // Convert legacy filters to new format
              if (obj.Filters.conditions) {
                obj.Filters = this.migrateFilter(obj.Filters);
                isUpdateColumnsRequired = 'Filters';
              }
            } catch (e) {
              console.log('PMA config invalid (filters):', e, obj);
              obj.Filters = {};
            }

            try {
              obj.Fields = obj.Fields.split(',');
              obj['Field Names'] =
                obj['Field Names'] === '' || obj['Field Names'] === ' ' ? [] : obj['Field Names'].split(',');

              obj['Include Today'] = obj['Include Today'] === 'TRUE' || obj['Include Today'] === true;
              obj.Descending = obj.Descending === 'TRUE' || obj.Descending === true;
              obj['Show Header'] = obj['Show Header'] === 'TRUE' || obj['Show Header'] === true;
              obj['Show Header Columns'] = obj['Show Header Columns'] === 'TRUE' || obj['Show Header Columns'] === true;
              obj['Show All Time'] = obj['Show All Time'] === 'TRUE' || obj['Show All Time'] === true;
              obj['Show No Data'] = obj['Show No Data'] === 'TRUE' || obj['Show No Data'] === true;
              obj['Show Grid Lines'] = obj['Show Grid Lines'] === 'TRUE' || obj['Show Grid Lines'] === true;
              obj['Show Readable Dates'] = obj['Show Readable Dates'] === 'TRUE' || obj['Show Readable Dates'] === true;
            } catch (e) {
              console.log('PMA config invalid (other fields):', e, obj);
            }

            // Ensure report ID is unique

            const reportDuplicate = reports.find(r => r.ID === obj.ID);
            if (reportDuplicate) {
              obj.ID = this.pmaService.getGuidReportId();
              isUpdateColumnsRequired = 'ID Duplicate';
            }

            // Validate sheet and cell

            const messageInvalid = await this.validateReportLocation(obj.Sheet, obj.Cell);
            if (messageInvalid === '') {
              // Clear error if it is an 'Invalid' error

              if (obj.Error.match(/^Invalid:/)) {
                obj.Error = ' '; // Space intended
                // isUpdateColumnsRequired = 'Error: clear';
              }
            } else {
              obj.Error = 'Invalid: ' + messageInvalid;
              // isUpdateColumnsRequired = 'Error: invalid'
            }

            // Add report

            reports.push(obj as Report);
          }
        }
      });
    } catch (error) {
      console.log(error);
    }

    // Update config sheet to contain new columns if necessary

    if (isUpdateColumnsRequired !== '' || isUpdateAddInstructions) {
      console.log('Config sheet re-write:', isUpdateColumnsRequired, isUpdateAddInstructions ? 'add instructions' : '');
      await this.setReports(reports);
    }

    return Promise.resolve(reports);
  }

  migrateFilter(filters: any): ReportFilter {
    // Convert legacy filter to new filter format
    const filterNew: ReportFilter = {
      conditionGroups: [],
    } as ReportFilter;

    if (filters.behaviorAndOr === 'and' && filters.conditions.length > 0) {
      // Create a single condition group containing all of the legacy conditions
      const conditionsNew: ReportFilterConditionEdit[] = [];

      filters.conditions.forEach((c: any) => {
        conditionsNew.push({
          conditionId: this.pmaService.getGuid(),
          field: c.field,
          operator: c.operator,
          value: c.value,
        } as ReportFilterConditionEdit);
      });

      filterNew.conditionGroups.push({
        groupId: this.pmaService.getGuid(),
        includeExclude: filters.behaviorIncludeExclude,
        conditionsEditing: conditionsNew,
      } as ReportFilterConditionGroup);
    } else if (filters.behaviorAndOr === 'or') {
      // Create multiple condition groups, one for each of the legacy conditions
      filters.conditions.forEach((c: any) => {
        const conditionNew = {
          conditionId: this.pmaService.getGuid(),
          field: c.field,
          operator: c.operator,
          value: c.value,
        } as ReportFilterConditionEdit;

        filterNew.conditionGroups.push({
          groupId: this.pmaService.getGuid(),
          includeExclude: filters.behaviorIncludeExclude,
          conditionsEditing: [conditionNew],
        } as ReportFilterConditionGroup);
      });
    }

    return filterNew;
  }

  // Report validation

  async getSheetName() {
    // Get current worksheet name

    let sheetName = '';

    try {
      await Excel.run(async context => {
        const currentWorksheet = context.workbook.worksheets.getActiveWorksheet();
        currentWorksheet.load(['id', 'name']);
        await context.sync();

        sheetName = currentWorksheet.name;
      });
    } catch (e) {
      console.log(e);
    }

    return Promise.resolve(sheetName);
  }

  async getSheetRange() {
    // Get selected range, including the sheet name

    let rangeSelected = '';

    try {
      await Excel.run(async context => {
        const range = context.workbook.getSelectedRange();
        range.load('address');
        await context.sync();
        rangeSelected = range.address;
      });
    } catch (e) {
      console.log(e);
    }

    return Promise.resolve(rangeSelected.replace(/'/g, ''));
  }

  async sheetExists(sheetName: string) {
    // Verify sheets with given name exists

    let sheetExists = true;

    try {
      await Excel.run(async context => {
        const dataSheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
        await context.sync();

        if (dataSheet.isNullObject) {
          sheetExists = false;
        }
      });
    } catch (e) {
      console.log(e);
    }

    return Promise.resolve(sheetExists);
  }

  async validateReportCreate(fieldsCount: number, rowsCount: number) {
    let validationMessage = '';

    try {
      await Excel.run(async context => {
        // Get current worksheet

        const currentWorksheet = context.workbook.worksheets.getActiveWorksheet();
        currentWorksheet.load(['id', 'name']);
        await context.sync();
        // console.log(`The active sheet ID = "${currentWorksheet.id}", name = "${currentWorksheet.name}"`);

        // Fail if the current sheet is the PMA config sheet

        if (currentWorksheet.name === this.sheetPmaConfig) {
          throw new Error("You can't create a report on the PMA configuration sheet.");
        }

        // Verify a cell is selected

        const range = context.workbook.getSelectedRange();
        range.load('address');
        await context.sync();
        // console.log(`The address of the selected range is "${range.address}"`);

        // Fail if no range is selected

        const rangeParts = range.address.match(/^([^!]+)!([A-Z]+)([0-9]+)$/i);
        if (rangeParts === null) {
          throw new Error('Select a single cell to position the report.');
        }

        // Verify table does not overlap an existing table

        const tableOverlapping = await this.addReportIsOverlap('', range.address, fieldsCount, rowsCount);
        if (tableOverlapping) {
          const error =
            'The new report which spans ' +
            rowsCount.toString() +
            ' rows would overlap the existing report at ' +
            tableOverlapping.Sheet +
            ':' +
            tableOverlapping.Cell;

          throw new Error(error);
        }
      });
    } catch (e) {
      validationMessage = e.message;
    }

    return Promise.resolve(validationMessage);
  }

  async validateReportUpdate(id: string, reportAddress: string, fieldsCount: number, rowsCount: number) {
    let validationMessage = '';

    try {
      await Excel.run(async context => {
        // Verify updated report does not overlap an existing report

        const tableOverlapping = await this.addReportIsOverlap(id, reportAddress, fieldsCount, rowsCount);
        if (tableOverlapping) {
          const error =
            'The report which spans ' +
            rowsCount.toString() +
            ' rows would overlap the existing report at ' +
            tableOverlapping.Sheet +
            ':' +
            tableOverlapping.Cell;

          throw new Error(error);
        }
      });
    } catch (e) {
      validationMessage = e.message;
    }

    return Promise.resolve(validationMessage);
  }

  async validateReportMove(id: string, reportAddress: string, fieldsCount: number, rowsCount: number) {
    let validationMessage = '';

    try {
      const rangeParts = reportAddress.split('!');
      const sheetName = rangeParts[0];
      const cellName = rangeParts[1];

      // Verify range is not on config sheet

      if (sheetName === this.sheetPmaConfig) {
        throw new Error("You can't create a report on the PMA configuration sheet.");
      }

      // Verify a single cell is selected

      if (cellName.split(':').length > 1) {
        throw new Error('Select a single cell to position the report.');
      }

      await Excel.run(async context => {
        // Verify updated report does not overlap an existing report

        const tableOverlapping = await this.addReportIsOverlap(id, reportAddress, fieldsCount, rowsCount);
        if (tableOverlapping) {
          const error =
            'The report which spans ' +
            rowsCount.toString() +
            ' rows would overlap the existing report at ' +
            tableOverlapping.Sheet +
            ':' +
            tableOverlapping.Cell;

          throw new Error(error);
        }
      });
    } catch (e) {
      validationMessage = e.message;
    }

    return Promise.resolve(validationMessage);
  }

  async validateReportLocation(sheetName: string, cellName: string) {
    // Validate sheet and cell after edits to PMA config sheet
    let validationMessage = '';

    await Excel.run(async context => {
      const sheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
      await context.sync();

      if (sheet.isNullObject) {
        validationMessage = 'Report sheet';
      } else {
        try {
          const range = sheet.getRange(cellName);
          await context.sync();
        } catch (e) {
          validationMessage = 'Report cell';
        }
      }
    });

    return Promise.resolve(validationMessage);
  }

  // Report create/edit

  async removeReport(id: string) {
    let reports: Report[] = await this.getReportsList();
    reports = reports.filter(r => r.ID !== id);
    await this.setReports(reports);
  }

  async removeReportsForTemplate() {
    // Remove all template reports (which use explicit field names for the columns)

    let reports: Report[] = await this.getReportsList();
    reports = reports.filter(r => r['Template ID'] === ' ');
    await this.setReports(reports);
  }

  async refreshReports(id: string) {
    // Refresh all reports, or the single report with the passed report ID

    let reports: Report[] = await this.getReportsList();

    if (id !== '') {
      reports = reports.filter(r => r.ID === id);
    }

    console.log(reports.length + ' reports will be refreshed');

    // First update the date ranges in the config sheet

    let reportWasUpdated = false;

    await Promise.all(
      reports.map(async report => {
        if (report['Date Range Name'] !== 'Custom') {
          reportWasUpdated = true;

          // Update date range
          let start = this.pmaService.getDateFromString(report['Start Date']);
          let end = this.pmaService.getDateFromString(report['End Date']);

          if (this.isDebug) {
            console.log('Date range (before update) 1:', report['Start Date'], report['End Date']);
            console.log('Date range (before update) 2:', start, end);
          }

          const dateRange = this.pmaService.getDateRange(report['Date Range Name'], start, report['Include Today']);
          start = dateRange.start;
          end = dateRange.end;

          if (this.isDebug) {
            console.log('Date range (after update):', start, end);
          }

          await this.updateReport(
            report.ID,
            report.Name,
            report.Sheet,
            report.Cell,
            report['Connector ID'],
            report['Organization ID'],
            report['Account ID'],
            report.Configuration,
            report.Fields,
            report['Field Names'],
            report.Filters,
            {
              start,
              end,
              predefinedRangeName: report['Date Range Name'],
              isIncludeToday: report['Include Today'],
            },
            {
              limit: report.Limit,
              orderBy: report['Order By'],
              descending: report.Descending,
              showHeader: report['Show Header'],
              showHeaderColumns: report['Show Header Columns'],
              showAllTimeValues: report['Show All Time'],
              showNoData: report['Show No Data'],
              showGridLines: report['Show Grid Lines'],
              showReadableDates: report['Show Readable Dates'],
            },
            report.Friendly,
            report['Template ID']
          );
        }
      })
    );

    // Get updated list of reports if necessary

    if (reportWasUpdated) {
      reports = await this.getReportsList();

      if (id !== '') {
        reports = reports.filter(r => r.ID === id);
      }
    }

    // Refresh reports

    const results = await Promise.all(
      reports.map(report => {
        console.log('Refreshing report:', report);

        return this.pmaService.addReportData(
          report.ID,
          report.Sheet,
          report.Cell,
          report['Show Header'],
          report['Connector ID'],
          report['Connector ID'] === 'facebook_instagram_ads' ? 'facebook_ads' : report['Connector ID'], // connectorApiType is not in PMA config sheet
          report['Organization ID'],
          report['Account ID'],
          report.Configuration,
          report.Fields,
          report['Field Names'],
          report.Filters,
          {
            start: report['Start Date'],
            end: report['End Date'],
            predefinedRangeName: report['Date Range Name'],
            isIncludeToday: report['Include Today'],
          },
          {
            limit: report.Limit,
            orderBy: report['Order By'],
            descending: report.Descending,
            showHeader: report['Show Header'],
            showHeaderColumns: report['Show Header Columns'],
            showAllTimeValues: report['Show All Time'],
            showNoData: report['Show No Data'],
            showGridLines: report['Show Grid Lines'],
            showReadableDates: report['Show Readable Dates'],
          },
          false
        );
      })
    );

    // Update latest executionId and error for each report

    await Promise.all(
      results.map(result => {
        return this.updateReportResult(
          result.reportId,
          result.executionId ? result.executionId : ' ',
          result.isError ? result.message : ' '
        );
      })
    );

    return results;
  }

  async addReports(reportsToAdd: Report[]) {
    const reports: Report[] = await this.getReportsList();
    reportsToAdd.map(r => reports.push(r));
    await this.setReports(reports);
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
  ) {
    const stringDateRange = {
      start:
        dateRange.start instanceof Date
          ? this.pmaService.getStringFromDate(dateRange.start)
          : dateRange.start.substr(0, 10),
      end:
        dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
    };

    const reports: Report[] = await this.getReportsList();

    reports.push({
      ID: id,
      Name: name,
      Sheet: sheet,
      Cell: cell,
      'Connector ID': connector,
      'Organization ID': organizationId,
      'Account ID': accountId,
      Configuration: config,
      Fields: fields,
      'Field Names': fieldNames,
      Filters: filters,
      'Start Date': stringDateRange.start,
      'End Date': stringDateRange.end,
      'Date Range Name': dateRange.predefinedRangeName,
      'Include Today': dateRange.isIncludeToday,
      'Order By': options.orderBy,
      Descending: options.descending,
      Limit: options.limit,
      'Show Header': options.showHeader,
      'Show Header Columns': options.showHeaderColumns,
      'Show All Time': options.showAllTimeValues,
      'Show No Data': options.showNoData,
      'Show Grid Lines': options.showGridLines,
      'Show Readable Dates': options.showReadableDates,
      Friendly: friendly,
      'Execution ID': ' ',
      Error: ' ',
      'Template ID': ' ', // Method addReports() is used to add template reports
    } as Report);

    await this.setReports(reports);
  }

  async updateReport(
    id: string,
    name: string,
    sheetName: string,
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
  ) {
    const stringDateRange = {
      start:
        dateRange.start instanceof Date
          ? this.pmaService.getStringFromDate(dateRange.start)
          : dateRange.start.substr(0, 10),
      end:
        dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10),
    };

    const reportUpdated = {
      ID: id,
      Name: name,
      Sheet: sheetName,
      Cell: cell,
      'Connector ID': connector,
      'Organization ID': organizationId,
      'Account ID': accountId,
      Configuration: config,
      Fields: fields,
      'Field Names': fieldNames,
      Filters: filters,
      'Start Date': stringDateRange.start,
      'End Date': stringDateRange.end,
      'Date Range Name': dateRange.predefinedRangeName,
      'Include Today': dateRange.isIncludeToday,
      'Order By': options.orderBy,
      Descending: options.descending,
      Limit: options.limit,
      'Show Header': options.showHeader,
      'Show Header Columns': options.showHeaderColumns,
      'Show All Time': options.showAllTimeValues,
      'Show No Data': options.showNoData,
      'Show Grid Lines': options.showGridLines,
      'Show Readable Dates': options.showReadableDates,
      Friendly: friendly,
      'Execution ID': ' ',
      Error: ' ',
      'Template ID': templateId,
    } as Report;

    const reports: Report[] = await this.getReportsList();

    // Update the single report row. Rows and column indecies are 0-based
    try {
      let sheet = await this.getReportsSheet();
      // await this.protectConfigSheet(false); // Unprotect to make changes

      await Excel.run(async context => {
        sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
        await context.sync();

        if (!sheet.isNullObject) {
          const rowIndex = this.rowsInstructions.length + 1 + reports.findIndex(r => r.ID === id);
          const columnIndex = 0;
          const columnCount = CONFIG_TITLES.length;

          const range = sheet.getRangeByIndexes(rowIndex, columnIndex, 1, columnCount);
          const reportRow = this.getReportRow(reportUpdated);

          if (this.isDebug) {
            console.log('Update report:', id, reportRow);
          }

          range.values = [reportRow];
          await context.sync();
        }
      });

      // await this.protectConfigSheet(environment.production);
    } catch (error) {
      console.log(error);
    }
  }

  async updateReportTemplateDateRange(dateRange: DateRange): Promise<void> {
    // Excel doesn't have templates
  }

  async updateReportResult(reportId: string, executionId: string, error: string) {
    // Update the report execution results in PMA config sheet

    try {
      let sheet = await this.getReportsSheet();
      // await this.protectConfigSheet(false); // Unprotect to make changes

      await Excel.run(async context => {
        sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
        await context.sync();

        if (!sheet.isNullObject) {
          // Rows and column indecies are 0-based

          const reports: Report[] = await this.getReportsList();
          const rowIndex = this.rowsInstructions.length + 1 + reports.findIndex(r => r.ID === reportId);
          const columnIndex = CONFIG_TITLES.indexOf('Execution ID');
          const columnCount = 2;

          const rowValues = [[executionId, error]];
          const range = sheet.getRangeByIndexes(rowIndex, columnIndex, 1, columnCount);
          range.values = rowValues;
          // console.log('Update report execution results:', rowValues, rowIndex, columnIndex);
          await context.sync();
        }
      });

      // await this.protectConfigSheet(environment.production);
    } catch (error) {
      console.log(error);
    }
  }

  async duplicateReport(id: string, sheetName: string, cellName: string, reportId: string) {
    // Duplicate the a non-template report at the selected range

    const reports: Report[] = await this.getReportsList();
    const report = reports.find(r => r.ID === id);
    if (report) {
      const result = await this.pmaService.addReportData(
        reportId,
        sheetName,
        cellName,
        report['Show Header'],
        report['Connector ID'],
        report['Connector ID'] === 'facebook_instagram_ads' ? 'facebook_ads' : report['Connector ID'], // connectorApiType is not in PMA config sheet
        report['Organization ID'],
        report['Account ID'],
        report.Configuration,
        report.Fields,
        report['Field Names'],
        report.Filters,
        {
          start: report['Start Date'],
          end: report['End Date'],
          predefinedRangeName: report['Date Range Name'],
          isIncludeToday: report['Include Today'],
        },
        {
          limit: report.Limit,
          orderBy: report['Order By'],
          descending: report.Descending,
          showHeader: report['Show Header'],
          showHeaderColumns: report['Show Header Columns'],
          showAllTimeValues: report['Show All Time'],
          showNoData: report['Show No Data'],
          showGridLines: report['Show Grid Lines'],
          showReadableDates: report['Show Readable Dates'],
        },
        false
      );

      // Add the report to the config sheet

      await this.addReport(
        reportId,
        report.Name + ' copy',
        sheetName,
        cellName,
        report['Connector ID'],
        report['Organization ID'],
        report['Account ID'],
        report.Configuration,
        report.Fields,
        report['Field Names'],
        report.Filters,
        {
          start: report['Start Date'],
          end: report['End Date'],
          predefinedRangeName: report['Date Range Name'],
          isIncludeToday: report['Include Today'],
        },
        {
          limit: report.Limit,
          orderBy: report['Order By'],
          descending: report.Descending,
          showHeader: report['Show Header'],
          showHeaderColumns: report['Show Header Columns'],
          showAllTimeValues: report['Show All Time'],
          showNoData: report['Show No Data'],
          showGridLines: report['Show Grid Lines'],
          showReadableDates: report['Show Readable Dates'],
        },
        report.Friendly
      );

      await this.updateReportResult(
        reportId,
        result.executionId ? result.executionId : ' ',
        result.isError ? result.message : ' '
      );
    }
  }

  async moveReport(id: string, sheetName: string, cellName: string) {
    // Move the given report to the selected range

    let rangeOld = '';
    const reports: Report[] = await this.getReportsList();

    const reportsUpdated = reports.map(report => {
      if (report.ID === id) {
        rangeOld = report.Cell + ':' + report.Cell;

        report.Cell = cellName;
        report.Sheet = sheetName;
      }

      return report;
    });

    // Clear the old table header (the table itself is removed separately)

    await Excel.run(async context => {
      const sheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
      await context.sync();

      if (!sheet.isNullObject) {
        sheet.getRange(rangeOld).clear();
        await context.sync();
      }
    });

    // Set updated reports

    await this.setReports(reportsUpdated);
  }

  async addReportIsOverlap(id: string, reportAddress: string, columnsCount: number, rowsCount: number) {
    // Check for overlap with existing report columns

    const sheet = this.pmaService.spreadsheetGetRangeComponent(reportAddress, 'sheet') as string;
    const startColumn = this.pmaService.spreadsheetGetRangeComponent(reportAddress, 'startColumn') as string;
    const startRow = this.pmaService.spreadsheetGetRangeComponent(reportAddress, 'startRow') as number;

    console.log('Check report overlap:', sheet, startColumn, columnsCount, startRow, rowsCount);

    let overlapExists = false;
    let overlapReport: Report = {} as Report;

    const reports: Report[] = await this.getReportsList();
    reports.forEach(report => {
      // Check for overlap with existing report, using count of fields to determine table columns

      if (report.ID !== id) {
        const reportAddressExisting = report.Sheet + '!' + report.Cell;
        const sheetExisting = this.pmaService.spreadsheetGetRangeComponent(reportAddressExisting, 'sheet') as string;
        const startColumnExisting = this.pmaService.spreadsheetGetRangeComponent(
          reportAddressExisting,
          'startColumn'
        ) as string;
        const startRowExisting = this.pmaService.spreadsheetGetRangeComponent(
          reportAddressExisting,
          'startRow'
        ) as number;
        const columnsCountExisting = report.Fields.length;
        const rowsCountExisting =
          report.Limit + (report['Show Header'] ? 1 : 0) + (report['Show Header Columns'] ? 1 : 0);

        console.log(
          'Check report overlap, compare to report at:',
          sheetExisting,
          startColumnExisting,
          columnsCountExisting,
          startRowExisting,
          rowsCountExisting
        );

        if (
          report.Sheet === sheet &&
          this.addReportIsOverlapCompare(
            this.pmaService.spreadsheetColumnLetterToNum(startColumn),
            this.pmaService.spreadsheetColumnLetterToNum(startColumn) + columnsCount - 1,
            this.pmaService.spreadsheetColumnLetterToNum(startColumnExisting),
            this.pmaService.spreadsheetColumnLetterToNum(startColumnExisting) + columnsCountExisting - 1,
            startRow,
            startRow + rowsCount - 1,
            startRowExisting,
            startRowExisting + rowsCountExisting - 1
          )
        ) {
          // Overlap exists

          overlapExists = true;
          overlapReport = report;
        }
      }
    });

    if (overlapExists) {
      return overlapReport;
    } else {
      return null;
    }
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
    let isOverlapColumns = false;
    let isOverlapRows = false;

    if (
      (startColumn >= startColumnExisting && startColumn <= endColumnExisting) ||
      (endColumn >= startColumnExisting && endColumn <= endColumnExisting)
    ) {
      isOverlapColumns = true;
    }

    if (
      (startRow >= startRowExisting && startRow <= endRowExisting) ||
      (endRow >= startRowExisting && endRow <= endRowExisting)
    ) {
      isOverlapRows = true;
    }

    return isOverlapColumns && isOverlapRows;
  }

  // Excel-specfic methods

  async getOfficePlatform() {
    let platformOffice = Office.context.platform.toString();

    // The value of platform for the desktop version changed from the generic 'OfficeDesktop' to more specific values 'PC', 'Mac', etc
    // https://docs.microsoft.com/en-us/javascript/api/office/office.platformtype?view=excel-js-preview

    if (platformOffice !== 'OfficeOnline') {
      platformOffice = 'OfficeDesktop';
    }

    return Promise.resolve(platformOffice);
  }

  // Excel-specfic methods (analagous to app script versions for Google Sheets add-in)

  async getReportsSheet() {
    // Get report sheet, creating it if it does not exist

    let sheet = null;

    try {
      await Excel.run(async context => {
        const dataSheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
        await context.sync();

        if (dataSheet.isNullObject) {
          // Create the sheet since it doesn't exist

          console.log('Adding config sheet:', this.sheetPmaConfig);

          const dataSheetNew = context.workbook.worksheets.add(this.sheetPmaConfig);
          dataSheetNew.load('name, position');
          await context.sync();

          console.log(`Added worksheet named "${dataSheetNew.name}" in position ${dataSheetNew.position}`);

          // Hide the sheet (Don't do this since it isn't writable)

          // dataSheetNew.visibility = Excel.SheetVisibility.hidden;
          // await context.sync();

          sheet = dataSheetNew;

          // Register event handlers

          sheet.onChanged.add(this.editEventHandler.bind(this));

          // Capture sheet ID for quick comparison in onEdit event handling

          sheet.load(['id', 'name']);
          await context.sync();
          this.sheetPmaConfigID = sheet.id;
        } else {
          sheet = dataSheet;

          // Capture sheet ID for quick comparison in onEdit event handling

          sheet.load(['id', 'name']);
          await context.sync();
          this.sheetPmaConfigID = sheet.id;
        }
      });
    } catch (error) {
      console.log(error);
    }

    return sheet;
  }

  async setReports(reports: Report[]) {
    // Reset all of the reports in the PMA config sheet

    try {
      let sheet = await this.getReportsSheet();
      // await this.protectConfigSheet(false); // Unprotect to make changes

      await Excel.run(async context => {
        // Get config sheet

        sheet = context.workbook.worksheets.getItemOrNullObject(this.sheetPmaConfig);
        await context.sync();

        if (!sheet.isNullObject) {
          // Clear the sheet

          let range = sheet.getRange(this.rangeReports);
          range.clear();
          await context.sync();

          // Freeze the first row. NOTE: The first row is no longer the column headers
          sheet.freezePanes.freezeRows(0);

          // Set the header row

          range = sheet.getRangeByIndexes(0 + this.rowsInstructions.length, 0, 1, CONFIG_TITLES.length);
          range.values = [CONFIG_TITLES];
          range.format.autofitColumns();
          range.format.font.bold = true;
          await context.sync();

          // Set the report rows, converting report fields to strings

          const rows = reports.map(o => {
            return this.getReportRow(o);
          });

          if (rows.length > 0) {
            range = sheet.getRangeByIndexes(1 + this.rowsInstructions.length, 0, rows.length, CONFIG_TITLES.length);
            range.values = rows;
            await context.sync();
          }

          // Set the instruction rows

          range = sheet.getRangeByIndexes(0, 0, this.rowsInstructions.length, 1);
          range.values = this.rowsInstructions;
          await context.sync();

          range = sheet.getRangeByIndexes(0, 0, 1, 1);
          range.format.font.size = 18;
          range.format.font.bold = true;
          await context.sync();
        }
      });

      // await this.protectConfigSheet(environment.production);
    } catch (error) {
      console.log(error);
    }
  }

  getReportRow(report: Report) {
    const r: any = {};
    Object.keys(report).forEach(k => (r[k] = report[k as keyof Report]));

    r.Configuration = JSON.stringify(r.Configuration);
    r.Fields = r.Fields ? r.Fields.join(',') : '';
    r['Field Names'] =
      r['Field Names'] && r['Field Names'].length > 0 && r['Field Names'][0] !== ' ' ? r['Field Names'].join(',') : ' '; // Space intended
    r.Filters = JSON.stringify(r.Filters);
    r.Descending = r.Descending ? 'TRUE' : 'FALSE';
    r['Include Today'] = r['Include Today'] ? 'TRUE' : 'FALSE';
    r['Show Header'] = r['Show Header'] ? 'TRUE' : 'FALSE';
    r['Show Header Columns'] = r['Show Header Columns'] ? 'TRUE' : 'FALSE';
    r['Show All Time'] = r['Show All Time'] ? 'TRUE' : 'FALSE';
    r['Show No Data'] = r['Show No Data'] ? 'TRUE' : 'FALSE';
    r['Show Grid Lines'] = r['Show Grid Lines'] ? 'TRUE' : 'FALSE';
    r['Show Readable Dates'] = r['Show Readable Dates'] ? 'TRUE' : 'FALSE';

    return CONFIG_TITLES.map(t => r[t]);
  }

  // Document properties

  async getSpreadsheetId() {
    // Use the combination of user ID (from the document URL) and the ID of the config sheet as a unique identifier of the workbook

    const spreadsheetId = 'excel';
    return spreadsheetId;
  }

  async getConfigSheetId() {
    let sheetId = '';
    const sheet: Excel.Worksheet = await this.getReportsSheet();

    await Excel.run(async context => {
      // Get config sheet

      sheet.load('id');
      await context.sync();
      sheetId = sheet.id;
    });

    return sheetId;
  }

  async getSpreadsheetName() {
    const spreadsheetName = '';
    return spreadsheetName;
  }

  async getSpreadsheetOwner() {
    const spreadsheetOwner = '';
    return spreadsheetOwner;
  }

  async getSpreadsheetEditors() {
    const spreadsheetEditors = '';
    return spreadsheetEditors;
  }

  async getSheetNames() {
    return [];
  }

  // Scheduled refresh (not implemented for Excel)

  async getSchedledRefresh(spreadsheetId: string) {
    const scheduleInfo = 'none';
    return scheduleInfo;
  }

  async setSchedledRefresh(
    spreadsheetId: string,
    organizationId: string,
    schedule: string,
    timezoneName: string,
    apiKey: string,
    emailConfig: any
  ) {
    const triggerId = '';
    return triggerId;
  }

  async testSchedledRefresh(triggerId: string) {
    return triggerId;
  }

  // Create and delete sheets

  async createSheet(sheetName: string) {
    // Create sheet if it does not exist

    const sheet = null;

    try {
      await Excel.run(async context => {
        const dataSheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
        await context.sync();

        if (dataSheet.isNullObject) {
          const dataSheetNew = context.workbook.worksheets.add(sheetName);
          dataSheetNew.load('name, position');
          await context.sync();
        }
      });
    } catch (error) {
      console.log(error);
    }

    return sheet;
  }

  async deleteSheet(sheetName: string) {
    // Delete sheet if it exist

    const sheet = null;

    try {
      await Excel.run(async context => {
        const dataSheet = context.workbook.worksheets.getItemOrNullObject(sheetName);
        await context.sync();

        if (!dataSheet.isNullObject) {
          dataSheet.delete();
          await context.sync();
        }
      });
    } catch (error) {
      console.log(error);
    }

    return sheet;
  }

  // Template

  async deleteSheetsDashboard(sheetsExclude: string[]) {
    return; // Can only be done in Google Sheets
  }

  async addTemplateMerged(sheetNameMerged: string, formulaTotals: string): Promise<void> {
    return; // Can only be done in Google Sheets
  }

  async copySheet(
    spreadsheetIdSource: string,
    spreadsheetIdDestination: string,
    sheetsInclude: string[],
    sheetsExclude: string[]
  ): Promise<void> {
    return; // Can only be done in Google Sheets
  }

  async getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]): Promise<any> {
    return; // Can only be done in Google Sheets
  }

  async setChartRanges(sheetName: string, chartRanges: any): Promise<void> {
    return; // Can only be done in Google Sheets
  }

  // Testing

  async testReports() {
    // Test Excel interactin

    try {
      await Excel.run(async context => {
        // Get sheets

        const sheets = context.workbook.worksheets;
        sheets.load('items/name');
        await context.sync();

        sheets.items.forEach(sheetTest => {
          console.log(sheetTest.name);
        });
      });
    } catch (error) {
      console.log(error);
    }

    // Test get report sheet

    const sheet = await this.getReportsSheet();
    console.log(sheet);

    // Test get reports

    const reports = await this.getReportsList();
    console.log(reports);

    // Test set reports

    await this.setReports(reports);

    // Test add report

    await this.addReport(
      'PMA_test1',
      'PMA_test1 name',
      'Sheet1',
      'A1',
      'facebook_ads',
      'LythOlpWZHzQFv6XPeRV',
      'facebook-1580411788887233',
      {
        currency: '',
        account: 'act_776524575746118',
        action_attribution_windows: '',
      },
      ['date', 'impressions', 'spend', 'reach'],
      [],
      {conditionGroups: []},
      {
        start: new Date(2020, 3, 3),
        end: new Date(2020, 3, 5),
        predefinedRangeName: 'Last month',
        isIncludeToday: true,
      },
      {
        limit: 50,
        orderBy: 'date',
        descending: true,
        showHeader: true,
        showHeaderColumns: true,
        showAllTimeValues: false,
        showNoData: true,
        showGridLines: true,
        showReadableDates: true,
      },
      '{}'
    );
  }
}
