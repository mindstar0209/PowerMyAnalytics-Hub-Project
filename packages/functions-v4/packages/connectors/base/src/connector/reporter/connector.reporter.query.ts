import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {SchemaItem} from '@pma/shared/types/connector';
import {timeSplits} from '@pma-functions/shared/src/cache-live-range/cache-live-range';
import {escapeDBString} from '@pma-functions/shared/src/escape-db-string/escape-db-string';
import {splitDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {DatabaseService} from '@pma-functions/database/src/database.service';
import {ConnectorReporter} from './connector.reporter';
import * as httpErrors from 'http-errors';
import {ConnectorReport, ConnectorReportJoin, LifetimeConnectorReport} from '../report/connector.report';

interface CachedDataQuery {
  select: string;
  from: string;
  join?: string;
  where?: string;
  group?: string;
}

export class ReportQuery {
  coverage?: DateRange;

  cachedRanges: DateRange[] = [];
  liveRanges: DateRange[] = [];

  tablesJoin = this.fullTablesJoin(this.reporter.report.joins);

  constructor(private reporter: ConnectorReporter, public query: any) {}

  private fullTablesJoin(joins: Dictionary<ConnectorReportJoin>) {
    const tables = Object.keys(joins);
    for (const table of tables) {
      const tableJoins = this.reporter.connector.reports.find(r => r.type === table)!.joins;
      if (Object.keys(tableJoins).length) {
        this.fullTablesJoin(tableJoins); // recursive call

        joins[table].extra = tableJoins;
        joins[table].depth = Math.max(...Object.values(tableJoins).map(j => j.depth!)) + 1; // max children depth + 1
      } else {
        joins[table].depth = 0; // leaf (no joins)
      }
    }

    return joins;
  }

  private reportTable() {
    return `${this.reporter.connector.type}_${this.reporter.report.type}`;
  }

  async initCoverage() {
    // Get coverage if needed
    if (this.reporter.forcedLive || this.reporter.isDateInvariant) {
      this.coverage = {start: new Date(0), end: new Date(0)};
    } else if (
      (this.reporter.lifetimeReporting && !(this.reporter.report as LifetimeConnectorReport).isOnlyLastDay) ||
      this.reporter.forcedCache
    ) {
      this.coverage = {start: new Date(0), end: new Date()}; // Only cache request
    } else {
      this.coverage = await this.reporter.sql.getCoverage(this.reportTable(), this.reporter.dateColumn, [this.query]);
    }
    console.info('Coverage', this.coverage);

    // Time Splits
    [this.cachedRanges, this.liveRanges] = timeSplits(
      this.coverage as DateRange,
      this.reporter.params.dateRange,
      this.reporter.lifetimeReporting || this.reporter.isDateInvariant,
      this.reporter.forcedLive,
      this.reporter.forcedCache
    );

    console.info({
      query: this.query,
      cachedRanges: this.cachedRanges,
      liveRanges: this.liveRanges,
    });
  }

  usageToUpdate(accountId: string, usage: Dictionary<string>) {
    let unescapedKeys: string[];

    const mainKeys = this.reporter.connector.config.mainKeys;
    if (mainKeys.length > 0) {
      const cmk = mainKeys[0];
      // First case, when there is a main config key
      unescapedKeys = Array.isArray(this.query[cmk]) ? this.query[cmk] : [this.query[cmk]];
    } else {
      // Second case, when no main config key
      unescapedKeys = [this.reporter.account.id];
    }

    const keys: string[] = unescapedKeys.map(k => escapeDBString(k));
    const today = toShortISO(new Date());

    const changedKeys = keys.filter(k => usage[k] !== today);
    const updateObj: Dictionary<string | null> = {};
    if (changedKeys.length > 0) {
      for (const escapedKey of changedKeys) {
        updateObj[escapedKey] = this.reporter.connector.config.getName(this.reporter.account, {...this.query});
      }
    }

    return updateObj;
  }

  async getData(uniqueMainColumnNames: string[], joinTablesSchema: SchemaItem[]): Promise<any[]> {
    const extra = this.extraParameters();

    let data: any[];
    if (this.liveRanges.length > 0) {
      const mainData = await this.getMainData(uniqueMainColumnNames);
      data = await this.getJoinedData(mainData, joinTablesSchema);
    } else if (joinTablesSchema.length === 0) {
      data = await this.getMainData(uniqueMainColumnNames);
    } else {
      data = await this.getJoinedCachedData(uniqueMainColumnNames, joinTablesSchema);
    }

    return data.map(d => Object.assign(d, extra));
  }

  async getMainData(columns: string[]) {
    const cachePromise = this.getCachedData(columns);
    const livePromise = this.getLiveData(columns).then(liveData => {
      const now = new Date();
      liveData.forEach(d => (d.dataFreshness = now));
      return liveData;
    });

    let data: any[][] = await Promise.all([livePromise, cachePromise]);
    data = data.reduce((a, b) => a.concat(b), []);
    console.log('Got main data!', data.length);

    return data;
  }

  dateWhere(col: string, all = false, table = 'a') {
    if (this.reporter.report.kind === 'invariant') {
      return '1 = 1';
    }

    const dateRanges = all ? [this.reporter.params.dateRange] : this.cachedRanges;

    return (
      '(' +
      dateRanges
        .map(({start, end}) => `${table}.${col} BETWEEN "${toShortISO(start)}" AND "${toShortISO(end)} 23:59:59"`)
        .join(') OR (') +
      ')'
    );
  }

  getMainDataQuery(columns: string[]): CachedDataQuery {
    const where = DatabaseService.buildWhere(this.query, 'a');

    const fullSchema = Object.values(this.reporter.schema.schemaMap);

    const schemaMap: Dictionary<SchemaItem> = {};
    fullSchema.forEach(f => (schemaMap[String(f.requestColumn)] = f));

    const fields = columns
      .filter(c => c in schemaMap)
      .map(c => schemaMap[c].customSql || '`a`.`' + c + '`')
      .map(c => c.replace('`' + this.reportTable() + '`', '`a`'))
      .join(', ');

    if (this.reporter.lifetimeReporting) {
      console.info('Lifetime Reporting', this.reporter.lifetimeReporting);

      const isOnlyLastDay = false; // TODO change facebook pages to augment the request dates.

      const groupKeys = (this.reporter.report as LifetimeConnectorReport).groupKeys.join(', ');
      const dateWhere = isOnlyLastDay
        ? `a.date >= "${toShortISO((this.coverage as DateRange).end)}"`
        : this.dateWhere(this.reporter.dateColumn);
      const innerSelect = `SELECT MAX(id) as id FROM ${this.reportTable()} a WHERE (${where}) AND ${dateWhere} GROUP BY ${groupKeys}`;
      return {
        select: `SELECT ${fields}`,
        from: `FROM ${this.reportTable()} a`,
        join: `INNER JOIN (${innerSelect}) b ON a.id = b.id`,
      };
    } else {
      return {
        select: `SELECT ${fields}`,
        from: `FROM ${this.reportTable()} a`,
        where: `(${where}) AND ${this.dateWhere(this.reporter.dateColumn)}`,
      };
    }
  }

  buildQuery(query: CachedDataQuery) {
    let str = query.select + ' ' + query.from;
    if (query.join) {
      str += ' ' + query.join;
    }
    if (query.where) {
      str += ' WHERE ' + query.where;
    }
    if (query.group) {
      str += ' GROUP BY ' + query.group;
    }
    return str;
  }

  async getCachedData(columns: string[]): Promise<any[]> {
    if (this.cachedRanges.length === 0) {
      return [];
    }

    const query = this.buildQuery(this.getMainDataQuery(columns));
    console.log('Getting main data', query);

    return this.reporter.sql.query(query, undefined, true, {timeout: 60000});
  }

  async getLiveData(columns: string[]): Promise<any[]> {
    const exclusive = this.reporter.report.isDateRangeExclusive;

    // Get all ranges, and split by max
    const ranges = this.liveRanges
      .map(dates => {
        const taskEnd = dates.end;
        if (exclusive) {
          taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
        }
        const secondaryKey = this.reporter.report.dateRangeSensitiveSecondaryKey;
        const secondaryValue = secondaryKey ? this.query[secondaryKey] : undefined;
        return splitDateRange(
          {...dates, exclusive},
          this.reporter.report.maxReportDays,
          this.reporter.report.type,
          secondaryValue
        );
      })
      .reduce((a, b) => a.concat(b), []);

    const requests = ranges.map(async range => {
      const config = {type: this.reporter.report.type, ...this.query, fields: columns, ...this.reporter.params.options};
      const data: Dictionary[] = await this.reporter.report.syncData(this.reporter.account, range, config);

      return data.filter(d => {
        // Only rows in relevant date range
        if (!(this.reporter.dateColumn in d)) {
          return true;
        }
        const date = new Date(d[this.reporter.dateColumn]);
        const end = Math.abs(Date.now() - range.end.getTime()) < dayTime ? new Date() : range.end;
        return date >= range.start && date <= end;
      });
    });

    try {
      let data: any[][] = await Promise.all(requests);
      data = data.reduce((a, b) => a.concat(b), []);
      if (this.reporter.report.tasksIncludeQuery) {
        data = data.map(d => ({...this.query, ...d}));
      }
      return data;
    } catch (e) {
      if ((e.code && e.code > 0) || (e.status && e.status > 0)) {
        console.error('Live data error!', e);
        throw e;
      } else {
        console.error('Live data error!', e);

        let msg = 'We were unable to get live data for this component. Please try again in a few minutes.';
        if (!this.reporter.forcedLive) {
          msg += ` If this repeats, You may try backfilling at https://hub.powermyanalytics.com/organizations/${this.reporter.organization.id}/usage`;
        }
        msg += ` (trace: ${this.reporter.reqParams.executionId})`;
        throw new httpErrors.InternalServerError(msg);
      }
    }
  }

  extraParameters(): Dictionary<string | number> {
    const extra: Dictionary<string | number> = {};

    if (this.coverage) {
      extra.MinDate = toShortISO(this.coverage.start);
      extra.MaxDate = toShortISO(this.coverage.end);
    }

    const configName = this.reporter.connector.config.getName(this.reporter.account, this.query, false);
    if (configName) {
      extra.configName = configName;
    } else {
      // for connectors with no sub-accounts - display account name
      extra.configName = this.reporter.account.name;
    }

    extra.dataSource = this.reporter.connector.metadata.title;
    extra.dataSourceLogo = `https://hub.powermyanalytics.com/assets/images/providers/${this.reporter.connector.metadata.logo}.png`;

    // Filter out extra fields that weren't requested
    const reportFields = new Set(this.reporter.schema.reportSchema.map(s => s.name));
    Object.keys(extra)
      .filter(k => !reportFields.has(k))
      .forEach(k => delete extra[k]);

    return extra;
  }

  joinInfo(
    type: string,
    schema: SchemaItem[],
    skip: Set<string> = new Set(),
    concatJoinKeys = true,
    groupMetrics = false
  ) {
    const tablesJoin = this.tablesJoin[type];
    const joinKeysNames = tablesJoin.keys;
    const joinKeys = joinKeysNames.map(k => '`' + this.reporter.connector.type + '_' + type + '`.`' + k + '`');

    // Add other tables
    const otherTables = new Set();
    for (const rType of Object.keys(this.tablesJoin)) {
      const report = this.reporter.connector.reports.find(r => r.type == rType) as ConnectorReport;
      for (const t of this.getOtherTables(report.joins)) {
        otherTables.add(t);
      }
    }

    const usedTables = new Set<string>();
    const subSchemaNames = schema
      .map(c => {
        let table = type;
        if (!c.tables.includes(type)) {
          table = c.tables.filter(ta => otherTables.has(ta))[0];
          usedTables.add(table);
        }
        const col = '`' + this.reporter.connector.type + '_' + table + '`.`' + c.requestColumn + '`';
        if (groupMetrics && c.semantics && c.semantics.conceptType === 'METRIC') {
          return `SUM(${col}) as \`${c.name}\``;
        }
        return col;
      })
      .concat(concatJoinKeys ? joinKeys : []);
    const uniqueSubSchemaNames = Array.from(new Set(subSchemaNames)).join(', ');

    const extraJoins = this.joinTables(type, tablesJoin, usedTables, skip);

    return {joinKeysNames, joinKeys, uniqueSubSchemaNames, extraJoins};
  }

  async getJoinedCachedData(columns: string[], schema: SchemaItem[]): Promise<any[]> {
    if (this.cachedRanges.length === 0) {
      return [];
    }

    const mainQuery = this.getMainDataQuery(columns);
    mainQuery.join = mainQuery.join || '';

    const schemaDict: Dictionary<SchemaItem> = {};
    this.reporter.schema.requestSchema.forEach(s => (schemaDict[s.name] = s));

    const subRequests = this.minimumSchemaTables(schema);

    console.log('subRequests', Object.keys(subRequests));

    // Check if group by is needed by the relation type of the table (many-to-many or many-to-one)
    const isUniqueJoin = Object.keys(subRequests)
      .map(t => this.tablesJoin[t].isUnique)
      .reduce((a, b) => a && b, true);

    const skip = new Set(Object.keys(subRequests));
    Object.keys(subRequests).forEach(t => {
      const {joinKeysNames, uniqueSubSchemaNames, extraJoins} = this.joinInfo(
        t,
        subRequests[t],
        skip,
        false,
        !isUniqueJoin
      );
      mainQuery.select += ', ' + uniqueSubSchemaNames;

      const joinContent = this.tablesJoin[t];
      const joinTableName = `${this.reporter.connector.type}_${t}`;

      const keys = this.sqlJoinKeys(null, t, joinKeysNames, joinContent.filters);
      let extraOn = '';
      if (joinContent.onlyLastRow) {
        const innerKeys = keys.replace(new RegExp(joinTableName, 'g'), `${joinTableName}_inner`);
        extraOn = `AND ${joinTableName}.id = (SELECT MAX(id) FROM ${joinTableName} ${joinTableName}_inner WHERE ${innerKeys} LIMIT 1)`;
      }
      mainQuery.join += ` LEFT JOIN ${joinTableName} ON ${keys} ${extraOn} ` + extraJoins;
    });

    if (!isUniqueJoin) {
      mainQuery.group = 'a.id'; // Only need to group by ID to ensure uniqueness
    }

    const query = this.buildQuery(mainQuery);
    console.log('getJoinedCachedData', query);

    return this.reporter.sql.query(query, undefined, true, {timeout: 60000});
  }

  async getJoinedData(data: any[], schema: SchemaItem[]) {
    // Join data
    if (data.length > 0 && schema.length > 0) {
      const subRequests = this.minimumSchemaTables(schema);
      console.log('Joining data', Object.keys(subRequests));

      await Promise.all(
        Object.keys(subRequests).map(async t => {
          const {joinKeysNames, joinKeys, uniqueSubSchemaNames, extraJoins} = this.joinInfo(t, subRequests[t]);

          const joinObjs: any[] = data.map(d => {
            const o: Dictionary = {};
            joinKeysNames.forEach((k, i) => (o[joinKeys[i]] = d[k] || '')); // prevent undefined
            return o;
          });

          const table = `${this.reporter.connector.type}_${t}`;
          const tReport = this.reporter.connector.reports.find(r => r.type === t) as ConnectorReport;
          const additionalDateWhere =
            tReport.kind === 'invariant' ? '' : ' AND ' + this.dateWhere(this.reporter.dateColumn, true, table);

          const tablesJoin = this.tablesJoin[t];

          let where = tablesJoin.canUseQuery
            ? DatabaseService.buildWhereFromKeys([this.query], table) + additionalDateWhere
            : DatabaseService.buildWhereFromKeys(joinObjs);

          // join filters
          const filters = tablesJoin.filters;
          if (filters) {
            console.log('join use filters');
            filters.forEach(([column, condition, value]: string[]) => {
              where =
                '(' +
                where +
                ')' +
                ' AND `' +
                this.reporter.connector.type +
                '_' +
                t +
                '`.`' +
                column +
                '`' +
                condition +
                "'" +
                value +
                "'";
            });
          }

          const index: Dictionary = {};
          const indexKey = (obj: Dictionary) => joinKeysNames.map(k => obj[k]).join('-');

          const isUniqueJoin = tablesJoin.isUnique
            ? ''
            : ` GROUP BY ${joinKeysNames.map(k => `\`${table}\`.\`${k}\``).join(',')}`;

          const rows: Dictionary[] = await this.reporter.sql.query(
            `SELECT ${uniqueSubSchemaNames} FROM ${table} ${extraJoins} WHERE ${where} ${isUniqueJoin}`
          );

          rows.forEach(row => (index[indexKey(row)] = row));

          data.forEach(d => {
            const joined = index[indexKey(d)];
            if (joined) {
              Object.keys(joined).forEach(k => (d[k] = joined[k]));
            } else {
              // console.log("missing", d.KeywordId, d.TimePeriod)
            }
          });
        })
      );
    }

    return data;
  }

  getOtherTables(join?: Dictionary<ConnectorReportJoin>) {
    let arr: string[] = [];
    if (join) {
      // if .extra
      const types = Object.keys(join);

      arr = arr.concat(types);

      Object.values(join).forEach((joinT: any) => {
        // recursive call
        arr = arr.concat(this.getOtherTables(joinT.extra));
      });
    }
    return arr;
  }

  minimumSchemaTables(schema: any[]): Dictionary<SchemaItem[]> {
    const possible = Object.keys(this.tablesJoin);

    // This is a heuristic. Checking every combination of tables would be reckless.
    let s = schema.map(f => ({...f, allTables: f.tables.concat(f.join || [])}));

    const priority: Dictionary<number> = {};
    possible.forEach(t => (priority[t] = 1 / this.reporter.connector.reports.findIndex(report => report.type === t)));

    const tables: Dictionary<SchemaItem[]> = {};
    while (s.length > 0) {
      const counter: Dictionary<SchemaItem[]> = {};
      possible.forEach(t => (counter[t] = s.filter(f => f.allTables.indexOf(t) > -1)));

      const largest = Object.keys(counter).reduce((a, b) =>
        counter[a].length > counter[b].length
          ? a // if a is larger than b
          : counter[a].length === counter[b].length && priority[a] > priority[b]
          ? a
          : b
      ); // if they are the same, but a has priority, choose a, otherwise b

      if (counter[largest].length === 0) {
        console.error('Current tables', tables);
        console.error('Counter', counter);
        console.error(
          'Fields',
          s.map(f => f.name)
        );
        throw new Error("Couldn't join tables, missing top-level join");
      }
      tables[largest] = counter[largest];
      s = s.filter(f => f.allTables.indexOf(largest) === -1);
    }
    return tables;
  }

  sqlJoinKeys(type1: string | null, type2: string, keys: string[], filters?: string[][]) {
    const t1 = type1 ? `${this.reporter.connector.type}_${type1}` : 'a';

    let onStr = keys.map((k: string) => `${t1}.${k} = ${this.reporter.connector.type}_${type2}.${k}`).join(' AND ');
    if (filters) {
      filters.forEach(([col, comparator, val]) => {
        onStr += ` AND ${this.reporter.connector.type}_${type2}.${col} ${comparator} "${val}"`;
      });
    }
    return onStr;
  }

  joinTables(name: string, obj: Dictionary, usedTables: Set<string>, skip: Set<string>) {
    const joins = this.joinTablesArray(name, obj, usedTables, skip);
    return joins.map(({table, keys}) => `LEFT JOIN ${this.reporter.connector.type}_${table} ON ${keys}`).join(' ');
  }

  joinTablesArray(name: string, obj: Dictionary, usedTables: Set<string>, skip: Set<string>, shouldUpdate = true) {
    let joins: {table: string; keys: string}[] = [];

    if (usedTables.size === 0) {
      return joins;
    }

    if (obj.extra) {
      const extra = Object.keys(obj.extra).sort((a, b) => obj.extra[a].depth - obj.extra[b].depth); // find optimal path
      for (const t of extra) {
        if (!skip.has(t)) {
          const keys = this.sqlJoinKeys(name, t, obj.extra[t].keys, obj.extra[t].filters);
          let join = [{table: t, keys}];
          if ('extra' in obj.extra[t]) {
            join = join.concat(this.joinTablesArray(t, obj.extra[t], usedTables, skip, false));
          }

          const joinTables = join.map(j => j.table);
          const intersection = joinTables.filter(x => usedTables.has(x));

          // we have value from this join
          if (intersection.length > 0) {
            // only update if we are at the top level (not in recursive call)
            if (shouldUpdate) {
              for (const table of joinTables) {
                skip.add(table);
              }
              for (const table of intersection) {
                usedTables.delete(table);
              }
            }

            joins = joins.concat(join);
          }
        }
      }
    }

    return joins;
  }
}
