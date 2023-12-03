import {DataConnector, ExtraTablesJoin} from '../base.connector';
import {DateRange} from '../../../../../shared/interfaces/date-range';
import * as express from 'express';
import {BadRequestError, CodedError, ServerError} from '../../../utils/errors/errors';
import {Dictionary, TypedDictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {intersect} from '../../../utils/intersect/intersect';
import {ProviderAccountDocument} from '../account.document';
import {flatten} from '../../../../../shared/utils/flatten/flatten';
import {dmaName2Code} from '../../../utils/dma/dma';
import {aggregateMetricsFormulas, calcDimensionsFormulas} from '../../../utils/sum-objects/sum-objects';
import {ReportQuery} from './base.query';
import {OrganizationDocumentBilling} from '../../../../../shared/types/organization';
import {SubscriptionsService} from '../../../services/subscriptions/zoho.service';
import {flatArrayList} from '../../../utils/flat-array/flat-array';
import {Schema, SchemaItem} from '../../../../../shared/types/connector';
import {dayTime, mysqlDate, toShortISO} from '../../../../../shared/utils/date/date';
import {SQLDatabaseService} from '../../../services/sql-database/sql-database.service';
import {SystemLogEntry, SystemLogsService} from '../../../services/system-logs/system-logs.service';
import {organizationsService, sql} from '../../../services';
import {applyFilters, doFiltersExist} from '../../../utils/filter/filter';
import {isRedundant} from '../../../utils/is-redundent/is-redundant';
import {ReportFilter} from '../../../../../shared/types/filter/filter';

export interface ReportRequestParams {
  source?:
    | 'google_data_studio'
    | 'google_sheets'
    | 'excel'
    | 'hub'
    | 'google_analytics'
    | 'exports_ftp'
    | 'exports_google_bigquery';
  dateRange: DateRange;
  fields: Set<string>;
  config: any;
  filters?: ReportFilter;
  options: {
    internal?: boolean;
    ignoreUsage?: boolean;
    live?: boolean;
    aggregate?: boolean;
    orderBy?: string;
    descending?: boolean;
    limit?: number;
  };
}

export interface ReportResponse {
  data: any[];
  schema: SchemaItem[];
  executionId: string | null;
}

export class DataConnectorReport {
  fullSchema: SchemaItem[] = [];
  schema: SchemaItem[] = [];
  reqSchema: SchemaItem[] = []; // Filter to fields we can request
  collectionColumn: string | null = null;
  typeFilters: ReportFilter | null = null;
  auxFields: Set<string> = new Set<string>();
  resFields!: Set<string>;

  type = '';
  table = '';
  dateColumn!: string;
  sql!: SQLDatabaseService;

  account: ProviderAccountDocument = {} as ProviderAccountDocument;
  queries: ReportQuery[] = [];

  lifetimeReporting = false;
  forcedLive = false;
  forcedCache = false;
  isDateInvariant = false;

  createdTime = Date.now(); // When was this report created
  log!: SystemLogEntry;

  executionId: string | null = this.req ? this.req.header('function-execution-id') || null : null;
  timeoutId?: NodeJS.Timeout;

  constructor(
    public connector: DataConnector,
    public params: ReportRequestParams,
    public organization: FirebaseFirestore.DocumentSnapshot,
    private req?: express.Request
  ) {
    // TODO remove these checks after deploying all connectors (not done 2021-02-11)
    if ('organizationId' in this.params.config) {
      delete this.params.config.organizationId;
    }

    if ('accountId' in this.params.config) {
      delete this.params.config.accountId;
    }

    this.resFields = new Set(params.fields);

    // The report should timeout after ~6min (appscript Script runtime quota) for apps script sources (Data Studio and Google Sheets)
    if (params.source && ['google_data_studio', 'google_sheets'].includes(params.source)) {
      this.timeoutId = setTimeout(() => {
        throw new CodedError(408, 'Timeout: The request has timed out');
      }, 330 * 1000); // 5.5min since we have gap between the beginning of the execution and the timeout initialization
    }
  }

  async logReport(accountId: string) {
    // Sets don't stringify correctly, so convert sets to arrays
    const configArrays: Dictionary = {};
    Object.entries(this.params.config).forEach(([k, v]) => (configArrays[k] = v instanceof Set ? [...v] : v));

    this.log = await SystemLogsService.log('reports', {
      date: mysqlDate(new Date()),
      userId: this.req?.uid || null,
      organizationId: this.organization.id,
      accountId: accountId,
      connector: this.connector.type,
      type: this.type,
      executionId: this.executionId,
      source: this.params.source || null,
      start: toShortISO(this.params.dateRange.start),
      end: toShortISO(this.params.dateRange.end),
      config: JSON.stringify(configArrays),
      fields: [...this.params.fields].join(','),
      filters: JSON.stringify(this.params.filters),
      options: JSON.stringify(this.params.options),
    });
  }

  async updateLog(payload: Dictionary) {
    if (payload.status && isNaN(payload.status)) {
      payload.status = 500;
    }

    return this.log.update({
      executionTime: (Date.now() - this.createdTime) / 1000,
      type: this.type,
      daysCached: this.countDays(this.queries.map(q => q.cachedRanges)),
      daysLive: this.countDays(this.queries.map(q => q.liveRanges)),
      ...payload,
    });
  }

  async init(accountSnapshot: FirebaseFirestore.DocumentSnapshot) {
    await this.logReport(accountSnapshot.id);

    try {
      return await this.initWrap(accountSnapshot);
    } catch (e) {
      await this.updateLog({
        status: e.code,
        error: e.message,
      });

      throw e;
    }
  }

  async initWrap(accountSnapshot: FirebaseFirestore.DocumentSnapshot) {
    this.fullSchema = await this.connector.schema(this.req, true); // forceAdmin = true, for hidden fields - hide from schema don't hide from report

    const setSchema = () => {
      this.schema = this.requestSchema();
      this.reqSchema = this.schema.filter(field => field.requestColumn);
      this.collectionColumn = this.verifyCollectionColumns(); // What collection is requested if any
    };

    setSchema();
    this.type = this.schemaType();
    this.typeFilters = this.connector.reportTypeFilter(this.type, this.params.config);
    setSchema(); // add "type filters" condition fields

    this.account = await this.connector.provider.getAccount(accountSnapshot);

    // Init SQL database
    const orgSql = this.organization.get('sqlDatabase');
    this.sql = orgSql ? await SQLDatabaseService.fromOrganizationSQL(orgSql, this.organization.id) : sql;

    if (this.type) {
      // If this report is not just predefined schema fields like subscription ID
      this.table = this.connector.type + '_' + this.type;

      this.initDateColumn();

      // Setup requested date range for "lifetime" like reports
      if (this.type in this.connector.onlyLastDay && !this.params.fields.has(this.dateColumn)) {
        let days = this.connector.onlyLastDay[this.type] as number;
        if (
          this.connector.type === 'facebook_pages' &&
          this.params.fields.size === 1 &&
          this.params.fields.has('page_fans_day')
        ) {
          // TODO remove in new connectors version
          days -= 2;
        }
        const latest = new Date(toShortISO(new Date(Date.now() - days * dayTime))); // latest date as 00:00:00
        if (this.params.dateRange.end > latest) {
          // shift dates window
          this.params.dateRange.end = latest;
        }
        this.params.dateRange.start = this.params.dateRange.end;
      }

      // Get queries if exist and not optional
      try {
        this.queries = await this.initQueries();
      } catch (e) {
        if (this.connector.optionalQueries.has(this.type)) {
          this.queries = [];
        } else if (this.type in this.connector.noQueriesCustomErrors) {
          throw new BadRequestError(this.connector.noQueriesCustomErrors[this.type]);
        } else {
          throw e;
        }
      }

      await this.updateUserUsage();
      await this.updateIntegrationUsage();

      await this.initCoverage();
    }
  }

  async initQueries(): Promise<ReportQuery[]> {
    const queries: TypedDictionary<string, any[]> = await this.connector.reportQueries(
      this.account,
      this.params.dateRange
    );

    if (!(this.type in queries)) {
      throw new ServerError(`Report type ${this.type} is not in queries [${Object.keys(queries)}]`);
    }

    const qType: Dictionary[] = queries[this.type] as Dictionary[];
    if (qType.length === 0) {
      throw new ServerError(
        `You have no "${this.type}" to report on. Please check your ${this.connector.title} account to make sure you still have access.`
      );
    }

    const config = this.params.config;

    const possibleConfigKeys = [this.connector.configMainKey, this.connector.configSecondaryKey].filter(
      Boolean
    ) as string[];
    if (possibleConfigKeys.length > 0) {
      const getConfigValue = (v: string | Set<string>) => (v instanceof Set ? [...v][0] : v);

      for (const cKey of possibleConfigKeys) {
        const qs = qType.filter(q => config[cKey].has(String(q[cKey])));
        if (qs.length > 0) {
          const configWithoutMain = JSON.parse(JSON.stringify(config));
          delete configWithoutMain[cKey];

          return this.groupQueries(qs).map(q => {
            const newConfig: Dictionary = {};
            Object.keys(q).forEach(k => (newConfig[k] = getConfigValue(config[k]) || q[k]));
            newConfig[cKey] = q[cKey];
            return new ReportQuery(this, newConfig);
          });
        }
      }
      const mainKeyStr = [...config[this.connector.configMainKey as string]].join(',');
      throw new ServerError(
        `Can not find "${this.connector.configMainKey}=${mainKeyStr}" in "${this.type}" to report on | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/reconnect-a-source-in-data-studio`
      );
    }

    return this.groupQueries(qType).map(q => new ReportQuery(this, q));
  }

  groupQueries(queries: Dictionary[]): Dictionary[] {
    const groupQueries = this.connector.queriesGroupKeys;
    const uniqueKeys = this.connector.queriesGroupUniqueKeys;
    if (!groupQueries) {
      return queries;
    }

    const groupIndex = (q: Dictionary) => groupQueries.map(k => q[k]).join('_');
    const uniqueItemIndex = (q: Dictionary) => uniqueKeys.map(k => q[k]).join('_');
    const queriesIndex: Dictionary<Dictionary[]> = {};
    const uniqueItems: Set<string> = new Set();
    queries.forEach(q => {
      if (uniqueKeys.length) {
        // do not repeat keys shared by multiple groups
        const uniqueIdx = uniqueItemIndex(q);
        if (uniqueItems.has(uniqueIdx)) {
          return;
        }
        uniqueItems.add(uniqueIdx);
      }

      const idx = groupIndex(q);
      if (!(idx in queriesIndex)) {
        queriesIndex[idx] = [];
      }
      queriesIndex[idx].push(q);
    });

    return Object.entries(queriesIndex).map(([k, v]) => {
      const query: Dictionary = {};
      v.forEach(subQuery => {
        Object.entries(subQuery).forEach(([qK, qV]) => {
          if (groupQueries.indexOf(qK) > -1) {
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

  initDateColumn() {
    const dateConfigKey: string = 'date_' + this.type;
    if (dateConfigKey in this.params.config && this.params.config[dateConfigKey]) {
      this.dateColumn = this.params.config[dateConfigKey];
    } else if (this.type in this.connector.lifetimeReporting) {
      this.dateColumn = this.connector.lifetimeReporting[this.type][0];
    } else {
      this.dateColumn = this.connector.dateColumn;
    }
  }

  async initCoverage() {
    // Check time travel / live
    const isDateSegmented = Boolean(this.schema.find(c => c.name === this.connector.dateColumn));
    this.lifetimeReporting = !isDateSegmented && this.type in this.connector.lifetimeReporting;
    this.forcedLive = (this.params.options && this.params.options.live) || this.schema.some(c => c.live);
    this.forcedCache = this.connector.forcedCache.has(this.type);
    this.isDateInvariant = this.connector.dateRangeInvariant.has(this.type);

    // Init coverage for all queries
    await Promise.all(this.queries.map(q => q.initCoverage()));
  }

  // If there are gaps in lifetime data, this function covers up for them
  fillLifetimeGaps(data: any[]): any[] {
    if (!(this.type in this.connector.lifetimeReporting)) {
      return data;
    }

    const lifeTimeKeys = this.connector.lifetimeReporting[this.type][1];

    if (!this.params.fields.has(this.connector.dateColumn)) {
      return data;
    }

    const extraData: any[] = [];

    if (!this.connector.interpolationIgnoreTypes.has(this.type)) {
      // Group data by date and lifetime keys
      const keyDateData: Dictionary<Dictionary<any[]>> = {};
      for (const datum of data) {
        const datumKey = lifeTimeKeys.map(k => datum[k]).join('_');
        if (!(datumKey in keyDateData)) {
          keyDateData[datumKey] = {};
        }
        const date = datum[this.connector.dateColumn] && toShortISO(datum[this.connector.dateColumn]);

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
                extraData.push({...datum, [this.connector.dateColumn]: thisDate, isInterpolated: true});
              }
            }
          }
        }
      }
    }

    return data.concat(extraData);
  }

  async getWrapped(): Promise<ReportResponse> {
    let data = await this.getData();

    if (data.length > 0) {
      const formatConfig = {...this.params.config, fields: [...this.params.fields], type: this.type};
      data = await this.connector.formatReportData(data, this.account, formatConfig); // Format data by connector rules
      data = this.formatData(data); // Fix data types and remove redundant fields

      // Filter on dimensions before aggregation
      const filtersExist = doFiltersExist(this.params.filters);

      if (this.params.options.aggregate) {
        const metrics = this.schema.filter(f => f.semantics && f.semantics.conceptType === 'METRIC').map(f => f.name);
        const formulas: Dictionary<string> = {};
        this.schema.filter(s => s.formula).forEach(s => (formulas[s.name] = s.formula as string));

        // calc formulas
        data = calcDimensionsFormulas(data, metrics, this.auxFields, formulas);
        if (this.typeFilters) {
          data = applyFilters(data, this.typeFilters, true); // Apply "type filters" on dimensions before aggregation
        }
        if (filtersExist) {
          data = applyFilters(data, this.params.filters, true); // Apply filters on dimensions before aggregation
        }
        data = aggregateMetricsFormulas(data, metrics, this.auxFields, formulas);

        console.info('Aggregated data', data.length, 'rows');
      } else {
        if (this.typeFilters) {
          data = applyFilters(data, this.typeFilters, true); // Apply "type filters" on dimensions before aggregation
        }
        if (filtersExist) {
          data = applyFilters(data, this.params.filters, true); // Apply filters on dimensions before aggregation
        }
      }

      // Remove empty data rows (because padding rows in db)
      data = data.filter(d => Object.values(d).some(v => !isRedundant(v)));

      // Fill in gaps in lifetime data
      data = this.fillLifetimeGaps(data);

      // Filter on metrics after aggregation
      if (filtersExist) {
        data = applyFilters(data, this.params.filters, false);
      }

      // Remove auxiliary fields
      if (this.auxFields.size > 0) {
        data.forEach(datum => {
          for (const f of this.auxFields) {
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

    const schema = this.schema.filter(field => this.resFields.has(field.name));
    if (schema.length != this.resFields.size) {
      console.error('Schema does not contain the exact requested fields!');
    }

    // Send data as array of values
    if (this.req && 'compress' in this.req.query) {
      data = data.map(d => schema.map(({name}) => d[name]));
    }

    return {
      data,
      schema,
      executionId: this.executionId,
    };
  }

  countDays(ranges: DateRange[][]) {
    const rangeCounter = (range: DateRange) => (range.end.getTime() - range.start.getTime()) / dayTime + 1;
    return ranges.map(rs => rs.map(r => rangeCounter(r)).reduce((a, b) => a + b, 0)).reduce((a, b) => a + b, 0);
  }

  private *buildStringResponse(data: any[], schema: Schema, executionId: string | null) {
    const chunk1 = JSON.stringify({schema, executionId, data: []}).slice(0, -2);
    yield chunk1;

    let isPrev = false;
    for (const row of data) {
      const chunk = (isPrev ? ',' : '') + JSON.stringify(row);
      yield chunk;
      isPrev = true;
    }
    const chunk2 = ']}';
    yield chunk2;
  }

  async *getAsString() {
    // This method wraps `getWrapped`, and logs the report request to the database

    try {
      const report = await this.getWrapped();

      let responseBytes = 0;
      for (const chunk of this.buildStringResponse(report.data, report.schema, report.executionId)) {
        responseBytes += chunk.length;
        yield chunk;
      }

      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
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

  async get() {
    // This method wraps `getWrapped`, and logs the report request to the database

    try {
      const report = await this.getWrapped();

      if (this.timeoutId) {
        clearTimeout(this.timeoutId);
      }

      await this.updateLog({
        status: 200,
        responseBytes: null,
      });

      return report;
    } catch (e) {
      await this.updateLog({
        status: e.code,
        error: e.message,
      });

      throw e;
    }
  }

  extractFormulaFields(checkFields: SchemaItem[]) {
    if (checkFields.length === 0) {
      return;
    }

    const reCheck: SchemaItem[] = [];

    let fs: string[] = [];
    checkFields.filter(s => s.formula).forEach(s => (fs = fs.concat((s.formula || '').split(/[^a-zA-Z0-9_]/g))));
    if (fs.length > 0) {
      const fsSet = new Set(fs);

      for (const field of this.fullSchema) {
        if (fsSet.has(field.name) && !this.auxFields.has(field.name)) {
          this.auxFields.add(field.name);
          if (field.dependencies) {
            field.dependencies.forEach(d => this.auxFields.add(d)); // Add dependencies
          }
          reCheck.push(field);
        }
      }
    }

    this.extractFormulaFields(reCheck);
  }

  requestSchema(): SchemaItem[] {
    // Check for deprecated fields
    const schemaFieldNames = new Set(this.fullSchema.map(field => field.name));
    this.params.fields.forEach(name => {
      if (!schemaFieldNames.has(name)) {
        throw new BadRequestError(`Requested field "${name}" not found, and was probably deprecated.`);
      }
    });

    // Add auxiliary fields for filters
    if (this.params.filters && this.params.filters.conditionGroups) {
      this.params.filters.conditionGroups.forEach(g => {
        g.conditions.forEach(c => this.auxFields.add(c.field as string));
      });
    }

    // Add auxiliary fields for "type filters"
    if (this.typeFilters) {
      this.typeFilters.conditionGroups.forEach(g => {
        g.conditions.forEach(c => this.auxFields.add(c.field as string));
      });
    }

    // Add auxiliary fields for dependencies
    for (const field of this.fullSchema) {
      if (field.dependencies && this.params.fields.has(field.name)) {
        field.dependencies.forEach(d => this.auxFields.add(d));
      }
    }

    // Add auxiliary fields for formulas
    if (this.params.options.aggregate || this.auxFields.size > 0) {
      const requestedSchema = this.fullSchema.filter(
        field => this.params.fields.has(field.name) || this.auxFields.has(field.name)
      );
      this.extractFormulaFields(requestedSchema);
    }

    // Ensure fields and auxFields are mutually exclusive
    Array.from(this.auxFields).forEach(f => {
      if (this.resFields.has(f)) {
        this.auxFields.delete(f);
      } else {
        this.params.fields.add(f);
      }
    });

    return this.fullSchema.filter(field => this.params.fields.has(field.name));
  }

  sharedTables(tables: string[][]) {
    const possible: string[] | null = tables.reduce(intersect, null);
    if (!possible || possible.length === 0) {
      throw new BadRequestError(
        "Can't mix and match fields from different tables | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/error-can-t-mix-and-match-fields-from-different-tables-for-debugging-purposes-your-subscription-id-is#Cause"
      );
    }
    console.log('Possible tables', possible);
    possible.sort((a, b) =>
      100 / this.connector.tablesPriority.indexOf(a) > 100 / this.connector.tablesPriority.indexOf(b) ? -1 : 1
    );
    return possible[0];
  }

  schemaType(): string {
    console.info('Looking for possible tables');

    if (this.reqSchema.length === 0) {
      console.log('No specific type');
      return '';
    }

    try {
      return this.sharedTables(this.reqSchema.map(f => f.tables));
    } catch (e) {
      return this.sharedTables(this.reqSchema.map(f => f.tables.concat(f.join || [])));
    }
  }

  verifyCollectionColumns(): string | null {
    const collectionSchema = this.reqSchema.filter(s => s.collection);
    const isCollectionMode = collectionSchema.length > 0;

    if (isCollectionMode) {
      const collectionUniqueColumns: string[] = [...new Set(collectionSchema.map(s => String(s.requestColumn)))];
      if (collectionUniqueColumns.length > 1) {
        throw new BadRequestError(
          'Can only have one unique collection per request. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/community-connnector-error-invalid-combination-with-a-collection#Cause'
        );
      }
      const collectionColumn = collectionUniqueColumns[0];

      if (
        this.reqSchema.some(
          s => s.requestColumn !== collectionColumn && s.semantics && s.semantics.conceptType === 'METRIC'
        )
      ) {
        throw new BadRequestError(
          'Can only have dimensions in a request with a collection, not metrics. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/community-connnector-error-invalid-combination-with-a-collection#Cause'
        );
      }

      return collectionColumn;
    }

    return null;
  }

  async updateUserUsage() {
    if (this.params.options.ignoreUsage) {
      return;
    }

    const accountId = this.connector.provider.id(this.account);

    const connections = this.organization.get('connections');
    if (!connections) {
      throw new ServerError('Organization has no connections');
    }
    const accountConnection = connections[accountId];
    if (!accountConnection) {
      throw new ServerError(
        `Please re-connect your account (${this.account.name} / ${this.account.email}) | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/getting-started-with-connectors#How_to_connect_a_data_source`
      );
    }

    // Get organization level usage which contains the isActive property
    const usage = this.organization.get('usage') || {};
    const usageConnector = this.connector.type in usage ? usage[this.connector.type] : {};
    const usageAccount = accountId in usageConnector ? usageConnector[accountId] : {};

    // TODO instead of creating multiple updates, collect them and do one update
    return Promise.all(this.queries.map(q => q.updateUserUsage(accountId, usageAccount)));
  }

  async updateIntegrationUsage() {
    const integrations: Dictionary<string> = {
      google_sheets: 'sheets',
      excel: 'sheets',
    };
    const integration =
      this.params.source && this.params.source in integrations ? integrations[this.params.source] : null;
    if (!integration) {
      return;
    }

    return organizationsService.updateIntegrationUsage(this.organization, integration);
  }

  extraReportParameters(): Dictionary<string | number> {
    const extra: Dictionary<string | number> = {};

    if (this.req && this.req.organizationSnapshot) {
      const billing = this.req.organizationSnapshot.get('billing') as OrganizationDocumentBilling;
      extra.Subscription = billing.subscriptionId.slice(-8);
      extra.Trial = SubscriptionsService.isActive(billing.status) ? 'Active' : 'Expired';
      extra.Payment = SubscriptionsService.paymentURL(this.req.organizationSnapshot);
    }

    // Filter out extra fields that weren't requested
    const reportFields = new Set(this.schema.map(s => s.name));
    Object.keys(extra)
      .filter(k => !reportFields.has(k))
      .forEach(k => delete extra[k]);

    return extra;
  }

  async getData() {
    const extra = this.extraReportParameters();

    if (this.reqSchema.length === 0 || this.params.dateRange.end < this.params.dateRange.start) {
      return [extra]; // Just the columns we can show the user
    }

    // Separate between main table schema and join tables
    const mainTableSchema = this.reqSchema.filter(f => f.tables.indexOf(this.type) > -1);
    const mainColumnNames = mainTableSchema.map(c => String(c.requestColumn));

    const tablesJoin = this.connector.tablesJoin[this.type] as ExtraTablesJoin;

    // Add columns for join
    const joinTablesSchema = this.reqSchema.filter(f => f.join && f.join.includes(this.type));
    if (joinTablesSchema.length > 0) {
      if (!tablesJoin) {
        throw new ServerError('Needs to join tables, but no join is specified');
      }
      if (this.queries.length > 0) {
        const minimumJoin = this.queries[0].minimumSchemaTables(Object.keys(tablesJoin), joinTablesSchema);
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

  async getCollectionData(data: any[]) {
    const collectionColumn = this.collectionColumn;
    if (collectionColumn) {
      console.info('Collection by', collectionColumn);
      return flatArrayList(
        data.map(datum => {
          if (!datum[collectionColumn]) {
            datum[collectionColumn] = '{"": null}';
          }
          const collection = JSON.parse(datum[collectionColumn]);
          return Object.keys(collection).map(key => ({
            ...datum,
            [collectionColumn + '_key']: key,
            [collectionColumn + '_value']: collection[key],
          }));
        })
      );
    }

    return data;
  }

  formatData(data: any[]): any[] {
    const uniqueFieldNames = new Set(this.schema.map(f => f.name));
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
      uniqueFieldNames.forEach(c => (newD[c] = isRedundant(newObj[c]) ? null : newObj[c]));

      // Treat types correctly
      this.schema.forEach(f => {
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
        // Missing numbers should stay NULL
        // if (f.dataType === 'NUMBER' && newD[f.name] === null) {
        //   newD[f.name] = 0;
        // }
        if (
          f.semantics &&
          f.semantics.semanticGroup === 'DATETIME' &&
          f.semantics.semanticType !== 'YEAR_MONTH' &&
          f.semantics.semanticType !== 'MONTH'
        ) {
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
}
