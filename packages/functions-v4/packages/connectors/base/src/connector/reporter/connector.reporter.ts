/****
 * Many rewrite attempts have been made to make this code as easy to read as possible,
 * however, it is still quite unreadable.
 * Any additional attempt should extract functionality to separate classes, and add tests.
 */

import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorReport, LifetimeConnectorReport} from '../report/connector.report';
import {Schema} from '@pma/shared/types/connector';
import {dayTime, mysqlDate, toShortISO} from '@pma/shared/utils/date/date';
import {ProviderAccountDocument} from '../../account.document';
import {ReportQuery} from './connector.reporter.query';
import {cloneDeep} from 'lodash';
import {DocumentSnapshot} from '@firebase/firestore-types';
import express from 'express';
import {DatabaseService} from '@pma-functions/database/src/database.service';
import {SystemLogEntry, SystemLogsService} from '@pma-functions/core/src/services/system-logs/system-logs.service';
import {intersect} from '@pma-functions/shared/src/intersect/intersect';
import {dmaName2Code} from '@pma-functions/shared/src/dma/dma';
import {applyFilters, doFiltersExist} from '@pma-functions/shared/src/filter/filter';
import {aggregateMetricsFormulas, calcDimensionsFormulas} from '@pma-functions/shared/src/sum-objects/sum-objects';
import {accountsService, organizationsService, sql} from '@pma-functions/core/src/services';
import {OrganizationDocument, OrganizationDocumentBilling} from '@pma/shared/types/organization';
import {ConnectorReporterSchema, ReportParams} from './connector.reporter.schema';
import {ConnectorReporterCollection} from './connector.reporter.collection';
import {Connector} from '../connector';
import * as httpErrors from 'http-errors';
import {flatten} from '@pma/shared/utils/flatten/flatten';
import {SubscriptionsService} from '@pma-functions/core/src/services/subscriptions/zoho.service';
import {memoryLog} from '@pma/shared/utils/inspect/memory';

export interface ReportDataConfig {
  type: string;
  fields?: string[];
  live?: boolean;
  page?: any;
}

export interface RequestParams {
  source?: 'google_data_studio' | 'google_sheets' | 'excel' | 'hub' | 'google_analytics';
  uid?: string;
  executionId?: string;
}

export class ConnectorReporter {
  schema!: ConnectorReporterSchema;
  collection?: ConnectorReporterCollection;
  dateColumn!: string;

  report!: ConnectorReport; // Default undefined, for reports only requesting predefined fields (e.g., Subscription Id)
  sql!: DatabaseService;

  queries!: ReportQuery[];

  createdTime = Date.now(); // When was this report created
  logEntry!: SystemLogEntry;

  constructor(
    public connector: Connector,
    public organization: DocumentSnapshot<OrganizationDocument>,
    public account: ProviderAccountDocument,
    public params: ReportParams,
    public reqParams: RequestParams,
    public allSchema: Schema
  ) {}

  async init() {
    memoryLog('ConnectorReporter.init');
    await this.initDatabase();

    this.initReport();

    if (this.report) {
      this.initDateColumn();

      this.report.requestSetup(this.params);
      // TODO move to facebook pages requestSetup
      // // Setup requested date range for "lifetime" like reports
      // if (this.type in this.connector.onlyLastDay && !this.params.fields.has(this.dateColumn)) {
      //   let days = this.connector.onlyLastDay[this.type] as number;
      //   if (this.connector.type === 'facebook_pages' && this.params.fields.size === 1 && this.params.fields.has('page_fans_day')) {
      //     days -= 1;
      //   }
      //   const latest = new Date(toShortISO(new Date(Date.now() - days * dayTime))); // latest date as 00:00:00
      //   if (this.params.dateRange.end > latest) { // shift dates window
      //     this.params.dateRange.end = latest;
      //   }
      //   this.params.dateRange.start = this.params.dateRange.end;
      // }

      // Get queries if exist and not optional
      this.queries = await this.initQueries();

      await this.updateUserUsage();
      await this.updateIntegrationUsage();

      await this.initCoverage();
    }
    memoryLog('After ConnectorReporter.init');
  }

  async initDatabase() {
    const orgSql = this.organization.get('sqlDatabase');
    this.sql = orgSql ? await DatabaseService.fromOrganizationSQL(orgSql, this.organization.id) : sql;
  }

