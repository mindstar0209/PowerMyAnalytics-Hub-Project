import {DataConnector, ExtraTablesJoin} from './base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import * as express from 'express';
import {BadRequestError, ServerError} from '../../utils/errors/errors';
import {Dictionary, TypedDictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SchemaItem} from '../../utils/schema-maker/schema-maker';
import {intersect} from '../../utils/intersect/intersect';
import {ProviderAccountDocument} from './account.document';
import {isSubObject} from '../../utils/is-sub-object/is-sub-object';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {escapeDBString} from '../../utils/escape-db-string/escape-db-string';
import {AccountsService} from '../../services/accounts.service';
import {sql, SQLDatabaseService} from '../../services/sql-database/sql-database.service';
import {timeSplits} from '../../utils/cache-live-range/cache-live-range';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {flatten} from '../../../../shared/utils/flatten/flatten';
import {dmaName2Code} from '../../utils/dma/dma';
import {sumObjectsMetrics} from '../../utils/sub-objects/sum-objects';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OrganizationDocumentBilling} from '../../../../shared/types/organization';
import {ZohoSubscriptionsService} from '../../services/subscriptions/zoho.service';

export interface ReportRequestParams {
  dateRange: DateRange,
  fields: Set<string>,
  config: any,
  options: {
    aggregate?: boolean;
    orderBy?: string;
    descending?: boolean;
    limit?: number;
  }
}

export class DataConnectorReport {

  coverage?: DateRange;

  schema: SchemaItem[] = [];
  reqSchema: SchemaItem[] = []; // Filter to fields we can request
  collectionColumn: string | null = null;

  type: string = '';
  table: string = '';

  account: ProviderAccountDocument = {} as ProviderAccountDocument;
  queries: any[] = [];

  lifetimeReporting: boolean = false;
  forcedLive: boolean = false;
  isDateInvariant: boolean = false;

  cachedRanges: DateRange[] = [];
  liveRanges: DateRange[] = [];

  constructor(private connector: DataConnector, private params: ReportRequestParams, private organization: FirebaseFirestore.DocumentSnapshot, private req?: express.Request) {
    // TODO remove these checks after deploying all connectors
    if ('organizationId' in this.params.config) {
      delete this.params.config.organizationId;
    }

    if ('accountId' in this.params.config) {
      delete this.params.config.accountId;
    }
  }

  async init(accountSnapshot: FirebaseFirestore.DocumentSnapshot) {
    this.schema = await this.requestSchema();
    this.reqSchema = this.schema.filter(field => field.requestColumn);
    this.collectionColumn = this.verifyCollectionColumns(); // What collection is requested if any

    this.type = this.schemaType();
    this.account = await this.connector.provider.getAccount(accountSnapshot);

    if (this.type) { // If this report is not just predefined schema fields like subscription ID
      this.table = this.connector.type + '_' + this.type;

      this.queries = await this.getQueries();
      console.log('queries', this.queries);

      await this.updateUserUsage();

      await this.initCoverage();
    }
  }

  async initCoverage() {
    // Check time travel / live
    const isDateSegmented = Boolean(this.schema.find(c => c.name === this.connector.dateColumn));
    this.lifetimeReporting = !isDateSegmented && this.type in this.connector.lifetimeReporting;
    this.forcedLive = this.schema.some(c => c.live);
    this.isDateInvariant = this.connector.dateRangeInvariant.has(this.type);

    // Get coverage if needed
    if (this.lifetimeReporting || this.forcedLive || this.isDateInvariant) {
      this.coverage = {start: new Date(0), end: new Date(0)};
    } else {
      this.coverage = await sql.getCoverage(this.table, this.connector.dateColumn, this.queries);
    }
    console.info('Coverage', this.coverage);

    // Time Splits
    [this.cachedRanges, this.liveRanges] = timeSplits(this.coverage, this.params.dateRange, this.lifetimeReporting || this.isDateInvariant, this.forcedLive);
    console.info({
      cachedRanges: this.cachedRanges,
      liveRanges: this.liveRanges
    });
  }

