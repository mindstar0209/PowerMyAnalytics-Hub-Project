import {createPool as mysqlCreatePool, Pool, QueryError, QueryOptions} from 'mysql2';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {OrganizationDocumentSQLDatabase} from '@pma/shared/types/organization';
import {mysqlDate, toShortISO} from '@pma/shared/utils/date/date';
import tunnel from './ssh-tunnel.service';
import {DatabaseServiceConfigModel} from './database.config';
import {SQLGenerator} from './database.service.utils';
import {decrypt} from '@pma-functions/encryption/src/encryption';
import {OrganizationsService} from '@pma-functions/core/src/services/organizations/organizations.service';
import {WebClient} from '@slack/web-api';
import {currentTotalMemory, memoryLog} from '@pma/shared/utils/inspect/memory';

export const DB_RETRY_ERRORS = new Set([
  'ER_LOCK_DEADLOCK',
  'ER_LOCK_WAIT_TIMEOUT',
  'PROTOCOL_CONNECTION_LOST',
  'ECONNREFUSED',
]); // ER_CON_COUNT_ERROR - retry on connections count is making the problem worse

const SCIENTIFIC_NUMBER = /^-?[1-9](?:\.\d+)?[Ee][-+]?\d+$/g;

export class DatabaseService {
  db: Promise<Pool>;
  database: string;

  private static organizationsService: OrganizationsService;

  static init(organizationsService: OrganizationsService) {
    DatabaseService.organizationsService = organizationsService;
  }

  constructor(
    public config: DatabaseServiceConfigModel,
    private destructor?: CallableFunction,
    useTunnel = false
  ) {
    this.db = new Promise(async (resolve, reject) => {
      try {
        let port = config.port ?? 3306;
        if (useTunnel) {
          const {tunnelPort} = await tunnel.getTunnel(config.host, port);
          port = tunnelPort;
        }

        const pool = mysqlCreatePool({
          connectionLimit: 5, // Per cloud function, this might be too many.
          connectTimeout: 60000,
          ...this.config,
          host: useTunnel ? '127.0.0.1' : config.host, // if we use tunnel, we need to connect to localhost
          port,
          charset: 'utf8mb4_unicode_ci',
          multipleStatements: true,
        });
        process.on('exit', () => pool.end());
        resolve(pool);
      } catch (err) {
        console.error(err);
        reject(err);
      }
    });

    this.database = config.database;
  }

  // private manageOpenConnections() {
  //   process.on('exit', async () => {
  //     try {
  //       (await this.db).end();
  //     } catch (err) {
  //       console.warn('Connection pool is already closed');
  //     }
  //   });
  // }

  static async getOrganizationDatabase(organizationId: string) {
    const organization = await DatabaseService.organizationsService.get(organizationId);
    const sqlDatabase = organization.get('sqlDatabase');
    if (sqlDatabase) {
      return DatabaseService.fromOrganizationSQL(sqlDatabase, organizationId);
    }
    return null;
  }

  static async fromOrganizationSQL(orgConfig: OrganizationDocumentSQLDatabase, organizationId: string, failOk = false) {
    const destructor = async (isConnected: boolean) => {
      if (!isConnected && failOk) {
        return;
      }
      const now = new Date();
      if (orgConfig.status) {
        const statusChanged = orgConfig.status.isValid !== isConnected;
        const dateDiff = toShortISO(orgConfig.status.lastCheck.toDate()) !== toShortISO(now);

        // Notify organization when the connection becomes invalid
        // if (statusChanged && !orgConfig.status.isValid) {
        //   const orgRef = this.organizationsService.organizationRef(organizationId);
        //   await this.notificationService.notifySqlConnectionInvalid(orgConfig.host, orgConfig.database, [orgRef]); TODO
        // }

        if (!statusChanged && !dateDiff) {
          return;
        }
      }

      return DatabaseService.organizationsService.update<any>(organizationId, {
        'sqlDatabase.status': {
          isValid: isConnected,
          lastCheck: now,
        },
      });
    };

    const config: any = {...orgConfig};
    if ('status' in config) {
      delete config.status;
    }

    const db = new DatabaseService(
      {
        ...config,
        password: decrypt(config.password),
        connectionLimit: 1,
      },
      destructor,
      true
    );

    let flagsQuery = "SET sql_mode = 'STRICT_TRANS_TABLES';";

    const maxPacketRows = await db.query('SHOW GLOBAL VARIABLES LIKE "max_allowed_packet"');
    const maxPacket = maxPacketRows.length > 0 ? Number(maxPacketRows[0].Value) : 0;
    if (maxPacket < 536870912) {
      flagsQuery += 'SET GLOBAL max_allowed_packet = 536870912;';
    }

    try {
      await db.query(flagsQuery);
    } catch (e) {
      await db.destroy(false);
      throw e;
    }

    return db;
  }

