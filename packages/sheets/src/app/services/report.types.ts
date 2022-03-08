// Report configuration

export interface DateRange {
  start: string | Date;
  end: string | Date;
  predefinedRangeName: string;
  isIncludeToday: boolean;
}

export interface ReportOptions {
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

export interface FilterField {
  type: string; // Same as values of schema.semanticType: ['NUMBER', 'TEXT', 'CURRENCY', 'PERCENT', 'YEAR_MONTH_DAY']
  name: string;
  label: string;
  description: string;
}

export interface FilterCondition {
  name: string;
  field: FilterField;
  operator: string; // ['equal', 'startsWith', 'contains', 'isWhiteSpace', 'regexMatch, 'regexMatchSensitive', 'in'] for TEXT type and ['=', '>', '>=', '<', '<='] for OTHER types
  value: any;
}

export interface ReportFilter {
  behaviorIncludeExclude: string;
  behaviorAndOr: string;
  conditions: FilterCondition[];
}

// Report

export interface Report {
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

// Report sheet headers

export const CONFIG_TITLES = [
  'ID', 'Name',
  'Sheet', 'Cell',
  'Connector ID', 'Organization ID', 'Account ID',
  'Configuration', 'Fields', 'Field Names', 'Filters',
  'Start Date', 'End Date', 'Date Range Name', 'Include Today',
  'Order By', 'Descending', 'Limit', 'Show Header', 'Show Header Columns', 'Show All Time', 'Show No Data', 'Show Grid Lines', 'Show Readable Dates',
  'Friendly', 'Execution ID', 'Error', 'Template ID'
];