  async get(): Promise<{ data: any[], schema: SchemaItem[] }> {
    let data = await this.getData();
    data = this.formatData(data);

    // Aggregate data
    if (this.params.options.aggregate) {
      const metrics = this.schema.filter(f => f.semantics && f.semantics.conceptType === 'METRIC').map(f => f.name);
      data = sumObjectsMetrics(data, metrics);
      console.info('Aggregated data', data.length, 'rows');
    }

    // Order By
    const orderBy = this.params.options.orderBy;
    if (orderBy) {
      const asc = this.params.options.descending ? -1 : 1;
      data.sort((a, b) => a[orderBy] > b[orderBy] ? asc : -asc);
    }

    // Limit data
    const limit = this.params.options.limit;
    if (limit) {
      data = data.slice(0, limit);
    }

    return {data, schema: this.schema};
  }


  extraParameters(): Dictionary<string | number> {
    const extra: Dictionary<string | number> = {};

    if (this.coverage) {
      extra.MinDate = toShortISO(this.coverage.start);
      extra.MaxDate = toShortISO(this.coverage.end);
    }

    if (this.req && this.req.organizationSnapshot) {
      const billing = this.req.organizationSnapshot.get('billing') as OrganizationDocumentBilling;
      extra.Subscription = billing.subscriptionId.slice(-7);
      extra.Trial = ZohoSubscriptionsService.isActive(billing.status) ? 'Active' : 'Expired';
      extra.Payment = ZohoSubscriptionsService.paymentURL(this.req.organizationSnapshot);
    }
    return extra
  }

  async requestSchema(): Promise<SchemaItem[]> {
    const schema = await this.connector.schema(this.req);

    // Check for deprecated fields
    const schemaFieldNames = new Set(schema.map(field => field.name));
    this.params.fields.forEach(name => {
      if (!schemaFieldNames.has(name)) {
        throw new BadRequestError(`Requested field "${name}" not found, and was probably deprecated.`);
      }
    });

    return schema.filter(field => this.params.fields.has(field.name))
  }

  sharedTables(tables: string[][]) {
    const possible: string[] | null = tables.reduce(intersect, null);
    if (!possible || possible.length === 0) {
      throw new BadRequestError('Can\'t mix and match fields from different tables');
    }
    console.log('Possible tables', possible);
    possible.sort((a, b) => 100 / this.connector.tablesPriority.indexOf(a) > 100 / this.connector.tablesPriority.indexOf(b) ? -1 : 1);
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
        throw new BadRequestError('Can only have one unique collection per request.');
      }
      const collectionColumn = collectionUniqueColumns[0];

      if (this.reqSchema.some(s => s.requestColumn !== collectionColumn && s.semantics && s.semantics.conceptType === 'METRIC')) {
        throw new BadRequestError('Can only have dimensions in a request with a collection, not metrics.');
      }