  static buildWhere(obj: any, table?: string) {
    return Object.keys(obj)
      .map(k => {
        const col = table ? `\`${table}\`.\`${k}\`` : k;
        if (Array.isArray(obj[k])) {
          return col + ' IN ("' + obj[k].join('","') + '")';
        }

        const val = obj[k] instanceof Date ? obj[k].toISOString() : obj[k];
        const mainWhere = col + '=' + (typeof val === 'string' ? '"' + val + '"' : val);

        if (!obj[k]) {
          return `(${mainWhere} OR ${col} IS NULL)`;
        }

        return mainWhere;
      })
      .join(' AND ');
  }

  static buildWhereFromKeys(keys: any[], table?: string) {
    return '(' + Array.from(new Set(keys.map(k => DatabaseService.buildWhere(k, table)))).join(') OR (') + ')';
  }

  /**
   *   Usage example:
   *   asyncGenerator = db.streamQuery("SELECT ...");
   *   mappedAsyncGenerator = mapAsyncGenerator(generator, (record) => 2)
   *   filteredAsyncGenerator = filterAsyncGenerator(fixedBlaBla, (record) => record > 1)
   *
   *   for await (const row of generator) {
   *      i++;
   *   }
   *   or
   *   asArray = asyncGeneratorToArray(generator);
   *    */

  async *streamQuery(sql: string, log = true, options: Partial<QueryOptions> = {}): AsyncGenerator<any> {
    const currentDate = Date.now();
    const query = (await this.db).query({...options, sql: sql});
    const recordStream = query.stream({highWaterMark: 1000});
    let recordsNumber = 0;

    recordStream
      .on('result', () => {
        ++recordsNumber;
      })
      .on('error', (error: QueryError) => {
        console.log(`got error on ${recordsNumber} record`);
      })
      .on('end', () => {
        if (log) {
          const executedSql = sql.slice(0, 1000);
          console.info('SQL stream Executed', {
            seconds: (Date.now() - currentDate) / 1000,
            truncated: executedSql,
            config: {database: this.config.database, host: this.config.host},
          });
          console.log(`ended with ${recordsNumber} records`);
        }
      });

    let index = 0;
    for await (const record of recordStream) {
      if (log && index % 100000 == 0) {
        memoryLog(`QUERY STREAM ${index}`);
      }
      index++;
      yield record;
    }
  }

  query(
    rawSql: string,
    values: any[][] = [],
    log = true,
    options: Partial<QueryOptions> = {},
    allowRetry = true
  ): Promise<any[]> {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const that = this;

    return new Promise(async (resolve, reject) => {
      const now = Date.now();
      if (log) {
        console.info('SQL Executing', rawSql.slice(0, 1000));
      }
      (await this.db).query({...options, sql: rawSql, values}, function (err: QueryError | null, res?: any) {
        if (log) {
          // @ts-ignore
          const executedSql = this.sql.slice(0, 1000); //  yes, `this` refers to the `function`, not the class.
          console.info('SQL Executed', {
            seconds: (Date.now() - now) / 1000,
            status: err ? 'error' : 'success',
            truncated: executedSql,
            config: {database: that.config.database, host: that.config.host},
            memory: currentTotalMemory(),
          });
        }

        if (err) {
          if (err.code === 'PROTOCOL_SEQUENCE_TIMEOUT') {
            // TODO handle somehow
          }

          if (DB_RETRY_ERRORS.has(err.code) && allowRetry) {
            // Retry query, hope that lock has lifted
            console.warn('Query', err.code);
            setTimeout(() => that.query(rawSql, values, log, options).then(resolve).catch(reject), 2000);
          } else {
            reject(err);
          }
        } else {
          resolve(res);
        }
      });
    });
  }

