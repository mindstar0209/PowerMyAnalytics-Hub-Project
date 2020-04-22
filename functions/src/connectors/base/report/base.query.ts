import {sql, SQLDatabaseService} from '../../../services/sql-database/sql-database.service';
import {timeSplits} from '../../../utils/cache-live-range/cache-live-range';
import {DataConnectorReport} from './base.report';
import {DateRange} from '../../../../../shared/interfaces/date-range';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';
import {escapeDBString} from '../../../utils/escape-db-string/escape-db-string';
import {dayTime, toShortISO} from '../../../../../shared/utils/date/date';
import {OrganizationsService} from '../../../services/organizations/organizations.service';
import {AccountsService} from '../../../services/accounts.service';
import {SchemaItem} from '../../../utils/schema-maker/schema-maker';
import {splitDateRange} from '../../../utils/split-date-range/split-date-range';
import {ServerError} from '../../../utils/errors/errors';
import {ExtraTablesJoin} from '../base.connector';

export class ReportQuery {
  coverage?: DateRange;

  cachedRanges: DateRange[] = [];
  liveRanges: DateRange[] = [];

  constructor(private report: DataConnectorReport, public query: any) {
  }

  async initCoverage() {
    // Get coverage if needed
    if (this.report.forcedLive || this.report.isDateInvariant) {
      this.coverage = {start: new Date(0), end: new Date(0)};
    } else if(this.report.type in this.report.connector.lifetimeReporting) {
      this.coverage = {start: new Date(0), end: new Date()}; // Only cache request
    } else {
      this.coverage = await sql.getCoverage(this.report.table, this.report.connector.dateColumn, [this.query]);
    }
    console.info('Coverage', this.coverage);

    // Time Splits
    [this.cachedRanges, this.liveRanges] = timeSplits(this.coverage, this.report.params.dateRange,
      this.report.lifetimeReporting || this.report.isDateInvariant, this.report.forcedLive);

    console.info({
      query: this.query,
      cachedRanges: this.cachedRanges,
      liveRanges: this.liveRanges
    });
  }

