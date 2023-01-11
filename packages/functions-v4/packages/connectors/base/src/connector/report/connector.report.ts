import {ConfigItem} from '@pma/shared/types/connector';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ProviderAccount} from '@pma/shared/types/account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {
  AsyncComplexResponse,
  DataResponse,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '../../data-response/data-response';
import {ProviderAccountDocument} from '../../account.document';
import {
  ReportDataConfig,
  ReportFilters,
} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {
  NotImplementedError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
} from '@pma-functions/shared/src/errors';
import {dayTime, timezoneDate} from '@pma/shared/utils/date/date';
import {ReportParams} from '../reporter/connector.reporter.schema';
import * as httpErrors from 'http-errors';
import {wait} from '@pma/shared/utils/wait/wait';
import {escapeDBString} from '@pma-functions/shared/src/escape-db-string/escape-db-string';

const md5 = require('js-md5');

export interface ConnectorReportJoin {
  keys: string[];
  canUseQuery?: boolean; // get all without using specifics ids
  isUnique?: boolean; // 1 row per key in joined table
  onlyLastRow?: boolean;
  filters?: string[][];
}

export abstract class ConnectorReport<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  S extends ReportDataConfig = ReportDataConfig
> {
  abstract readonly type: string;
  // readonly title = readableName(this.type); TODO
  readonly title!: string;

  readonly dateColumns: string[] = ['date']; // Allowed date columns. The first is default.

  readonly isCache: boolean = true; // Save cache for this report in the database
  readonly tasksIncludeQuery: boolean = true; // Do we include the query in the DB or not

  isLive = true; // Allow live requests for this report if needed

  readonly isOverrideDb: boolean = true; // Should override data from database by date range?
  readonly isBackfill: boolean = true; // Allow user to backfill this report?

  readonly isDateRangeExclusive: boolean = false; // Reporting a date range doesn't include the last day
  readonly isQueriesOptional: boolean = false; // Should not error without queries matching requested config?
  readonly queriesGroupKeys!: string[]; // Group multiple queries by a shared key

  readonly maxReportDays: number = 60; // Date range longer than this number of days will cause a split
  readonly defaultBackfillDays: number = 7; // To override the system wide task days default
  readonly taskTimes = new Set<number>([0]);

  readonly asyncPollingWait: number = 1000; // For asynchronous tasks, how long to wait between polling

  readonly joins: Dictionary<ConnectorReportJoin> = {}; // Which other reports this joins to. Must connect Acyclically.
  children: string[] | undefined;

  dataAvailabilityDescription = 'Date dependent report';
  dataAvailabilityDays: DateRange<number> = {
    start: 0,
    end: Infinity,
  };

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
      parameterControl: {allowOverride: true},
    };
  }

  async report(account: T, dateRange: DateRange, config: S): Promise<DataResponse> {
    return new DataResponse([]);
  }

  // In the case where data is asynchronous
  async syncAsyncReportData(account_: T, dateRange: DateRange, config: S, reportInfo: any): Promise<DataResponse> {
    const account = account_;

    let reportStatus: any;
    do {
      console.info('Polling report', reportInfo);

      // account = await this.provider.getAccountByData(account_); // Refresh token if needed
      try {
        reportStatus = await this.asyncReportStatus(account, dateRange, config, reportInfo);

        if (reportStatus instanceof DataResponse) {
          return reportStatus;
        }
      } catch (e) {
        // In case of reset task, go into a recursion loop
        if (e instanceof TryAgainSoonResetAuxiliaryError) {
          return new DataResponse(await this.syncData(account, dateRange, config));
        }
        if (!(e instanceof TryAgainSoonError)) {
          throw e;
        }
      }

      await wait(this.asyncPollingWait);
    } while (!reportStatus);

    console.info('Getting Report Data', reportStatus);
    // account = await this.provider.getAccountByData(account); // Refresh token if needed
    return this.asyncReportData(account, dateRange, config, reportInfo, reportStatus);
  }

  // Synchronize the process of asynchronous report by creating the report, polling its status, and finally downloading it
  async syncData(account: T, dateRange: DateRange, config: S, asyncData?: any): Promise<any[]> {
    const report: DataResponse = asyncData
      ? await this.syncAsyncReportData(account, dateRange, config, asyncData)
      : await this.report(account, dateRange, config);

    // For debugging help
    if (Array.isArray(report)) {
      throw new httpErrors.InternalServerError('reportData returned an array');
    }

    // Data may be a generator
    console.log('report', report.data);
    const data: any[] = Array.from(report.data);
    console.log('report', data);

    if (report.extras.length === 0) {
      return data;
    }

    const extraData: any[][] = await Promise.all(
      report.extras.map(async extra => {
        if (extra instanceof AsyncComplexResponse) {
          return this.syncData(account, dateRange, config, extra.data);
        } else if (extra instanceof PaginationComplexResponse) {
          return this.syncData(account, dateRange, {...config, page: extra.page}, asyncData);
        } else if (extra instanceof DateSplitComplexResponse) {
          const newAsyncData = extra.resetAsync ? undefined : asyncData;
          return this.syncData(account, {...dateRange, start: extra.start, end: extra.end}, config, newAsyncData);
        } else {
          throw new httpErrors.InternalServerError('Unhandled async response type');
        }
      })
    );

    return data.concat(...extraData);
  }

  async asyncReportStatus(account: T, dateRange: DateRange, config: S, reportInfo: any): Promise<any> {
    throw new NotImplementedError();
  }

  async asyncReportData(
    account: T,
    dateRange: DateRange,
    config: S,
    reportInfo: any,
    reportStatus: any
  ): Promise<DataResponse> {
    throw new NotImplementedError();
  }

  protected isQueryUsed(account: T, query: Dictionary, mainKeys: string[]): boolean {
    if (!account.organizations) {
      return false;
    }

    const usage: Dictionary<string> = account.usage && this.type in account.usage ? account.usage[this.type] : {};
    if (Object.keys(usage).length === 0) {
      return false;
    }

    // For connectors where only the main account is used
    if (mainKeys.length === 0) {
      return escapeDBString(account.id) in usage;
    }

    // For connectors with a main key
    const cmk = mainKeys[0];
    if (!query[cmk] || escapeDBString(query[cmk]) in usage) {
      return true;
    }

    return false;
  }

  periodicQueries(account: T, mainKeys: string[]) {
    const queries: any[] = [];

    for (const query of this.queries(account)) {
      const timezone = query.timezone ?? account.timezone ?? 'UTC';
      const hour = timezoneDate(timezone).getHours();
      if (!this.taskTimes.has(hour)) {
        continue;
      }

      if (!this.isQueryUsed(account, query, mainKeys)) {
        continue;
      }

      if (query.timezone) {
        delete query.timezone;
      }
      queries.push(query);
    }

    return queries;
  }

  queries(account: ProviderAccount): Dictionary[] {
    return [{account_id: account.id}];
  }

  reportQueries(account: ProviderAccount): Dictionary[] {
    return this.queries(account);
  }

  /** Chunk functions for scheduler **/

  chunkId(chunk: Dictionary[]): string {
    return md5(JSON.stringify(chunk));
  }

  chunkDateRange(chunk: Dictionary[]): DateRange {
    if (this instanceof DateInvariantConnectorReport) {
      return {
        start: new Date(0),
        end: new Date(Date.now() + dayTime),
      };
    }

    const [dateColumn] = this.dateColumns;
    const dates = chunk.map(d => new Date(d[dateColumn]).getTime());
    return {
      start: new Date(dates.reduce((a, b) => Math.min(a, b), Infinity)), // Min date - Math.min causes call stack exceeded
      end: new Date(dates.reduce((a, b) => Math.max(a, b), -Infinity)), // Max date - Math.max causes call stack exceeded
    };
  }

  /** For data requests **/

  requestSetup(params: ReportParams) {
    return;
  }

  filters(config: S): ReportFilters | undefined {
    return undefined;
  }

  groupQueries(queries: Dictionary[]): Dictionary[] {
    if (!this.queriesGroupKeys) {
      return queries;
    }

    // Group all queries with the same keys
    const index = (q: Dictionary) => this.queriesGroupKeys.map(k => q[k]).join('_');
    const queriesIndex: Dictionary<Dictionary[]> = {};
    queries.forEach(q => {
      const idx = index(q);
      if (!(idx in queriesIndex)) {
        queriesIndex[idx] = [];
      }
      queriesIndex[idx].push(q);
    });

    // Create a new query, with keys as strings, and other values as arrays
    return Object.values(queriesIndex).map(v => {
      const query: Dictionary = {};
      v.forEach(subQuery => {
        Object.entries(subQuery).forEach(([qK, qV]) => {
          if (this.queriesGroupKeys.indexOf(qK) > -1) {
            query[qK] = qV;
          } else {
            if (!(qK in query)) {
              query[qK] = [];
            }
            query[qK].push(qV);
          }
        });
      });
      return query;
    });
  }
}