  insert(table: string, arr: any[] | any, options: Partial<QueryOptions> = {}) {
    const list = Array.isArray(arr) ? arr : [arr];
    if (list.length === 0) {
      return Promise.resolve({});
    }

    memoryLog('Inserting', list.length);

    const allKeys = this.getAllKeys(list);

    const keys = '`' + allKeys.join('`, `') + '`';
    const values = list.map(o => allKeys.map(k => (k in o ? o[k] : null)));

    return this.query('REPLACE INTO `' + table + '` (' + keys + ') VALUES ? ', [values], true, {
      timeout: 540000,
      ...options,
    });
  }

  update(table: string, obj: Dictionary, where: Dictionary, options: Partial<QueryOptions> = {}) {
    const whereStr = DatabaseService.buildWhere(where);

    const values = Object.values(obj);
    const set = Object.keys(obj)
      .map(k => '`' + k + '` = ?')
      .join(', ');

    return this.query('UPDATE `' + table + '` SET ' + set + ' WHERE ' + whereStr, values, true, options);
  }

  remove(table: string, obj: Dictionary, additionalWhere?: string) {
    let where = DatabaseService.buildWhere(obj);

    if (additionalWhere) {
      if (where !== '') {
        where += ' AND ';
      }
      where += additionalWhere;
    }

    return this.query('DELETE FROM `' + table + '` WHERE ' + where, [], true, {}, false);
  }

  async getTableColumns(table: string) {
    return this.query(
      `SELECT COLUMN_NAME, DATA_TYPE FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = '${table}' AND TABLE_SCHEMA = '${this.database}'`
    );
  }

  async createTable(table: string, sampleData: Dictionary[]) {
    console.log('Creating table', table);
    return this.query(SQLGenerator.createTable(table, sampleData));
  }

  async addColumn(table: string, column: string, values: any[]) {
    return this.query(SQLGenerator.addColumn(table, column, values));
  }

  async getCoverage(table: string, dateColumn: string, keys: any[]): Promise<DateRange> {
    const where = DatabaseService.buildWhereFromKeys(keys);
    const query = `SELECT MAX(${dateColumn}) end, MIN(${dateColumn}) start FROM ${table} WHERE ${where}`;
    const coverage = (await this.query(query))[0];
    return {
      start: new Date(coverage.start),
      end: new Date(coverage.end),
    };
  }