      return collectionColumn;
    }

    return null;
  }

  async getQueries(): Promise<any[]> {
    const queries: TypedDictionary<string, any[]> = await this.connector.queries(this.account);

    if (!(this.type in queries)) {
      throw new ServerError(`Report type ${this.type} is not in queries [${Object.keys(queries)}]`);
    }

    const qType: any[] = queries[this.type] as any[];
    if (qType.length === 0) {
      throw new ServerError(`No queries for report type ${this.type}`);
    }

    const config = this.params.config;

    const typeQueries = qType.filter(q => isSubObject(config, q) || isSubObject(q, config));
    if (typeQueries.length > 0) {
      return typeQueries;
    }

    const cmk: string | undefined = this.connector.configMainKey;
    if (cmk) {
      const qs = qType.filter(q => config[cmk].has(q[cmk]));
      if (qs.length > 0) {
        const configWithoutMain = JSON.parse(JSON.stringify(config));
        delete configWithoutMain[cmk];

        return qs.map(q => Object.assign(q, configWithoutMain));
      }
      throw new ServerError(`No queries for report type ${this.type} with config-main-key ${cmk}`);
    }

    return qType;
  }

  async updateUserUsage(): Promise<any> {
    const accountId = this.connector.provider.id(this.account);

    const connections = this.organization.get('connections');
    if (!connections) {
      throw new ServerError('Organization has no connections');
    }
    const accountConnection = connections[accountId];
    if (!accountConnection) {
      throw new ServerError('Organization has no connection to this account');
    }

    const usage = accountConnection.usage || {};
    if (!(this.connector.type in usage)) {
      usage[this.connector.type] = {};
    }

    const newUsages: Dictionary<string | null> = {};
    const cmk = this.connector.configMainKey;
    if (cmk) { // First case, when there is a main config key
      this.params.config[cmk].forEach((mainVal: string) => {
        newUsages[escapeDBString(mainVal)] = this.connector.getConfigName(this.account, {
          ...this.params.config, [cmk]: mainVal
        });
      });
    } else { // Second case, when no main config key
      newUsages[escapeDBString(this.account.id)] = this.connector.getConfigName(this.account, this.params.config);
    }

    const today = toShortISO(new Date());

    return Promise.all(Object.entries(newUsages).map(async ([usageKey, usageName]) => {
      if (usage[this.connector.type][usageKey] !== today) {
        await Promise.all([
          OrganizationsService.updateUsage(this.organization.id, accountId, this.connector.type, usageKey, usageName, today),
          AccountsService.updateUsage(accountId, this.connector.type, usageKey, usageName, today)
        ]);
      }
    }));
  }


  async getData() {
    const extra = this.extraParameters();

    if (this.reqSchema.length === 0 || this.params.dateRange.end < this.params.dateRange.start) {
      return [extra]; // Just the columns we can show the user
    }

    // Separate between main table schema and join tables
    const mainTableSchema = this.reqSchema.filter(f => f.tables.indexOf(this.type) > -1);
    const mainColumnNames = mainTableSchema.map(c => String(c.requestColumn));

    const tablesJoin = this.connector.tablesJoin[this.type];

    // Add columns for join
    const joinTablesSchema = this.reqSchema.filter(f => f.join && f.join.indexOf(this.type) > -1);
    if (joinTablesSchema.length > 0) {
      if (!tablesJoin) {
        throw new ServerError('Needs to join tables, but no join is specified');
      }
      Object.keys(tablesJoin).forEach(c => tablesJoin[c].keys.forEach(f => mainColumnNames.push(f)));
    }

    const uniqueMainColumnNames = Array.from(new Set(mainColumnNames));

    const mainData = await this.getMainData(uniqueMainColumnNames);
    const joinedData = await this.getJoinedData(mainData, joinTablesSchema);
    const data = await this.getCollectionData(joinedData);

    return data.map(d => Object.assign(d, extra));
  }

  async getCollectionData(data: any[]) {
    const collectionColumn = this.collectionColumn;
    if (collectionColumn) {
      console.info('Collection by', collectionColumn);
      return data.map(datum => {
        if (!datum[collectionColumn]) {
          datum[collectionColumn] = '{"": null}';
        }
        const collection = JSON.parse(datum[collectionColumn]);
        return Object.keys(collection).map((key) => ({
          ...datum,
          [collectionColumn + '_key']: key,
          [collectionColumn + '_value']: collection[key],
        }));
      }).reduce((a, b) => a.concat(b), []);
    }

    return data;
  }

  async getJoinedData(data: any[], schema: SchemaItem[]) {
    const tablesJoin = this.connector.tablesJoin[this.type];

    // Join data
    if (data.length > 0 && schema.length > 0) {
      const subRequests = this.minimumSchemaTables(Object.keys(tablesJoin), schema);
      console.log('Joining data', Object.keys(subRequests));

      await Promise.all(Object.keys(subRequests).map(async t => {
        const joinKeysNames = tablesJoin[t].keys;
        const joinKeys = joinKeysNames.map(k => '`' + this.connector.type + '_' + t + '`.`' + k + '`');

        const otherTables = new Set(this.getOtherTables(tablesJoin[t].extra));
        const subSchemaNames = subRequests[t]
          .map(c => '`' + this.connector.type + '_' + (c.tables.indexOf(t) > -1 ? t : c.tables.filter(ta => otherTables.has(ta))[0]) + '`.`' + c.requestColumn + '`')
          .concat(joinKeys);
        const uniqueSubSchemaNames = Array.from(new Set(subSchemaNames)).join(', ');

        const joinObjs: any[] = data.map(d => {
          const o: Dictionary = {};
          joinKeysNames.forEach((k, i) => o[joinKeys[i]] = d[k]);
          return o;
        });

        if(joinObjs.length > 2000) {
          // TODO figure out a better solution
          return;
        }

        let where = SQLDatabaseService.buildWhereFromKeys(joinObjs);

        // join filters
        if (tablesJoin[t].filters) {
          console.log('join use filters');
          (tablesJoin[t].filters as string[][]).forEach(([column, condition, value]) => {
            where = '(' + where + ')' + ' AND `' + this.connector.type + '_' + t + '`.`' + column + '`' + condition + '\'' + value + '\''
          });
        }

        const index: Dictionary = {};
        const indexKey = (obj: Dictionary) => joinKeysNames.map(k => obj[k]).join('-');

        const rows = await sql.query(`SELECT ${uniqueSubSchemaNames} FROM ${this.connector.type}_${t} ${this.joinTables(t, tablesJoin[t])} WHERE ${where}`);
        rows.forEach(row => index[indexKey(row)] = row);

        data.forEach(d => {
          const joined = index[indexKey(d)];
          if (joined) {
            Object.keys(joined).forEach(k => d[k] = joined[k]);
          }
        });
      }));
    }

    return data;
  }

  async getMainData(columns: string[]) {
    const cachePromise = this.getCachedData(columns);
    const livePromise = this.getLiveData(columns).then(liveData => {
      const now = new Date();
      liveData.forEach(d => d.dataFreshness = now);
      return liveData;
    });

    let data: any[][] = await Promise.all([livePromise, cachePromise]);
    data = data.reduce((a, b) => a.concat(b), []);
    console.log('Got main data!', data.length);

    return data;
  }

  async getCachedData(columns: string[]): Promise<any[]> {
    if (this.cachedRanges.length === 0) {
      return [];
    }

    const dateWhere = (col: string) => this.isDateInvariant ?
      '1 = 1' :
      '(' + this.cachedRanges.map(({start, end}) => `${col} BETWEEN "${toShortISO(start)}" AND "${toShortISO(end)} 23:59:59"`).join(') OR (') + ')';


    const where = SQLDatabaseService.buildWhereFromKeys(this.queries);

    const fields = columns.map(c => '`a`.`' + c + '`').join(', ');

    let query: string;
    if (this.lifetimeReporting) {
      console.info('Lifetime Reporting', this.lifetimeReporting);
      const [travelColumn, groupKeysArray] = this.connector.lifetimeReporting[this.type];
      const groupKeys = groupKeysArray.join(',');
      const innerSelect = `SELECT MAX(id) as id FROM ${this.table} WHERE (${where}) AND (${dateWhere(travelColumn)}) GROUP BY ${groupKeys}`;
      query = `SELECT ${fields} FROM ${this.table} a INNER JOIN (${innerSelect}) b ON a.id = b.id`;
    } else {
      query = `SELECT ${fields} FROM ${this.table} a WHERE (${where}) AND (${dateWhere(this.connector.dateColumn)})`;
    }

    return sql.query(query);
  }

  async getLiveData(columns: string[]): Promise<any[]> {
    const exclusive = this.connector.dateRangeExclusive.has(this.type);

    // Get all ranges, and split by max
    const ranges = this.liveRanges.map(dates => {
      const taskEnd = dates.end;
      if (exclusive) {
        taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
      }
      return splitDateRange({...dates, exclusive}, this.connector.dateRangeSensitive, this.type);
    }).reduce((a, b) => a.concat(b), []);

    const requests = ranges.map(async range => Promise.all(this.queries.map(async query => {
        const config = {type: this.type, ...query, fields: columns};
        const data = await this.connector.syncData(this.account, range, config);

        return data.filter(d => { // Only rows in relevant date range
          if (!(this.connector.dateColumn in d)) {
            return true;
          }
          const date = new Date(d[this.connector.dateColumn]);
          const end = Math.abs(Date.now() - range.end.getTime()) < dayTime ? new Date() : range.end;
          return date >= range.start && date <= end;
        });
      }))
    );

    try {
      const data: any[][][] = await Promise.all(requests);
      return data.reduce((a, b) => a.concat(b), []).reduce((a, b) => a.concat(b), []);
    } catch (e) {
      if (e.code && e.code > 0) {
        console.error('Live data error!', e);
        throw e;
      } else {
        console.error('Live data error!', e);
        throw new ServerError('We were unable to get live data for this component. Please try again in a few minutes.');
      }
    }
  }

  minimumSchemaTables(possible: string[], schema: any[]): Dictionary<SchemaItem[]> {
    // This is a heuristic. Checking every combination of tables would be reckless.
    let s = schema.map(f => ({...f, allTables: f.tables.concat(f.join || [])}));

    const tables: Dictionary<SchemaItem[]> = {};
    while (s.length > 0) {
      const counter: Dictionary<SchemaItem[]> = {};
      possible.forEach(t => counter[t] = s.filter(f => f.allTables.indexOf(t) > -1));
      const largest = Object.keys(counter).reduce((a, b) => counter[a].length > counter[b].length ? a : b);
      if (counter[largest].length === 0) {
        throw new Error('Couldn\'t join tables, missing top-level join')
      }
      tables[largest] = counter[largest];
      s = s.filter(f => f.allTables.indexOf(largest) === -1);
    }
    return tables;
  }

  joinTables(name: string, obj: Dictionary) {
    let joins = '';
    if (obj.extra) {
      Object.keys(obj.extra).forEach(t => {
        const keys = obj.extra[t].keys.map((k: string) => `${this.connector.type}_${name}.${k} = ${this.connector.type}_${t}.${k}`).join(' AND ');
        joins += ` LEFT JOIN ${this.connector.type}_${t} ON ${keys}`;
        if ('extra' in obj.extra[t]) {
          joins += this.joinTables(t, obj.extra[t]);
        }
      });
    }
    return joins
  }

  getOtherTables(join?: ExtraTablesJoin) {
    let arr: string[] = [];
    if (join) { // if .extra
      const types = Object.keys(join);

      arr = arr.concat(types);

      types.forEach(t => { // recursive call
        arr = arr.concat(this.getOtherTables(join[t].extra))
      })
    }
    return arr;
  }


  formatData(data: any[]): any[] {
    const uniqueFieldNames = new Set(this.schema.map(f => f.name));
    // Filter out the response for smaller payload
    return data.map(d => {
      const newObj = flatten(d);
      Object.keys(newObj).forEach(k => {
        if (k.indexOf('.') > -1) {
          newObj[k.split('.').join('__')] = newObj[k];
          delete newObj[k];
        }
      });

      const newD: Dictionary = {};
      uniqueFieldNames.forEach(c => newD[c] = newObj[c] || null);
      // Treat types correctly
      this.schema.forEach(f => {
        if (typeof newD[f.name] === 'string' && f.dataType === 'NUMBER') {
          newD[f.name] = Number(newD[f.name].replace(',', ''))
        }
        if (f.dataType === 'STRING' && newD[f.name] === null) {
          newD[f.name] = '';
        }
        if (f.dataType === 'NUMBER' && newD[f.name] === null) {
          newD[f.name] = 0;
        }

        if (f.semantics && f.semantics.semanticType === 'METRO_CODE') {
          if (!newD[f.name]) {
            const fullFieldName = f.name.split('_');
            fullFieldName.pop();
            newD[f.name] = newObj[fullFieldName.join('_')];
          }

          newD[f.name] = String(dmaName2Code(newD[f.name]))
        }
      });

      this.params.fields.forEach((f: string) => {
        if (!(f in newD)) {
          newD[f] = null;
        }
      });

      return newD;
    });
  }
}