  initReport() {
    this.schema = new ConnectorReporterSchema(this.allSchema);
    this.schema.init(this.params);
    this.report = this.schemaReportType() as ConnectorReport;
    this.schema.init(this.params, this.report); // re-initialize schema based on selected report

    this.constrainDateRange();

    this.initCollection();
  }

  constrainDateRange() {
    if (!this.report) {
      return;
    }

    if (this.report.kind === 'daily') {
      const earliest = new Date(Date.now() - this.report.dataAvailabilityDays.end * dayTime);
      if (this.params.dateRange.start < earliest) {
        this.params.dateRange.start = earliest;
      }

      const latest = new Date(Date.now() - this.report.dataAvailabilityDays.start * dayTime);
      if (this.params.dateRange.end > latest) {
        this.params.dateRange.end = latest;
      }
    }
  }

  initCollection() {
    const collectionSchema = this.schema.reportSchema.filter(s => s.collection);
    const isCollectionMode = collectionSchema.length > 0;
    if (isCollectionMode) {
      this.collection = new ConnectorReporterCollection(collectionSchema, this.schema.reportSchema);
    }
  }

  initDateColumn() {
    const dateConfigKey = 'date_' + this.report.type;
    if (dateConfigKey in this.params.config && this.params.config[dateConfigKey]) {
      this.dateColumn = this.params.config[dateConfigKey];
    } else {
      this.dateColumn = this.report.dateColumns[0];
    }
  }

  async updateUserUsage() {
    if (this.params.options.ignoreUsage) {
      return;
    }

    const accountId = accountsService.id(this.account);
    const connections = this.organization.get('connections');

    if (!connections || !connections[accountId]) {
      throw new httpErrors.InternalServerError(
        `Please re-connect your account (${this.account.name} / ${this.account.email}) | https://support.powermyanalytics.com/portal/en/kb/articles/getting-started-with-connectors#How_to_connect_a_data_source`
      );
    }
    const accountConnection = connections[accountId];

    const usage = accountConnection.usage || {};
    if (!(this.connector.type in usage)) {
      usage[this.connector.type] = {};
    }

    // TODO instead of creating multiple updates, collect them and do one update
    const queryUpdates = this.queries.map(q => q.usageToUpdate(accountId, usage[this.connector.type]));
    const update = Object.assign({}, ...queryUpdates);

    if (Object.keys(update).length > 0) {
      const type = this.connector.type;
      await Promise.all([
        organizationsService.updateUsage(this.organization.id, accountId, type, update),
        accountsService.updateUsage(accountId, type, update),
      ]);
    }
  }

  async updateIntegrationUsage() {
    const integrations: Dictionary<string> = {
      google_sheets: 'sheets',
      excel: 'sheets',
    };
    const integration = this.reqParams.source ? integrations[this.reqParams.source] || null : null;
    if (!integration) {
      return;
    }

    return organizationsService.updateIntegrationUsage(this.organization, integration);
  }

  lifetimeReporting = false;
  forcedLive = false;
  forcedCache = false;
  isDateInvariant = false;

  isDateSegmented() {
    let segmentColumn = this.dateColumn;
    if (this.report instanceof LifetimeConnectorReport) {
      segmentColumn = this.report.snapshotDateColumn;
    }
    return this.params.fields.has(segmentColumn);
  }

  async initCoverage() {
    // Check time travel / live
    const isDateSegmented = this.isDateSegmented();
    this.lifetimeReporting = !isDateSegmented && this.report instanceof LifetimeConnectorReport;

    const isLiveOption = this.params.options && this.params.options.live;
    const isSchemaLiveField = this.schema.reportSchema.some(c => c.live);
    const isLiveAndNoCache = this.report.isLive && !this.report.isCache;

    this.forcedLive = isLiveOption || isSchemaLiveField || isLiveAndNoCache;
    this.forcedCache = !this.report.isLive;
    this.isDateInvariant = this.report.kind === 'invariant';

    // Init coverage for all queries
    // TODO (in the future!) group by instead of independent queries
    await Promise.all(this.queries.map(q => q.initCoverage()));
  }

  schemaReportType(): ConnectorReport | undefined {
    console.info('Looking for possible reports');

    if (this.schema.requestSchema.length === 0) {
      console.log('No specific type');
      return;
    }

    let table: string;
    try {
      const reqSchemaTables = this.schema.requestSchema.map(f => f.tables);
      table = this.sharedTables(reqSchemaTables);
    } catch (e) {
      const reqSchemaJoins = this.schema.requestSchema.map(f => f.join ?? []);
      table = this.sharedTables(reqSchemaJoins, true);
    }
    const report = this.connector.reports.find(r => r.type === table);
    if (report) {
      return report;
    }

    // Use fallback report if exists, as it might be a custom report type
    if (this.connector.fallbackReport) {
      return this.connector.fallbackReport;
    }

    throw new Error(`Reporter doesn't exist for table '${table}'`);
  }

