import {Injectable} from '@angular/core';
import {PMAService} from '../services/pma.service.interface';
import {DateRange, ReportOptions, Report, ReportFilter} from './report.types';
import {APIDataModel} from '../store/api-data/api-data.state';
import { Subject } from 'rxjs';

// Report service abstraction

@Injectable({
    providedIn: 'root'
})
export abstract class ReportsService {
    sheetPmaConfig = 'PMA Config';
    reportList: Report[] = [];

    rangeReports = "A1:Y99";
    rangeCurrent: string = '';
    
    constructor() {}

    // Communicate changes in range selection to the app

    rangeChangedSource = new Subject<string>();
    rangeChanged$ = this.rangeChangedSource.asObservable();

    // Report list

    abstract async refreshReportsList(): Promise<void>;
    abstract async getReportsList(spreadsheetId: string): Promise<Report[]>;
    abstract async getSheetName(): Promise<string>;
    abstract async getSheetRange(): Promise<string>;
    
    // Report validation

    abstract async sheetExists(sheetName: string): Promise<boolean>;
    abstract async validateReportCreate(fieldsCount: number): Promise<string>;
    abstract async validateReportUpdate(id: string, reportAddress: string, fieldsCount: number): Promise<string>;
    abstract async validateReportMove(id: string, reportAddress: string, fieldsCount: number): Promise<string>;
    abstract async validateReportLocation(sheetName: string, cellName: string): Promise<string>;

    // Report actions

    abstract async removeReport(id: string): Promise<void>;
    abstract async removeReportsForTemplate(): Promise<void>;
    abstract async duplicateReport(id: string, sheetName: string, cellName: string, reportId: string): Promise<void>;
    abstract async moveReport(id: string, sheetName: string, cellName: string): Promise<void>;
    abstract async refreshReports(id: string): Promise<any[]>;
    
    abstract async addReport(
        id: string, name: string,
        sheet: string, cell: string,
        connector: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter,
        dateRange: DateRange, options: ReportOptions, friendly: string): Promise<void>;

    abstract async addReports(reports: Report[]);

    abstract async updateReport(
        id: string, name: string,
        sheet: string, cell: string,
        connector: string, organizationId: string, accountId: string,
        config: any, fields: string[], fieldNames: string[], filters: ReportFilter,
        dateRange: DateRange, options: ReportOptions, friendly: string, templateId: string): Promise<void>;
    
    abstract async updateReportTemplateDateRange(dateRange: DateRange): Promise<void>;
    abstract async updateReportResult(id: string, executionId: string, error: string): Promise<void>;

    abstract async addReportIsOverlap(id: string, reportAddress: string, columnsCount: number): Promise<Report>;

    abstract addReportIsOverlapCompare(
        startColumn: number, endColumn: number,
        startColumnExisting: number, endColumnExisting: number): boolean;
    
    // Helper methods

    formatDate(date: string|Date) {
        if (typeof date === "string") {
            return date;
        }

        let day = String(date.getDate());
        day = day.length === 1 ? "0"+day : day;
        let month = String(date.getMonth()+1);
        month = month.length === 1 ? "0"+month: month;
    
        return [date.getFullYear(), month, day].join("-");
    }

