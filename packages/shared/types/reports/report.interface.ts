export type ReportStatus = 'active' | 'hidden';
export type ExecutionSource = 'datastudio' | 'sheets' | 'excel' | 'export';

export interface ReportGroup {
  organizationId: string;
  groupName: string;
}

export interface ReportDateRange {
  dateRangeName: string;
  dateStart: string;
  dateEnd: string;
  isIncludeToday: boolean;
}

export interface ReportOptions {
  limit: number;
  orderBy: string;
  descending: boolean;
  showHeader: boolean;
  showHeaderColumns: boolean;
  showAllTimeValues: boolean;
  showNoData: boolean;
  showGridLines: boolean;
  showReadableDates: boolean;
}

export interface ReportExecution<Time = Date> {
  date: Time;
  executionSource: ExecutionSource;
  executionId: string;
  exportId?: string;
  message: string;
  isError: boolean;
}

export interface Report {
  groupId: string;
  userId: string;
  name: string;
  connector: string;
  accountId: string;
  dateRange: ReportDateRange;
  config: any;
  fields: string[];
  filters: any;
  options: ReportOptions;
  friendly: any;
  status: ReportStatus;
  logs: ReportExecution<Date>[];
}