  sharedTables(tables: string[][], isJoin = false) {
    const paths = this.connector.joinPaths();

    if (this.connector.fallbackReport) {
      // Add all tables to paths, to avoid error on custom report types (fallbackReport)
      const uniqueTables = new Set(tables.flat());
      for (const table of uniqueTables) {
        if (!(table in paths)) {
          paths[table] = [table]; // Custom tables can only join with themselves
        }
      }
    }

    for (const [reportType, path] of Object.entries(paths)) {
      const pathTables = isJoin ? path : [path[0]];
      const isPossible = tables.every(ts => intersect(pathTables, ts).length > 0);
      if (isPossible) {
        return reportType;
      }
    }

    // No type could satisfy the desired tables combination
    throw new httpErrors.BadRequest(
      "Can't mix and match fields from different tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-can-t-mix-and-match-fields-from-different-tables-for-debugging-purposes-your-subscription-id-is#Cause"
    );
  }

  async initQueries(): Promise<ReportQuery[]> {
    const queries = this.report.reportQueries(this.account);

    if (queries.length === 0) {
      if (this.report.isQueriesOptional) {
        return [];
      } else {
        throw new httpErrors.InternalServerError(
          `You have no "${this.report.type}" to report on. Please check your ${this.connector.metadata.title} account to make sure you still have access.`
        );
      }
    }

    const config: any = this.params.config;

    if (this.connector.config.mainKeys.length === 0) {
      return this.report.groupQueries(queries).map(q => new ReportQuery(this, q));
    }
    const getConfigValue = (v: string | Set<string>) => (v instanceof Set ? [...v][0] : v);

    for (const cKey of this.connector.config.mainKeys) {
      // Find queries relevant to the requested config
      const qs = queries.filter(q => config[cKey].has(String(q[cKey])));
      if (qs.length > 0) {
        const configWithoutMain: Dictionary = cloneDeep(config);
        delete configWithoutMain[cKey];

        return this.report.groupQueries(qs).map(q => {
          const newConfig: Dictionary = {};
          Object.keys(q).forEach(k => (newConfig[k] = getConfigValue(config[k]) || q[k]));
          newConfig[cKey] = q[cKey];
          return new ReportQuery(this, newConfig);
        });
      }
    }

    const errors = this.connector.config.mainKeys.map(k => `"${k}=${[...config[k]].join(',')}"`);
    throw new httpErrors.InternalServerError(
      `Can not find ${errors.join(' OR ')} in "${
        this.report.type
      }" to report on | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/reconnect-a-source-in-data-studio`
    );
  }

  formatData(data: any[]): any[] {
    const uniqueFieldNames = new Set(this.schema.reportSchema.map(f => f.name));
    // Filter out the response for smaller payload
    return data.map((d, i) => {
      const newObj = flatten(d);
      Object.keys(newObj).forEach(k => {
        if (k.indexOf('.') > -1) {
          newObj[k.split('.').join('__')] = newObj[k];
          delete newObj[k];
        }
      });

      const newD: Dictionary = {};

      uniqueFieldNames.forEach(c => (newD[c] = newObj[c] || null));

      // Treat types correctly
      this.schema.reportSchema.forEach(f => {
        if (typeof newD[f.name] === 'string' && f.dataType === 'NUMBER') {
          newD[f.name] = Number(newD[f.name].replace(',', ''));
        }
        if (typeof newD[f.name] === 'number' && f.dataType === 'STRING') {
          newD[f.name] = String(newD[f.name]);
        }
        if (f.dataType === 'BOOLEAN' && !newD[f.name]) {
          newD[f.name] = false;
        }
        if (f.dataType === 'STRING' && newD[f.name] === null) {
          newD[f.name] = '';
        }
        if (f.dataType === 'NUMBER' && newD[f.name] === null) {
          newD[f.name] = 0;
        }
        if (f.semantics && f.semantics.semanticGroup === 'DATETIME' && f.semantics.semanticType !== 'YEAR_MONTH') {
          newD[f.name] =
            newD[f.name] && newD[f.name] !== 'null'
              ? // is date or string of a timestamp
                isNaN(newD[f.name])
                ? new Date(newD[f.name]).toISOString()
                : new Date(Number(newD[f.name])).toISOString()
              : null;
        }

        if (f.semantics && f.semantics.semanticType === 'METRO_CODE') {
          if (!newD[f.name]) {
            const fullFieldName = f.name.split('_');
            fullFieldName.pop();
            newD[f.name] = newObj[fullFieldName.join('_')];
          }

          newD[f.name] = String(dmaName2Code(newD[f.name] || '0'));
        }
      });

      this.params.fields.forEach((f: string) => {
        if (!(f in newD)) {
          newD[f] = null;
        }
      });

      // Clean memory to not duplicate the object
      delete data[i];

      return newD;
    });
  }

