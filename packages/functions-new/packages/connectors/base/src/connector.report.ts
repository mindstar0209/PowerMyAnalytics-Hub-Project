import {readableName} from '../../../../../utils/snake-to-camel/readable-name';

export abstract class ConnectorReport {
  abstract readonly type: string;
  readonly title = readableName(this.type);

  readonly dateColumns: string[] = ['date']; // Allowed date columns. The first is default.

  readonly isCache: boolean = true;  // Save cache for this report in the database
  readonly isLive: boolean = true;  // Allow live requests for this report if needed

  readonly isOverrideDb: boolean = true;  // Should override data from database by date range?
  readonly isBackfill: boolean = true;  // Allow user to backfill this report?

  readonly isDateRangeExclusive: boolean = false; // Reporting a date range doesn't include the last day

  readonly maxReportDays: number = 60; // Date range longer than this number of days will cause a split
  readonly defaultBackfillDays?: number; // To override the system wide task days default

  readonly asyncPollingWait: number = 1000; // For asynchronous tasks, how long to wait between polling
}

export abstract class LifetimeConnectorReport extends ConnectorReport {
  abstract readonly groupKeys: string[];

  readonly maxReportDays = Infinity;
  readonly isInterpolateMissingData: boolean = true;
}

export abstract class DateInvariantConnectorReport extends ConnectorReport {
  readonly maxReportDays = Infinity;
}

