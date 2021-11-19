import {Injectable} from '@angular/core';
import {DateRange, ReportOptions, ReportFilter, Report} from './report.types';
import {PMAService} from '../services/pma.service.interface';
import {ReportsServiceMicrosoftExcel} from './reports.service.excel';

// Implement Reports service for Hub

@Injectable({
    providedIn: 'root'
  })
  export class ReportsServiceHub extends ReportsServiceMicrosoftExcel {
    
    constructor(public pmaService: PMAService) {
        super(pmaService);
        this.initialize();
    }

    async initialize() {
        await this.refreshReportsList();
    }

    // Report list

    async getReportsList(spreadsheetId: string = '') {
        // Get a list of reports from local storage

        let reports: Report[] = [];

        let reportsStorage = localStorage.getItem('pma-reports');
        if (reportsStorage) {
            reports = JSON.parse(reportsStorage);
        }

        // Ensure newer report properties are defined

        reports.forEach(obj => {
            if (obj['Name'] == undefined) {
                obj['Name'] = 'Unnamed';
            }

            if (obj['Field Names'] == undefined) {
                obj['Field Names'] = [];
            }

            if (obj['Configuration'] == undefined) {
                obj['Configuration'] = {};
            }
   
            if (obj['Filters'] == undefined) {
                obj['Filters'] = { behaviorIncludeExclude: 'include', behaviorAndOr: 'and', conditions: []};
            }

            if (obj['Limit'] == undefined) {
                obj['Limit'] = 100;
            }

            if (obj['Include Today'] == undefined) {
                obj['Include Today'] = false;
            }

            if (obj['Date Range Name'] == undefined) {
                obj['Date Range Name'] = 'Custom';
            }

            if (obj['Show Header'] == undefined) {
                obj['Show Header'] = true;
            }

            if (obj['Show Header Columns'] == undefined) {
                obj['Show Header Columns'] = true;
            }

            if (obj['Show All Time'] == undefined) {
                obj['Show All Time'] = false;
            }

            if (obj['Friendly'] == undefined) {
                obj['Friendly'] = '';
            }

            if (obj['Execution ID'] == undefined) {
                obj['Execution ID'] = ' '; // Space intended
            }

            if (obj['Error'] == undefined) {
                obj['Error'] = ' '; // Space intended
            }

            if (obj['Template ID'] == undefined) {
                obj['Template ID'] = ' '; // Space intended
            }
        });
        
        //console.log('Get reports from storage:', reports);
        return Promise.resolve(reports);
    }

    async setReports(reports: Report[]) {
        // Write the reports to local storage
        // On Windows this file is relative to the user at "\AppData\Local\Google\Chrome\User Data\Default\Local Storage"

        try {
            const reportsJson = JSON.stringify(reports);
            localStorage.setItem('pma-reports', reportsJson);
            //console.log('Set reports in storage as JSON:', reportsJson);
        } catch (error) {
            console.log(error);
        }
    }

    // Report validation

    async getSheetName() {
        // Get current worksheet name
        let sheetName = 'hub';
        return sheetName;
    }

    async getSheetRange() {
        // Get selected range, including the sheet name
        let rangeSelected = 'hub';
        return rangeSelected;
    }
    
    async sheetExists(sheetName: string) {
        // Verify sheets with given name exists
        let sheetExists = true;
        return sheetExists;
    }

    async validateReportCreate(fieldsCount: number) {
        let validationMessage = '';
        return validationMessage;
    }

    async validateReportUpdate(id: string, reportAddress: string, fieldsCount: number) {
        let validationMessage = '';
        return validationMessage;
    }

    async validateReportMove(id: string, reportAddress: string, fieldsCount: number) {
      let validationMessage = '';
      return validationMessage;
    }

    async validateReportLocation(sheetName: string, cellName: string) {
        let validationMessage = '';
        return validationMessage;
    }

    // Report create/edit

    async updateReport(
        id: string, name: string,
        sheet: string, cell: string,
        connector: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter, dateRange: DateRange, options: ReportOptions, friendly: string, templateId: string) {

        const stringDateRange = {
            start: dateRange.start instanceof Date ? this.pmaService.getStringFromDate(dateRange.start) : dateRange.start.substr(0, 10),
            end: dateRange.end instanceof Date ? this.pmaService.getStringFromDate(dateRange.end) : dateRange.end.substr(0, 10)
        };

        const reportUpdated = {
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
            'Show All Time':  options.showAllTimeValues,
            'Friendly': friendly,
            'Execution ID': ' ',
            'Error': ' ',
            'Template ID': templateId
        } as Report;

        let reports: Report[] = await this.getReportsList();
        
        const index = reports.findIndex(r => r.ID == id);
        if (index > -1) {
            reports[index] = reportUpdated;
            await this.setReports(reports);
        }
    }

    async updateReportTemplateDateRange(dateRange: DateRange): Promise<void> {
        // Hub doesn't have templates
    }

    async updateReportResult(reportId: string, executionId: string, error: string) {
      // Update the report execution results

      const reports: Report[] = await this.getReportsList();
    
      let report = reports.find(r => r.ID === reportId);
      if (report) {
        report['Execution ID'] = executionId;
        report['Error'] = error;

        await this.setReports(reports);
      }
    }

    async moveReport(id: string, sheetName: string, cellName: string) {
    }

    async addReportIsOverlap(id: string, reportAddress: string, columnsCount: number) {
        return null;
    }

    // Document properties

    async getOfficePlatform() {
        const platform = 'hub';
        return platform;
    }

    async getSpreadsheetId() {
        const spreadsheetId = 'hub';
        return spreadsheetId;
    }

    async getConfigSheetId() {
        const sheetId = '';
        return sheetId;
    }

    // Create and delete sheets

    async createSheet(sheetName: string) {
        var sheet = null;
        return sheet;
    }

    async deleteSheet(sheetName: string) {
        return;
    }

    // Template

    async deleteSheetsDashboard(sheetsExclude: string[]) {
        // Templates are not implemented for 'hub'
        return;
    }
  
    async addTemplateMerged(sheetNameMerged: string, formulaTotals: string): Promise<void> {
        // Templates are not implemented for 'hub'
        return;
    }

    async copySheet(spreadsheetIdSource: string, spreadsheetIdDestination: string, sheetsInclude: string[], sheetsExclude: string[]): Promise<void> {
        // Templates are not implemented for 'hub'
        return;
    }

    async getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]): Promise<any> {
        return; // Can only be done in Google Sheets
    }

    async setChartRanges(sheetName: string, chartRanges: any): Promise<void> {
        return; // Can only be done in Google Sheets
    }
}