  // If there are gaps in lifetime data, this function covers up for them
  fillLifetimeGaps(data: any[]): any[] {
    if (!(this.report instanceof LifetimeConnectorReport)) {
      return data;
    }
    const report = this.report as LifetimeConnectorReport;
    console.log('report is lifetime');

    const lifeTimeKeys = report.groupKeys;
    const dateColumn = this.report.snapshotDateColumn;

    if (!this.params.fields.has(dateColumn)) {
      return data;
    }

    const extraData: any[] = [];

    if (this.report.interpolate) {
      // Group data by date and lifetime keys
      const keyDateData: Dictionary<Dictionary<any[]>> = {};
      for (const datum of data) {
        const datumKey = lifeTimeKeys.map(k => datum[k]).join('_');
        if (!(datumKey in keyDateData)) {
          keyDateData[datumKey] = {};
        }
        const date = datum[dateColumn] && toShortISO(datum[dateColumn]);

        if (!(date in keyDateData[datumKey])) {
          keyDateData[datumKey][date] = [];
        }

        keyDateData[datumKey][date].push(datum);
      }

      for (const dateData of Object.values(keyDateData)) {
        const dates = Object.keys(dateData)
          .map(d => new Date(d))
          .sort((a, b) => (a.getTime() > b.getTime() ? 1 : -1));
        if (dates.length > 0) {
          let datePtr = 0;
          for (let i = dates[0].getTime(); i < dates[dates.length - 1].getTime(); i += dayTime) {
            const date = new Date(i);

            if (date > dates[datePtr]) {
              datePtr++;
            }
            if (datePtr === dates.length) {
              break;
            }

            if (date < dates[datePtr]) {
              const thisDate = toShortISO(date);
              for (const datum of dateData[toShortISO(dates[datePtr])]) {
                extraData.push({...datum, [dateColumn]: thisDate, isInterpolated: true});
              }
            }
          }
        }
      }
    }

    return data.concat(extraData);
  }

  extraReportParameters(): Dictionary<string | number> {
    const extra: Dictionary = {};

    const billing = this.organization.get('billing') as OrganizationDocumentBilling;
    extra.Subscription = billing.subscriptionId.slice(-8);
    extra.dataSourceLogo = `https://hub.powermyanalytics.com/assets/images/providers/${this.connector.metadata.logo}.png`;
    extra.executionId = this.reqParams.executionId; // for debugging successful report executions

    extra.Trial = SubscriptionsService.isActive(billing.status) ? 'Active' : 'Expired';
    extra.Payment = SubscriptionsService.paymentURL(this.organization);

    // Filter out extra fields that weren't requested
    Object.keys(extra)
      .filter(k => !this.params.fields.has(k))
      .forEach(k => delete extra[k]);

    return extra;
  }

  async getCollectionData(data: any[]) {
    if (!this.collection) {
      return data;
    }
    return this.collection.extract(data);
  }

  async *buildStringResponse(data: any[], schema: Schema, executionId: string | null) {
    const startChunk = JSON.stringify({schema, executionId, data: []}).slice(0, -2);
    yield startChunk;

    let isPrev = false;
    for await (const row of data) {
      const chunk = (isPrev ? ',' : '') + JSON.stringify(row);
      yield chunk;
      isPrev = true;
    }
    const endChunk = ']}';
    yield endChunk;
  }

  async *getAsString() {
    // This method wraps `getWrapped`, and logs the report request to the database

    try {
      const report = await this.get();

      let responseBytes = 0;
      for await (const chunk of this.buildStringResponse(report.data, report.schema, report.executionId)) {
        responseBytes += chunk.length;
        yield chunk;
      }

      await this.updateLog({
        status: 200,
        responseBytes,
      });
    } catch (e) {
      await this.updateLog({
        status: e.code,
        error: e.message,
      });

      throw e;
    }
  }

