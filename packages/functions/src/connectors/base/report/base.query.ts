import {SQLDatabaseService} from '../../../services/sql-database/sql-database.service';
import {timeSplits} from '../../../utils/cache-live-range/cache-live-range';
import {DataConnectorReport} from './base.report';
import {DateRange} from '../../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {escapeDBString} from '../../../utils/escape-db-string/escape-db-string';
import {dayTime, toShortISO} from '../../../../../shared/utils/date/date';
import {splitDateRange} from '../../../utils/split-date-range/split-date-range';
import {BadRequestError, ServerError} from '../../../utils/errors/errors';
import {ExtraTablesJoin, ExtraTablesJoinContent} from '../base.connector';
import {SchemaItem} from '../../../../../shared/types/connector';
import {accountsService, organizationsService} from '../../../services';
import {OrganizationAccountUsage} from '../../../../../shared/types/organization';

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

  tablesJoin = this.report.connector.tablesJoin[this.report.type] as ExtraTablesJoin;

  constructor(private report: DataConnectorReport, public query: any) {}

  async initCoverage() {
    // Get coverage if needed
    if (this.report.forcedLive || this.report.isDateInvariant) {
      this.coverage = {start: new Date(0), end: new Date(0)};
    } else if (
      (this.report.type in this.report.connector.lifetimeReporting &&
        !this.report.connector.lifetimeReporting[this.report.type][2]) ||
      this.report.forcedCache
    ) {
      this.coverage = {start: new Date(0), end: new Date()}; // Only cache request
    } else {
      this.coverage = await this.report.sql.getCoverage(this.report.table, this.report.dateColumn, [this.query]);
    }
    console.info('Coverage', this.coverage);

    // Time Splits
    [this.cachedRanges, this.liveRanges] = timeSplits(
      this.coverage,
      this.report.params.dateRange,
      this.report.lifetimeReporting || this.report.isDateInvariant,
      this.report.forcedLive,
      this.report.forcedCache
    );

    console.info({
      query: this.query,
      cachedRanges: this.cachedRanges,
      liveRanges: this.liveRanges,
    });
  }

  async updateUserUsage(accountId: string, usage: Dictionary<OrganizationAccountUsage>) {
    let unescapedKeys: string[];

    const cmk = this.report.connector.configMainKey;
    if (cmk) {
      // First case, when there is a main config key
      unescapedKeys = Array.isArray(this.query[cmk]) ? this.query[cmk] : [this.query[cmk]];
    } else {
      // Second case, when no main config key
      unescapedKeys = [this.report.account.id];
    }

    const keys: [string, string][] = unescapedKeys.map(k => [k, escapeDBString(k)]);
    const today = toShortISO(new Date());

    // Handle blocked accounts
    const blockedKeys = keys.filter(([_, k]) => usage[k] && !usage[k].isActive);
    if (blockedKeys.length > 0) {
      const blockedNames = blockedKeys.map(([_, k]) => usage[k].name).join(', ');
      throw new BadRequestError(
        `Requested accounts are blocked. | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/how-to-block-an-account ${blockedNames} `
      );
    }

    const changedKeys = keys.filter(([_, k]) => !usage[k] || usage[k].date !== today);
    if (changedKeys.length > 0) {
      const type = this.report.connector.type;
      const names: any[] = changedKeys.map(([k, _]) =>
        this.report.connector.getConfigName(this.report.account, {...this.query, [String(cmk)]: k})
      );
      const escapedKeys = changedKeys.map(([_, k]) => k);

      await Promise.all([
        organizationsService.updateUsage(this.report.organization.id, accountId, type, escapedKeys, names, today),
        accountsService.updateUsage(accountId, type, escapedKeys, names, today),
      ]);
    }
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
    if (this.report.isDateInvariant) {
      return '1 = 1';
    }

    const dateRanges = all ? [this.report.params.dateRange] : this.cachedRanges;

    return (
      '(' +
      dateRanges
        .map(({start, end}) => `${table}.${col} BETWEEN "${toShortISO(start)}" AND "${toShortISO(end)} 23:59:59"`)
        .join(') OR (') +
      ')'
    );
  }

  getMainDataQuery(columns: string[]): CachedDataQuery {
    const where = SQLDatabaseService.buildWhere(this.query, 'a');

    const schemaMap: Dictionary<SchemaItem> = {};
    this.report.fullSchema.forEach(f => (schemaMap[String(f.requestColumn)] = f));

    const fields = columns
      .filter(c => c in schemaMap)
      .map(c => schemaMap[c].customSql || '`a`.`' + c + '`')
      .map(c => c.replace('`' + this.report.table + '`', '`a`'))
      .join(', ');

    if (this.report.lifetimeReporting) {
      console.info('Lifetime Reporting', this.report.lifetimeReporting);

      // @ts-ignore
      const [travelColumn, groupKeysArray, isOnlyLastDay] = this.report.connector.lifetimeReporting[this.report.type];
      const groupKeys = groupKeysArray.join(', ');
      const dateWhere = isOnlyLastDay
        ? `a.date >= "${toShortISO((this.coverage as DateRange).end)}"`
        : this.dateWhere(this.report.dateColumn);
      const innerSelect = `SELECT MAX(id) as id FROM ${this.report.table} a WHERE (${where}) AND ${dateWhere} GROUP BY ${groupKeys}`;
      return {
        select: `SELECT ${fields}`,
        from: `FROM ${this.report.table} a`,
        join: `INNER JOIN (${innerSelect}) b ON a.id = b.id`,
      };
    } else {
      return {
        select: `SELECT ${fields}`,
        from: `FROM ${this.report.table} a`,
        where: `(${where}) AND ${this.dateWhere(this.report.dateColumn)}`,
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

    return this.report.sql.query(query, undefined, true, {timeout: 60000});
  }

  async getLiveData(columns: string[]): Promise<any[]> {
    const exclusive = this.report.connector.dateRangeExclusive.has(this.report.type);

    // Get all ranges, and split by max
    const ranges = this.liveRanges
      .map(dates => {
        const taskEnd = dates.end;
        if (exclusive) {
          taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
        }

        const secondaryKey = this.report.connector.dateRangeSensitiveSecondaryKey;
        const secondaryValue = secondaryKey ? this.query[secondaryKey] : undefined;
        return splitDateRange(
          {...dates, exclusive},
          this.report.connector.dateRangeSensitive,
          this.report.type,
          secondaryValue
        );
      })
      .reduce((a, b) => a.concat(b), []);

    const requests = ranges.map(async range => {
      const config = {type: this.report.type, ...this.query, fields: columns, ...this.report.params.options};
      const data = await this.report.connector.syncData(this.report.account, range, config);

      return data.filter(d => {
        // Only rows in relevant date range
        if (!(this.report.dateColumn in d)) {
          return true;
        }
        const date = new Date(d[this.report.dateColumn]);
        const end = Math.abs(Date.now() - range.end.getTime()) < dayTime ? new Date() : range.end;
        return date >= range.start && date <= end;
      });
    });

    try {
      let data: any[][] = await Promise.all(requests);
      data = data.reduce((a, b) => a.concat(b), []);
      if (this.report.connector.tasksIncludeQuery) {
        data = data.map(d => ({...this.query, ...d}));
      }
      return data;
    } catch (e) {
      if (e.code && e.code > 0) {
        console.error('Live data error!', e);
        throw e;
      } else {
        console.error('Live data error!', e);

        let msg = 'Unable to get live data for this component. Please try again in a few minutes.';
        if (!this.report.forcedLive) {
          msg += ` If this repeats, You may try backfilling at https://hub.powermyanalytics.com/organizations/${this.report.organization.id}/usage | See this article: https://support.powermyanalytics.com/portal/en/kb/articles/how-to-backfill-data-into-data-studio`;
        }
        msg += ` (Execution ID: ${this.report.executionId})`;
        throw new ServerError(msg);
      }
    }
  }

  extraParameters(): Dictionary<string | number> {
    const extra: Dictionary<string | number> = {};

    if (this.coverage) {
      extra.MinDate = toShortISO(this.coverage.start);
      extra.MaxDate = toShortISO(this.coverage.end);
    }

    const configName = this.report.connector.getConfigName(this.report.account, this.query, false);
    if (configName) {
      extra.configName = configName;
    } else {
      // for connectors with no sub-accounts - display account name
      extra.configName = this.report.account.name;
    }

    extra.dataSource = this.report.connector.title;
    extra.dataSourceLogo = `https://hub.powermyanalytics.com/assets/images/providers/${this.report.connector.logoName}.png`;

    // Filter out extra fields that weren't requested
    const reportFields = new Set(this.report.schema.map(s => s.name));
    Object.keys(extra)
      .filter(k => !reportFields.has(k))
      .forEach(k => delete extra[k]);

    return extra;
  }

  joinInfo(type: string, schema: SchemaItem[], skip: string[] = [], concatJoinKeys = true, groupMetrics = false) {
    const tablesJoin = this.tablesJoin[type] as ExtraTablesJoinContent;
    const joinKeysNames = tablesJoin.keys;
    const joinKeys = joinKeysNames.map(k => '`' + this.report.connector.type + '_' + type + '`.`' + k + '`');

    const otherTables = new Set(this.getOtherTables(tablesJoin.extra));
    const subSchemaNames = schema
      .map(c => {
        const colType = c.tables.includes(type) ? type : c.tables.filter(ta => otherTables.has(ta))[0];
        const col = '`' + this.report.connector.type + '_' + colType + '`.`' + c.requestColumn + '`';
        if (groupMetrics && c.semantics && c.semantics.conceptType === 'METRIC') {
          return `SUM(${col}) as \`${c.name}\``;
        }
        return col;
      })
      .concat(concatJoinKeys ? joinKeys : []);
    const uniqueSubSchemaNames = Array.from(new Set(subSchemaNames)).join(', ');

    const extraJoins = this.joinTables(type, tablesJoin, skip);

    return {joinKeysNames, joinKeys, uniqueSubSchemaNames, extraJoins};
  }

  async getJoinedCachedData(columns: string[], schema: SchemaItem[]): Promise<any[]> {
    if (this.cachedRanges.length === 0) {
      return [];
    }

    const mainQuery = this.getMainDataQuery(columns);
    mainQuery.join = mainQuery.join || '';

    const schemaDict: Dictionary<SchemaItem> = {};
    this.report.schema.forEach(s => (schemaDict[s.name] = s));

    const subRequests = this.minimumSchemaTables(Object.keys(this.tablesJoin), schema);

    console.log('subRequests', subRequests);

    // Check if group by is needed by the relation type of the table (many-to-many or many-to-one)
    const isUniqueJoin = Object.keys(subRequests)
      .map(t => (this.tablesJoin[t] as ExtraTablesJoinContent).isUnique)
      .reduce((a, b) => a && b, true);

    Object.keys(subRequests).forEach(t => {
      const {joinKeysNames, uniqueSubSchemaNames, extraJoins} = this.joinInfo(
        t,
        subRequests[t],
        Object.keys(subRequests),
        false,
        !isUniqueJoin
      );
      mainQuery.select += ', ' + uniqueSubSchemaNames;

      const joinContent = this.tablesJoin[t] as ExtraTablesJoinContent;
      const joinTableName = `${this.report.connector.type}_${t}`;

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

    return this.report.sql.query(query, undefined, true, {timeout: 60000});
  }

  async getJoinedData(data: any[], schema: SchemaItem[]) {
    // Join data
    if (data.length > 0 && schema.length > 0) {
      const subRequests = this.minimumSchemaTables(Object.keys(this.tablesJoin), schema);
      console.log('Joining data', Object.keys(subRequests));

      await Promise.all(
        Object.keys(subRequests).map(async t => {
          const {joinKeysNames, joinKeys, uniqueSubSchemaNames, extraJoins} = this.joinInfo(t, subRequests[t]);

          const joinObjs: any[] = data.map(d => {
            const o: Dictionary = {};
            joinKeysNames.forEach((k, i) => (o[joinKeys[i]] = d[k] || '')); // prevent undefined
            return o;
          });

          const table = `${this.report.connector.type}_${t}`;

          const additionalDateWhere = this.report.connector.dateRangeInvariant.has(t)
            ? ''
            : ' AND ' + this.dateWhere(this.report.dateColumn, true, table);

          const tablesJoin: ExtraTablesJoinContent = this.tablesJoin[t] as ExtraTablesJoinContent;

          let where = tablesJoin.canUseQuery
            ? SQLDatabaseService.buildWhereFromKeys([this.query], table) + additionalDateWhere
            : SQLDatabaseService.buildWhereFromKeys(joinObjs);

          // join filters
          if (tablesJoin.filters) {
            console.log('join use filters');
            tablesJoin.filters.forEach(([column, condition, value]) => {
              where =
                '(' +
                where +
                ')' +
                ' AND `' +
                this.report.connector.type +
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

          const rows = await this.report.sql.query(
            `SELECT ${uniqueSubSchemaNames} FROM ${table} ${extraJoins} WHERE ${where} ${isUniqueJoin}`,
            undefined,
            true,
            {timeout: 60000}
          );

          rows.forEach(row => (index[indexKey(row)] = row));

          let missingData = false; // Track whether data includes a valid index without data to join
          data.forEach(d => {
            const joined = index[indexKey(d)];
            if (joined) {
              Object.keys(joined).forEach(k => (d[k] = joined[k]));
            } else {
              if (joinKeysNames.some(k => d[k])) {
                missingData = true;
              }
            }
          });
          console.log('Join missing data', missingData);
        })
      );
    }

    return data;
  }

  getOtherTables(join?: ExtraTablesJoin) {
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

  minimumSchemaTables(possible: string[], schema: any[]): Dictionary<SchemaItem[]> {
    console.log('Finding minimum tables join for', possible);

    // This is a heuristic. Checking every combination of tables would be reckless.
    let s = schema.map(f => ({...f, allTables: f.tables.concat(f.join || [])}));

    const priority: Dictionary<number> = {};
    possible.forEach(t => (priority[t] = 1 / this.report.connector.tablesPriority.indexOf(t)));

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
    const t1 = type1 ? `${this.report.connector.type}_${type1}` : 'a';

    let onStr = keys.map((k: string) => `${t1}.${k} = ${this.report.connector.type}_${type2}.${k}`).join(' AND ');
    if (filters) {
      filters.forEach(([col, comparator, val]) => {
        onStr += ` AND ${this.report.connector.type}_${type2}.${col} ${comparator} "${val}"`;
      });
    }
    return onStr;
  }

  joinTables(name: string, obj: Dictionary, skip: string[]) {
    let joins = '';
    if (obj.extra) {
      Object.keys(obj.extra)
        .filter(t => skip.indexOf(t) === -1)
        .forEach((t: string) => {
          const keys = this.sqlJoinKeys(name, t, obj.extra[t].keys, obj.extra[t].filters);
          joins += ` LEFT JOIN ${this.report.connector.type}_${t} ON ${keys}`;
          if ('extra' in obj.extra[t]) {
            joins += this.joinTables(t, obj.extra[t], skip);
          }
        });
    }
    return joins;
  }
}