  async formatDataByTable(table: string, data: Dictionary[], refId: string | undefined): Promise<void> {
    const tableSchema = await this.getTableSchema(table, data);
    console.log('Get table schema done');

    const modifications: Dictionary = {};
    data.forEach(datum => {
      Object.keys(datum).forEach(c => {
        const value = datum[c];

        const cLower = c.toLowerCase();
        const type = tableSchema[cLower];
        if (!(c in datum)) {
          // Do nothing
        } else if (value === undefined || value === null || value === '') {
          delete datum[c];
        } else if ((type === 'INTEGER' || type === 'DOUBLE') && typeof value === 'string') {
          const noComma = value.replace(',', '').trim();
          datum[c] = Number(noComma);
          let noTrailingZeros = noComma;
          if (noTrailingZeros.includes('.')) {
            noTrailingZeros = noTrailingZeros.replace(/(0*$)/g, '').replace(/(\.$)/g, '');
          }

          if (isNaN(datum[c]) || datum[c] > Number.MAX_SAFE_INTEGER) {
            this.alertChanges(refId, c, datum, table);
            datum[c] = null;
          }

          if (String(datum[c]) !== noTrailingZeros && noTrailingZeros !== '-0' && noTrailingZeros !== '') {
            if (!noTrailingZeros.match(SCIENTIFIC_NUMBER)) {
              console.error(
                `You should consider changing '${table} - ${c}' to be a text field. Parsing as a number does not retain its value - '${noTrailingZeros}' is not equal to '${String(
                  datum[c]
                )}'`
              );
            }
          }
        } else if (type === 'DATETIME' || type === 'DATE') {
          try {
            // If date is not parsable, convert to text
            if (type === 'DATE') {
              datum[c] = toShortISO(new Date(value));
            } else {
              datum[c] = mysqlDate(new Date(value));
            }
          } catch (e) {
            this.alertChanges(refId, c, datum, table);
            datum[c] = null;
          }
        } else {
          datum[c] = value;
        }

        // If type is integer but number s float
        if (datum[c] && type === 'INTEGER' && !Number.isInteger(datum[c])) {
          this.alertChanges(refId, c, datum, table);
        }
      });
    });

    console.log('Done formatting data');

    // Modify changed columns
    await Promise.all(
      Object.keys(modifications).map(c => {
        const query = SQLGenerator.modifyColumn(table, c, modifications[c]);
        console.log('Modifying column', query);
        return this.query(query);
      })
    );
  }

  async getTableSchema(table: string, sampleData: Dictionary[]): Promise<Dictionary<string>> {
    let columns = await this.getTableColumns(table);
    if (columns.length === 0) {
      // If no such table exists, create it
      await this.createTable(table, sampleData);
      columns = await this.getTableColumns(table);
    }

    const s: {[key: string]: string} = {};
    columns.forEach(c => (s[c.COLUMN_NAME.toLowerCase()] = SQLGenerator.sqlTypeToJavascriptType(c.DATA_TYPE)));

    let newColumns = false;

    const allKeys = this.getAllKeys(sampleData);

    await Promise.all(
      allKeys.map(async key => {
        if (!(key.toLowerCase() in s)) {
          console.warn('Table', table, 'Does not include', key, 'but data does');
          newColumns = true;
          try {
            await this.addColumn(
              table,
              key,
              sampleData.map(r => r[key])
            );
          } catch (e) {
            if (e.code !== 'ER_DUP_FIELDNAME') {
              // Another task already added this field
              throw e;
            }
          }
        }
      })
    );

    if (newColumns) {
      return this.getTableSchema(table, sampleData);
    }

    return s;
  }

  async destroy(isConnected = true) {
    try {
      (await this.db).end();
    } catch (err) {
      console.warn('Connection pool is already closed');
    }

    if (this.destructor) {
      await this.destructor(isConnected);
    }
  }

  private getAllKeys(data: Dictionary[]): string[] {
    // Fast way to make sure we have all of the keys in one set
    const allKeysSet: Set<string> = new Set<string>();
    data.map(o => Object.keys(o).forEach(k => allKeysSet.add(k)));
    return [...allKeysSet].filter(k => k.length <= 63); // Filter out long keys
  }

  // relate to the issue with bigQuery, report errors which should be manually reviewed and fixed
  async alertChanges(refId: string | undefined, column: string, datum: Dictionary, table: string): Promise<void> {
    // TODO find a different place for the key
    const slackToken = 'xoxb-730236437828-3839971604979-DVZ6k4LUALEytnGoQmHE3uPL';
    const slackClient = new WebClient(slackToken);

    try {
      const result = await slackClient.chat.postMessage({
        text: `Issue detected for account ${refId}. The value of column ${column} (${datum[column]}) in table ${table} defined in the database with a different format, this needs to be manually fixed. The data that we obtained ${datum}`,
        channel: 'schema_monitor',
      });
      console.log('Slack post result:', result);
    } catch (error) {
      console.log('Slack post error:', error);
    }
  }
}