  async getData() {
    const extra = this.extraReportParameters();

    if (this.schema.requestSchema.length === 0 || this.params.dateRange.end < this.params.dateRange.start) {
      return [extra]; // Just the columns we can show the user
    }

    // Separate between main table schema and join tables
    let mainTableSchema = this.schema.requestSchema;
    if (this.connector.fallbackReport?.type !== this.report.type) {
      mainTableSchema = mainTableSchema.filter(f => f.tables.includes(this.report.type));
    }
    const mainColumnNames = mainTableSchema.map(c => String(c.requestColumn));

    const tablesJoin = this.report.joins;

    // Add columns for join
    const joinTablesSchema = this.schema.requestSchema.filter(
      f => !f.tables.includes(this.report.type) && f.join && f.join.includes(this.report.type)
    );
    if (joinTablesSchema.length > 0) {
      if (!tablesJoin) {
        throw new httpErrors.InternalServerError('Needs to join tables, but no join is specified');
      }
      if (this.queries.length > 0) {
        const minimumJoin = this.queries[0].minimumSchemaTables(joinTablesSchema);
        Object.keys(minimumJoin).forEach((k: string) =>
          (tablesJoin as any)[k].keys.forEach((f: string) => mainColumnNames.push(f))
        );
      }
    }

    const uniqueMainColumnNames = Array.from(new Set(mainColumnNames));

    const joinedData = await Promise.all(this.queries.map(q => q.getData(uniqueMainColumnNames, joinTablesSchema)));
    const data = await this.getCollectionData(joinedData.reduce((a, b) => a.concat(b), []));
    console.info('Done Collection');

    // Only add extra when needed
    if (Object.keys(extra).length > 0) {
      return data.map(d => Object.assign(d, extra));
    }
    return data;
  }

  async get(): Promise<ReportResponse> {
    memoryLog('ConnectorReporter.get');
    let data = await this.getData();

    // Understand what fields are to be sent, and what fields are auxiliary
    const reportFields = this.schema.reportSchema.map(f => f.name);
    const auxFields = new Set(reportFields.filter(f => !this.params.fields.has(f)));
    const resFields = new Set(reportFields.filter(f => this.params.fields.has(f)));

    if (data.length > 0) {
      const reportType = this.report ? this.report.type : undefined;
      const formatConfig = {...this.params.config, fields: [...this.params.fields], type: reportType};
      data = await this.connector.formatReportData(data, this.account, formatConfig); // Format data by connector rules
      data = this.formatData(data); // Fix data types and remove redundant fields

      // Filter on dimensions before aggregation
      const filtersExist = doFiltersExist(this.params.filters);
      const typeFilters = this.report ? this.report.filters(this.params.config) : null;

      if (this.params.options.aggregate) {
        const metrics = this.schema.reportSchema
          .filter(f => f.semantics && f.semantics.conceptType === 'METRIC')
          .map(f => f.name);
        const formulas: Dictionary<string> = {};
        this.schema.reportSchema.filter(s => s.formula).forEach(s => (formulas[s.name] = s.formula as string));

        // calc formulas
        data = calcDimensionsFormulas(data, metrics, auxFields, formulas);
        if (typeFilters) {
          data = applyFilters(data, typeFilters, true); // Apply "type filters" on dimensions before aggregation
        }
        if (filtersExist) {
          data = applyFilters(data, this.params.filters, true); // Apply filters on dimensions before aggregation
        }
        data = aggregateMetricsFormulas(data, metrics, auxFields, formulas);

        console.info('Aggregated data', data.length, 'rows');
      } else {
        if (typeFilters) {
          data = applyFilters(data, typeFilters, true); // Apply "type filters" on dimensions before aggregation
        }
        if (filtersExist) {
          data = applyFilters(data, this.params.filters, true); // Apply filters on dimensions before aggregation
        }
      }

      // Remove empty data rows (because padding rows in db)
      data = data.filter((d: any) => Object.values(d).some(Boolean));

      // Fill in gaps in lifetime data
      data = this.fillLifetimeGaps(data);

      // Filter on metrics after aggregation
      if (filtersExist) {
        data = applyFilters(data, this.params.filters, false);
      }

      // Remove auxiliary fields
      if (auxFields.size > 0) {
        data.forEach((datum: any) => {
          for (const f of auxFields) {
            delete datum[f];
          }
        });
      }

      // Order By
      const orderBy = this.params.options.orderBy;
      if (orderBy) {
        const asc = this.params.options.descending ? -1 : 1;
        // Sort null values after everything else
        data.sort((a: any, b: any) => {
          if (a[orderBy] === b[orderBy]) {
            return 0;
          } else if (a[orderBy] === null) {
            return 1;
          } else if (b[orderBy] === null) {
            return -1;
          } else if (a[orderBy] > b[orderBy]) {
            return asc;
          } else {
            return -asc;
          }
        });
      }

      // Limit data
      const limit = this.params.options.limit;
      if (limit) {
        data = data.slice(0, limit);
      }
    }

    // If user custom database, destroy it
    if (this.organization.get('sqlDatabase')) {
      await this.sql.destroy();
    }

    const schema = this.schema.reportSchema.filter(field => resFields.has(field.name));
    if (schema.length != resFields.size) {
      console.error('Schema does not contain the exact requested fields!');
    }

    // Send data as array of values
    if (this.params.options.compress) {
      data = data.map(d => schema.map(({name}) => d[name]));
    }

    memoryLog('After ConnectorReporter.get');

    return {
      data,
      schema,
      executionId: this.reqParams.executionId || null,
    };
  }