    getReportFriendly(
        isTemplate: boolean, apiData: APIDataModel, templateDataAccounts: any[], templateDataConfig: any[],
        connector: string, organizationId: string, accountId: string, config: any, fields: string[], fieldOrder: string, filters: any): string {
        // Get friendly report info as a JSON string
    
        let accountConfigLabel = '';
        let fieldsMetric = [];
        let fieldsDimension = [];
        let fieldOrderBy = '';
    
        if (isTemplate) {
            //console.log('Template friendly:', apiData, templateDataAccounts, templateDataConfig);
        }

        try {
            // Connectors, organizations

            const connectorObject = apiData.connectors.find(c => c.type == connector);
            const organization = apiData.organizations.find(c => c.id == organizationId);

            // Account

            let account;
            if (isTemplate) {
                account = templateDataAccounts.find(a => a.id == accountId);
            }
            else {
                account = apiData.accounts.find(a => a.id == accountId);
            }

            // Config (account)

            let accountConfigObject;
            let accountConfigName;
            if (isTemplate) {
                accountConfigObject = templateDataConfig.find(c => c.name.indexOf('account') > -1);
            }
            else {
                accountConfigObject = apiData.config.find(c => c.name.indexOf('account') > -1);
            }

            try {
                if (accountConfigObject) {
                    accountConfigName = accountConfigObject.name;
                    //console.log('Friendly config:', apiData.config, accountConfigObject, accountConfigName, config);

                    if (Array.isArray(config.account)) {
                        config[accountConfigName].forEach(accountValue => {
                            const accountConfig = accountConfigObject.options.find(o => o.value == accountValue);
                            if (accountConfig) {
                                if (accountConfigLabel != '') {
                                    accountConfigLabel = accountConfigLabel + ', ';
                                }

                                accountConfigLabel = accountConfigLabel + accountConfig.label;
                            }
                        });
                    }
                    else {
                        const accountConfig = accountConfigObject.options.find(o => o.value == config[accountConfigName]);
                        accountConfigLabel = accountConfig.label;
                    }
                }
            } catch(e) {
                console.log('Friendly config exception:', e);
            }

            //console.log('Template friendly account, config:', accountId, account, accountConfigObject, config.account, accountConfig);

            // Fields (remove tables)

            if (isTemplate) {
                // Template fields don't have friendly names because I never fetched the API data for fields

                fieldsMetric = fields.slice(1, fields.length);
                fieldsDimension = [fields[0]];
                fieldOrderBy = fields[0];
            }
            else {
                fields.forEach(fieldName => {
                    let fieldFound = apiData.schema.find(f => f.name == fieldName && f.semantics.conceptType == "METRIC");
                    if (fieldFound) {
                        fieldsMetric.push(this.cleanFieldName(fieldFound));
                    }
                });

                fields.forEach(fieldName => {
                    let fieldFound = apiData.schema.find(f => f.name == fieldName && f.semantics.conceptType == "DIMENSION");
                    if (fieldFound) {
                        fieldsDimension.push(this.cleanFieldName(fieldFound));
                    }
                });

                let fieldFound = apiData.schema.find(f => f.name == fieldOrder && f.semantics.conceptType == "DIMENSION");
                if (fieldFound) {
                    fieldOrderBy = this.cleanFieldName(fieldFound);
                }
            }

            // Filters

            let filtersInfo = '';
            if (filters && filters.conditions && filters.conditions.length > 0) {
              filtersInfo = (filters.behaviorIncludeExclude === 'include' ? 'Include data' : 'Exclude data') + ' based on fields: ';
              filtersInfo = filtersInfo + filters.conditions.map(c => c.field.label).join(', ');
            }

            // Friendly object

            const friendlyObject = {
                connector: connectorObject.title,
                organization: organization.name,
                account: account.displayName,
                accountConfig: accountConfigLabel,
                fieldsMetric: fieldsMetric,
                fieldsDimension: fieldsDimension,
                fieldOrderBy: fieldOrderBy,
                filters: filtersInfo
            }

            //console.log('Friendly:', friendlyObject, JSON.stringify(friendlyObject));
            return JSON.stringify(friendlyObject);
        }
        catch(e) {
            console.log('getReportFriendly error', e);
            return '{}';
        }
    }

    cleanFieldName(field: any) {
        return (field.label.indexOf('(') > 0 ? field.label.split(' (').slice(0, -1).join(' (') : field.label)
            .replace(' [collection]', '');
    }

    refreshReportsPrepareResults(refresh_what: string, results: any) {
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
            }
            else {
                successCount++;
            }

            if (result.message !== '') {
                message = message + result.reportName + ': ' + result.message + '\n\n';
            }
        });

        // Build result message
        if (!isError) {
            // No errors occurred, but include non-error messages
            messageFinal = (refresh_what == 'all') ? 'All reports refreshed' : 'Report refreshed';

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
            isSnackbarRequireClose: isSnackbarRequireClose
        }
    }

    // Excel-specfic methods

    async getOfficePlatform(): Promise<string> { return ''; }

    // Document properties

    abstract async getSpreadsheetId(): Promise<string>;
    abstract async getConfigSheetId(): Promise<string>;
    abstract async getSpreadsheetName(): Promise<string>;
    abstract async getSpreadsheetOwner(): Promise<string>;
    abstract async getSpreadsheetEditors(): Promise<string>;
    abstract async getSheetNames(): Promise<string[]>;
    
    // Scheduled refresh (Sheets only)

    abstract async getSchedledRefresh(spreadsheetId: string): Promise<any>;
    abstract async setSchedledRefresh(spreadsheetId: string, organizationId: string, schedule: string, timezoneName: string, apiKey: string, emailConfig: any): Promise<string>;
    abstract async testSchedledRefresh(triggerId: string): Promise<string>;

    // Create and delete sheets
  
    abstract async createSheet(sheetName: string): Promise<any>;
    abstract async deleteSheet(sheetName: string): Promise<any>;

    // Templates (Google Sheets only)

    abstract async deleteSheetsDashboard(sheetsExclude: string[]);
    abstract async addTemplateMerged(sheetNameMerged: string, formulaTotals: string): Promise<void>;

    abstract async copySheet(spreadsheetIdSource: string, spreadsheetIdDestination: string, sheetsInclude: string[], sheetsExclude: string[]): Promise<void>;
    abstract async getChartRanges(spreadsheetIdSource: string, sheetsExclude: string[]): Promise<any>;
    abstract async setChartRanges(sheetName: string, chartRanges: any): Promise<void>;
}
