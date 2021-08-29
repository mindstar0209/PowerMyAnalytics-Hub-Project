import {ConfigItem} from '@pma/shared/types/connector';
import {Dictionary} from '../../../../../../../shared/interfaces/dictionary.interface';

export interface ConnectorReportJoin {
  keys: string[];
  canUseQuery?: boolean; // get all without using specifics ids
  isUnique?: boolean; // 1 row per key in joined table
  onlyLastRow?: boolean;
  filters?: string[][];
}

export abstract class ConnectorReport {
  abstract readonly type: string;
  // readonly title = readableName(this.type); TODO
  readonly title!: string;

  readonly dateColumns: string[] = ['date']; // Allowed date columns. The first is default.

  readonly isCache: boolean = true;  // Save cache for this report in the database
  readonly isLive: boolean = true;  // Allow live requests for this report if needed

  readonly isOverrideDb: boolean = true;  // Should override data from database by date range?
  readonly isBackfill: boolean = true;  // Allow user to backfill this report?

  readonly isDateRangeExclusive: boolean = false; // Reporting a date range doesn't include the last day

  readonly maxReportDays: number = 60; // Date range longer than this number of days will cause a split
  readonly defaultBackfillDays?: number; // To override the system wide task days default

  readonly asyncPollingWait: number = 1000; // For asynchronous tasks, how long to wait between polling

  readonly joins: Dictionary<ConnectorReportJoin> = {}; // Which other reports this joins to. Must connect Acyclically.

  datesConfig(): ConfigItem | null {
    if (this.dateColumns.length <= 1) {
      return null;
    }

    return {
      type: 'SELECT_SINGLE',
      name: `date_${this.type}`,
      displayName: `${this.title} Date`,
      helpText: `What date to go by when reporting ${this.title}`,
      integrations: {ga: false},
      options: this.dateColumns.map((field, i) => ({label: field, value: i == 0 ? '' : field})),
      parameterControl: {allowOverride: true}
    };
  }
}

export abstract class LifetimeConnectorReport extends ConnectorReport {
  readonly snapshotDateColumn: string = 'date'; // The date the data snapshot was captured on
  abstract readonly groupKeys: string[];

  readonly maxReportDays = Infinity;
  readonly isInterpolateMissingData: boolean = true;
}

export abstract class DateInvariantConnectorReport extends ConnectorReport {
  readonly maxReportDays = Infinity;
}