  async log() {
    // Sets don't stringify correctly, so convert sets to arrays
    const configArrays: Dictionary = {};
    Object.entries(this.params.config).forEach(([k, v]) => (configArrays[k] = v instanceof Set ? [...v] : v));

    this.logEntry = await SystemLogsService.log('reports', {
      date: mysqlDate(new Date()),
      userId: this.reqParams.uid || null,
      organizationId: this.organization.id,
      accountId: accountsService.id(this.account),
      connector: this.connector.type,
      type: '',
      executionId: this.reqParams.executionId || null,
      source: this.reqParams.source || null,
      start: toShortISO(this.params.dateRange.start),
      end: toShortISO(this.params.dateRange.end),
      config: JSON.stringify(configArrays),
      fields: [...this.params.fields].join(','),
      filters: JSON.stringify(this.params.filters),
      options: JSON.stringify(this.params.options),
    });
  }

  countDays(ranges: DateRange[][]) {
    const rangeCounter = (range: DateRange) => (range.end.getTime() - range.start.getTime()) / dayTime + 1;
    return ranges.map(rs => rs.map(r => rangeCounter(r)).reduce((a, b) => a + b, 0)).reduce((a, b) => a + b, 0);
  }

  async updateLog(payload: Dictionary) {
    if (payload.status && isNaN(payload.status)) {
      payload.status = 500;
    }

    const entry: any = {
      executionTime: (Date.now() - this.createdTime) / 1000,
      type: this.report ? this.report.type : '', // NOT NULL
      ...payload,
    };
    if (this.queries) {
      entry.daysCached = this.countDays(this.queries.map(q => q.cachedRanges));
      entry.daysLive = this.countDays(this.queries.map(q => q.liveRanges));
    }

    return this.logEntry.update(entry);
  }

  static reportRequestFilters(req: express.Request) {
    // For POST requests
    if (req.body && 'filters' in req.body) {
      return req.body.filters;
    }

    // For GET requests
    return 'filters' in req.query ? JSON.parse(req.query.filters as string) : {};
  }

  static reportRequestParams(req: express.Request, res: express.Response, config: Dictionary): ReportParams {
    if ('currency' in config) {
      delete config.currency;
    }

    // Date range
    const start = new Date(req.query.start as string);
    let end = new Date(req.query.end as string);
    const now = new Date();
    if (end > now) {
      end = now;
    }

    const fields: Set<string> = new Set((req.query.fields as string).split(','));
    const options = 'options' in req.query ? JSON.parse(req.query.options as string) : {};
    const filters = ConnectorReporter.reportRequestFilters(req);

    return {
      dateRange: {start, end},
      fields,
      config: config as ReportDataConfig,
      filters,
      options: {
        ...options,
        aggregate: 'aggregate' in req.query,
        compress: 'compress' in req.query,
        internal: 'internal' in res.locals,
        ignoreUsage: 'ignoreUsage' in res.locals,
      },
    };
  }
}

export interface ReportResponse {
  data: any[];
  schema: Schema;
  executionId: string | null;
}