export abstract class LifetimeConnectorReport<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  S extends ReportDataConfig = ReportDataConfig
> extends ConnectorReport<T, S> {
  readonly snapshotDateColumn: string = 'date'; // The date the data snapshot was captured on
  abstract readonly groupKeys: string[];
  readonly isOnlyLastDay: boolean = false;
  readonly interpolate: boolean = true;

  readonly maxReportDays = Infinity;
  readonly isInterpolateMissingData: boolean = true;

  dataAvailabilityDescription = 'Lifetime report - data is a snapshot of the current state';
  dataAvailabilityDays = {start: 0, end: 0};

  chunkId(chunk: Dictionary[]): string {
    const keysValue = this.groupKeys.map(k => chunk.map(c => c[k]));
    return md5(JSON.stringify(keysValue));
  }
}

export function dateInvariantDecorator(constructor: any) {
  constructor.maxReportDays = Infinity;

  constructor.dataAvailabilityDescription = 'Report is invariant to date';
  constructor.dataAvailabilityDays = {start: 0, end: Infinity};

  constructor.chunkDateRange = function (chunk: Dictionary[]): DateRange {
    return {
      start: new Date(0),
      end: new Date(Date.now() + dayTime),
    };
  };
}

@dateInvariantDecorator
export abstract class DateInvariantConnectorReport<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  S extends ReportDataConfig = ReportDataConfig
> extends ConnectorReport<T, S> {}