  async updateUserUsage(accountId: string, usage: Dictionary<string>) {
    let key: string;

    const cmk = this.report.connector.configMainKey;
    if (cmk) { // First case, when there is a main config key
      key = escapeDBString(this.query[cmk]);
    } else { // Second case, when no main config key
      key = escapeDBString(this.report.account.id);
    }

    const today = toShortISO(new Date());

    if (usage[key] !== today) {
      const name = this.report.connector.getConfigName(this.report.account, this.query);
      const type = this.report.connector.type;

      await Promise.all([
        OrganizationsService.updateUsage(this.report.organization.id, accountId, type, key, name, today),
        AccountsService.updateUsage(accountId, type, key, name, today),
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
      // const mainData = await this.getJoinedCachedData(uniqueMainColumnNames, joinTablesSchema);
      data = await this.getMainData(uniqueMainColumnNames);
    }

    return data.map(d => Object.assign(d, extra));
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

    const dateWhere = (col: string) => this.report.isDateInvariant ?
      '1 = 1' :
      '(' + this.cachedRanges.map(({start, end}) => `${col} BETWEEN "${toShortISO(start)}" AND "${toShortISO(end)} 23:59:59"`).join(') OR (') + ')';


    const where = SQLDatabaseService.buildWhere(this.query);

    const fields = columns.map(c => '`a`.`' + c + '`').join(', ');

    let query: string;
    if (this.report.lifetimeReporting) {
      console.info('Lifetime Reporting', this.report.lifetimeReporting);
      const [travelColumn, groupKeysArray] = this.report.connector.lifetimeReporting[this.report.type];
      const groupKeys = groupKeysArray.join(',');
      const innerSelect = `SELECT MAX(id) as id FROM ${this.report.table} WHERE (${where}) AND (${dateWhere(travelColumn)}) GROUP BY ${groupKeys}`;
      query = `SELECT ${fields} FROM ${this.report.table} a INNER JOIN (${innerSelect}) b ON a.id = b.id`;
    } else {
      query = `SELECT ${fields} FROM ${this.report.table} a WHERE (${where}) AND (${dateWhere(this.report.connector.dateColumn)})`;
    }

    return sql.query(query);
  }

  async getLiveData(columns: string[]): Promise<any[]> {
    const exclusive = this.report.connector.dateRangeExclusive.has(this.report.type);

    // Get all ranges, and split by max
    const ranges = this.liveRanges.map(dates => {
      const taskEnd = dates.end;
      if (exclusive) {
        taskEnd.setDate(taskEnd.getDate() + 1); // date range is exclusive
      }
      return splitDateRange({...dates, exclusive}, this.report.connector.dateRangeSensitive, this.report.type);
    }).reduce((a, b) => a.concat(b), []);

    const requests = ranges.map(async range => {
      const config = {type: this.report.type, ...this.query, fields: columns};
      const data = await this.report.connector.syncData(this.report.account, range, config);

      return data.filter(d => { // Only rows in relevant date range
        if (!(this.report.connector.dateColumn in d)) {
          return true;
        }
        const date = new Date(d[this.report.connector.dateColumn]);
        const end = Math.abs(Date.now() - range.end.getTime()) < dayTime ? new Date() : range.end;
        return date >= range.start && date <= end;
      });
    });

    try {
      const data: any[][] = await Promise.all(requests);
      return data.reduce((a, b) => a.concat(b), []);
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


  extraParameters(): Dictionary<string | number> {
    const extra: Dictionary<string | number> = {};

    if (this.coverage) {
      extra.MinDate = toShortISO(this.coverage.start);
      extra.MaxDate = toShortISO(this.coverage.end);
    }

    return extra
  }

  async getJoinedData(data: any[], schema: SchemaItem[]) {
    const tablesJoin = this.report.connector.tablesJoin[this.report.type];

    // Join data
    if (data.length > 0 && schema.length > 0) {
      const subRequests = this.minimumSchemaTables(Object.keys(tablesJoin), schema);
      console.log('Joining data', Object.keys(subRequests));

      await Promise.all(Object.keys(subRequests).map(async t => {
        const joinKeysNames = tablesJoin[t].keys;
        const joinKeys = joinKeysNames.map(k => '`' + this.report.connector.type + '_' + t + '`.`' + k + '`');

        const otherTables = new Set(this.getOtherTables(tablesJoin[t].extra));
        const subSchemaNames = subRequests[t]
          .map(c => '`' + this.report.connector.type + '_' + (c.tables.indexOf(t) > -1 ? t : c.tables.filter(ta => otherTables.has(ta))[0]) + '`.`' + c.requestColumn + '`')
          .concat(joinKeys);
        const uniqueSubSchemaNames = Array.from(new Set(subSchemaNames)).join(', ');

        const joinObjs: any[] = data.map(d => {
          const o: Dictionary = {};
          joinKeysNames.forEach((k, i) => o[joinKeys[i]] = d[k]);
          return o;
        });
        let where = SQLDatabaseService.buildWhereFromKeys(joinObjs);

        // join filters
        if (tablesJoin[t].filters) {
          console.log('join use filters');
          (tablesJoin[t].filters as string[][]).forEach(([column, condition, value]) => {
            where = '(' + where + ')' + ' AND `' + this.report.connector.type + '_' + t + '`.`' + column + '`' + condition + '\'' + value + '\''
          });
        }

        const index: Dictionary = {};
        const indexKey = (obj: Dictionary) => joinKeysNames.map(k => obj[k]).join('-');

        const rows = await sql.query(`SELECT ${uniqueSubSchemaNames} FROM ${this.report.connector.type}_${t} ${this.joinTables(t, tablesJoin[t])} WHERE ${where}`);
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
        const keys = obj.extra[t].keys.map((k: string) => `${this.report.connector.type}_${name}.${k} = ${this.report.connector.type}_${t}.${k}`).join(' AND ');
        joins += ` LEFT JOIN ${this.report.connector.type}_${t} ON ${keys}`;
        if ('extra' in obj.extra[t]) {
          joins += this.joinTables(t, obj.extra[t]);
        }
      });
    }
    return joins
  }
}
