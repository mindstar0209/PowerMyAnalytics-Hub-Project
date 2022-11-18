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

export interface Report {
  ID: string;
  Name: string;
  Sheet: string;
  Cell: string;
  'Connector ID': string;
  'Organization ID': string;
  'Account ID': string;
  Configuration: any;
  Fields: string[];
  'Field Names': string[];
  Filters: any;
  'Start Date': string;
  'End Date': string;
  'Date Range Name': string;
  'Include Today': boolean;
  'Order By': string;
  Descending: boolean;
  Limit: number;
  'Show Header': boolean;
  'Show Header Columns': boolean;
  'Show All Time': boolean;
  'Show No Data': boolean;
  'Show Grid Lines': boolean;
  'Show Readable Dates': boolean;
  Friendly: string;
  'Execution ID': string;
  Error: string;
  'Template ID': string;
}

export const CONFIG_TITLES = [
  'ID',
  'Name',
  'Sheet',
  'Cell',
  'Connector ID',
  'Organization ID',
  'Account ID',
  'Configuration',
  'Fields',
  'Field Names',
  'Filters',
  'Start Date',
  'End Date',
  'Date Range Name',
  'Include Today',
  'Order By',
  'Descending',
  'Limit',
  'Show Header',
  'Show Header Columns',
  'Show All Time',
  'Show No Data',
  'Show Grid Lines',
  'Show Readable Dates',
  'Friendly',
  'Execution ID',
  'Error',
  'Template ID',
];

export interface ReportFilterDocument {
  organizationId: string;
  connector: string;
  id: string;
  name: string;
  filterJson: string;
}
