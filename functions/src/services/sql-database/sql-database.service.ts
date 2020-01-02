import {createPool as mysqlCreatePool, MysqlError, Pool} from 'mysql';
import {SQLGenerator} from './sql-database.service.utils';
import {DatabaseServiceConfig, DatabaseServiceConfigModel} from '../../config/sql-database';
import {DateRange} from '../../../../shared/interfaces/date-range';

const retryErrors = new Set(['ER_LOCK_DEADLOCK', 'ER_LOCK_WAIT_TIMEOUT', 'PROTOCOL_CONNECTION_LOST', 'ECONNREFUSED']);

export class SQLDatabaseService {
  db: Pool;

  constructor(private config: DatabaseServiceConfigModel) {
    this.db = mysqlCreatePool(this.config);
  }

  query(rawSql: string, values: any[][] = []): Promise<any[]> {
    const that = this;
    return new Promise((resolve, reject) => {
      const now = Date.now();
      this.db.query(rawSql, values, function (err: MysqlError | null, res?: any) {
        // @ts-ignore - yes, `this` refers to the `function`, not the class.
        console.info('SQL Executed', this.sql);
        console.info('SQL Took', (Date.now() - now) / 1000, 'seconds');


        if (err) {
          if (retryErrors.has(err.code)) {
            // Retry query, hope that lock has lifted
            console.warn('Query', err.code);
            setTimeout(() => that.query(rawSql, values).then(resolve).catch(reject), 2000);
          } else {
            reject(err);
          }
        } else {
          resolve(res);
        }
      });
    });
  }

  insert(table: string, arr: any[] | any) {
    const list = Array.isArray(arr) ? arr : [arr];
    if (list.length === 0) {
      return Promise.resolve({});
    }

    const keys = '`' + Object.keys(list[0]).join('`, `') + '`';
    const values = list.map(o => Object.keys(o).map(k => o[k]));

    return this.query('INSERT INTO `' + table + '` (' + keys + ') VALUES ? ', [values]);
  }

  static buildWhere(obj: any) { // TODO types
    return Object.keys(obj)
      .map(k => {
        if (Array.isArray(obj[k])) {
          return k + ' IN (\'' + obj[k].join('\',\'') + '\')';
        }

        const mainWhere = k + '=' + (typeof obj[k] === 'string' ? '\'' + obj[k] + '\'' : obj[k]);

        if (!obj[k]) {
          return `(${mainWhere} OR ${k} IS NULL)`
        }

        return mainWhere;
      }).join(' AND ');
  }

  static buildWhereFromKeys(keys: any[]) {
    return '(' + Array.from(new Set(keys.map(SQLDatabaseService.buildWhere))).join(') OR (') + ')'
  }

  remove(table: string, obj: any, additionalWhere = null) {
    let where = SQLDatabaseService.buildWhere(obj);

    if (additionalWhere) {
      if (where !== '') {
        where += ' AND ';
      }
      where += additionalWhere;
    }

    return this.query('DELETE FROM `' + table + '` WHERE ' + where);
  }

  async getTableColumns(table: string) {
    return this.query(`SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '${table}'`);
  }

  async createTable(table: string, sampleData: object[]) {
    console.log('Creating table', table);
    return this.query(SQLGenerator.createTable(table, sampleData));
  }

  async addColumn(table: string, column: string, values: any[]) {
    return this.query(SQLGenerator.addColumn(table, column, values));
  }

  async getCoverage(table: string, dateColumn: string, keys: any[]): Promise<DateRange> {
    const where = SQLDatabaseService.buildWhereFromKeys(keys);
    const query = `SELECT MAX(${dateColumn}) end, MIN(${dateColumn}) start FROM ${table} WHERE ${where})`;
    const coverage = (await this.query(query))[0];
    return {
      start: new Date(coverage.start),
      end: new Date(coverage.end)
    }
  }

  async getTableSchema(table: string, sampleData: any[]): Promise<{ [key: string]: string }> {
    let columns = await this.getTableColumns(table);
    if (columns.length === 0) { // If no such table exists, create it
      await this.createTable(table, sampleData);
      columns = await this.getTableColumns(table);
    }

    const s: { [key: string]: string } = {};
    columns.forEach(c => s[c.COLUMN_NAME] = SQLGenerator.sqlTypeToJavascriptType(c.DATA_TYPE));

    let newColumns = false;
    await Promise.all(Object.keys(sampleData[0]).map(async key => {
      if (!(key in s) && key.length <= 63) {
        console.warn('Table', table, 'Does not include', key, 'but data does');
        newColumns = true;
        try {
          await this.addColumn(table, key, sampleData.map(r => r[key]))
        } catch (e) {
          if (e.code !== 'ER_DUP_FIELDNAME') { // Another task already added this field
            throw e;
          }
        }
      }
    }));

    if (newColumns) {
      return this.getTableSchema(table, sampleData);
    }

    // TODO make sure types are correct
    // sampleData.forEach(datum => {
    //   Object.keys(datum).forEach(key => {
    //     if (!(key in s) && key.length <= 63) {
    //       console.warn('Table', table, 'Does not include', key, 'but data does');
    //
    //       const sql = SQLGenerator.addColumn(table, k, sampleData.map(r => r[k]));
    //       try {
    //         await this.addColumn(table, key, sampleData.map(r => r[k]))
    //       } catch (e) {
    //         if (e.code !== 'ER_DUP_FIELDNAME') { // Another task already added this field
    //           throw e;
    //         }
    //       }
    //     }
    //   });
    // });

    return s;
  }
}

export const sql = new SQLDatabaseService(DatabaseServiceConfig);
