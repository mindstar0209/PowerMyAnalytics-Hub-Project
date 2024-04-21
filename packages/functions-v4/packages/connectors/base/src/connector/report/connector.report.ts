import {ConfigItem} from '@pma/shared/types/connector';
import {Dictionary, TypedDictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ProviderAccount} from '@pma/shared/types/account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {
  AsyncComplexResponse,
  DataResponse, DataTypeEnum,
  DateSplitComplexResponse,
  PaginationComplexResponse,
} from '../../data-response/data-response';
import {ProviderAccountDocument} from '../../account.document';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {
  NotImplementedError,
  TryAgainSoonError,
  TryAgainSoonResetAuxiliaryError,
} from '@pma-functions/shared/src/errors';
import {timezoneDate} from '@pma/shared/utils/date/date';
import {ReportParams} from '../reporter/connector.reporter.schema';
import * as httpErrors from 'http-errors';
import {wait} from '@pma/shared/utils/wait/wait';
import {escapeDBString} from '@pma-functions/shared/src/escape-db-string/escape-db-string';
import {ReportFilter} from '@pma/shared/types/filter/filter';
import {asyncGeneratorToArray} from "@pma/shared/utils/generator/generator";

type ConnectorReportType = 'daily' | 'lifetime' | 'invariant';

export interface ConnectorReportJoin {
  keys: string[];
  canUseQuery?: boolean; // get all without using specifics ids
  isUnique?: boolean; // 1 row per key in joined table
  onlyLastRow?: boolean;
  filters?: string[][];
  extra?: Dictionary<ConnectorReportJoin>; // built on-the-fly with fullTablesJoin function
  depth?: number; // built on-the-fly with fullTablesJoin function
}

export abstract class ConnectorReport<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  S extends ReportDataConfig = ReportDataConfig
> {
  abstract readonly type: string;
  // readonly title = readableName(this.type); TODO
  readonly title!: string;

  readonly kind: ConnectorReportType = 'daily'; // The type of the report (use instead of instanceof)

  readonly dateColumns: string[] = ['date']; // Allowed date columns. The first is default.

  readonly isCache: boolean = true; // Save cache for this report in the database
  readonly tasksIncludeQuery: boolean = true; // Do we include the query in the DB or not

  isLive = true; // Allow live requests for this report if needed

  readonly isOverrideDb: boolean = true; // Should override data from database by date range?
  readonly isBackfill: boolean = true; // Allow user to backfill this report?

  readonly isDateRangeExclusive: boolean = false; // Reporting a date range doesn't include the last day
  readonly isQueriesOptional: boolean = false; // Should not error without queries matching requested config?
  readonly queriesGroupKeys!: string[]; // Group multiple queries by a shared key

  readonly maxReportDaysSecondaryKey?: string; // What is the secondary key for maxReportDays dictionary, should match one of the queries keys
  readonly maxReportDays: number | TypedDictionary<string, number> = 60; // Date range longer than this number of days will cause a split
  readonly defaultBackfillDays: number = 7; // To override the system wide task days default
  readonly isOverrideQueryDays: boolean = false; // Does report is limited to fetching only a constant amount of days from today?
  readonly firstBackfillDays: number = 365 + 30; // 13 months Initial backfill for new accounts
  readonly taskTimes = new Set<number>([0]);

  readonly asyncPollingWait: number = 1000; // For asynchronous tasks, how long to wait between polling

  readonly joins: Dictionary<ConnectorReportJoin> = {}; // Which other reports this joins to. Must connect Acyclically.

  parent: ConnectorReport | undefined; // The parent report is the one that this report is using to get data into the database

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
    let data: any[];
    if (report.type === DataTypeEnum.ASYNC_GENERATOR){
      data = await asyncGeneratorToArray(report.data);
    } else {
      data = Array.from(report.data);
    }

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

  protected isQueryUsed(account: T, usage: Dictionary, query: Dictionary, mainKeys: string[]): boolean {
    if (!account.organizations) {
      return false;
    }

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

  newQueries(accountBefore: T, accountAfter: T) {
    const queryKey = (obj: any) =>
      Object.keys(obj)
        .map(k => obj[k])
        .join('@@');

    const queries: any[] = [];

    const beforeQueries = this.queries(accountBefore);
    const afterQueries = this.queries(accountAfter);

    const beforeQueriesKeys = new Set();
    beforeQueries.forEach(query => beforeQueriesKeys.add(queryKey(query)));

    afterQueries.forEach(query => {
      const k = queryKey(query);

      if (!beforeQueriesKeys.has(k)) {
        queries.push(query); // new query
      }
    });

    return queries;
  }

  usageQueries(account: T, usage: Dictionary, mainKeys: string[]) {
    const queries: any[] = [];

    for (const query of this.queries(account)) {
      if (!this.isQueryUsed(account, usage, query, mainKeys)) {
        continue;
      }

      queries.push(query);
    }

    return queries;
  }

  periodicQueries(account: T, usage: Dictionary, mainKeys: string[]) {
    const queries: any[] = [];

    for (const query of this.usageQueries(account, usage, mainKeys)) {
      const timezone = query.timezone ?? account.timezone ?? 'UTC';
      const hour = timezoneDate(timezone).getHours();
      if (!this.taskTimes.has(hour)) {
        continue;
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

  /** For data requests **/

  requestSetup(params: ReportParams) {
    return;
  }

  filters(config: S): ReportFilter | undefined {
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
  kind = 'lifetime' as ConnectorReportType;

  readonly snapshotDateColumn: string = 'date'; // The date the data snapshot was captured on
  abstract readonly groupKeys: string[];
  readonly isOnlyLastDay: boolean = false;
  readonly interpolate: boolean = true;

  readonly maxReportDays = Infinity;
  readonly isInterpolateMissingData: boolean = true;

  dataAvailabilityDescription = 'Lifetime report - data is a snapshot of the current state';
  dataAvailabilityDays = {start: 0, end: 0};
}

export function dateInvariantDecorator<T extends abstract new (...args: any[]) => object>(constructor: T) {
  abstract class DateInvariantDecorator extends constructor {
    kind = 'invariant';

    maxReportDays = Infinity;

    dataAvailabilityDescription = 'Report is invariant to date';
    dataAvailabilityDays = {start: 0, end: Infinity};
  }

  return DateInvariantDecorator;
}

@dateInvariantDecorator
export abstract class DateInvariantConnectorReport<
  T extends ProviderAccountDocument = ProviderAccountDocument,
  S extends ReportDataConfig = ReportDataConfig
> extends ConnectorReport<T, S> {}
