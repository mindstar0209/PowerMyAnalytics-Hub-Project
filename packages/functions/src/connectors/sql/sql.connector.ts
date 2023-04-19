import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {SQLAccount, SQLOAuthProvider} from './sql.oauth';
import {Request} from 'express';
import {toShortISO, yearTime} from '../../../../shared/utils/date/date';
import {SQLGenerator} from '../../services/sql-database/sql-database.service.utils';
import {buildPostColumns, buildPreColumns, DBColumn} from '../../utils/schema-maker/schema-maker';
import {readableName} from '../../../../shared/utils/snake-to-camel/readable-name';
import {accountsService} from '../../services';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import * as functions from 'firebase-functions';

type SQLType = 'data';

export interface SQLReportDataConfig extends ReportDataConfig {
  type: SQLType;
  database: string;
  query: string;
}

export class SQLConnector extends DataConnector<SQLAccount, SQLOAuthProvider, SQLReportDataConfig> {
  configMainKey = 'database';

  dontFetch = new Set<SQLType>(['data']);

  dateRangeSensitive = {data: Infinity};

  dataStudioConfig = {
    sourceNames: ['MYSQL', 'MICROSOFT_SQL'],
    appsScriptId: '1XO2tul-WPqIztNyyO5d8J1T394FXsVHy_lRqoTtTTV_G6beT6n16LAr9',
    deploymentId: 'AKfycbxN1ZTagCV5oln9Zca99pJB-nG8_G5txur2tbw5Vzh5YX07h6VpFVVx9rGtpwovusUQ',
    templateId: '2d468b4d-792f-4fa7-a185-59aac13e3c1e',
  };

  reportTypes: SQLType[] = ['data'];

  constructor() {
    super('sql', new SQLOAuthProvider());
    this.init();
  }

  columnType(values: any[]) {
    const cleanValues = values.filter(Boolean); // Remove nulls, undefined, empty string

    // unknown case
    if (cleanValues.length === 0) {
      return 'text';
    }

    // date cases
    if (cleanValues[0] instanceof Date) {
      if (cleanValues.every(d => d.getTime() % (1000 * 60 * 60 * 24) === 0)) {
        // Just date no time
        return 'date';
      }
      return 'datetime';
    }

    // other cases
    switch (typeof cleanValues[0]) {
      case 'number':
        if (cleanValues.every(n => Number.isInteger(n))) {
          return 'bigint';
        }
        return 'double';
      case 'string':
        return 'text';
      case 'boolean':
        return 'bigint';
      default:
        return 'text';
    }
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    let schema: SchemaItem[] = [];

    if (req && 'accountSnapshot' in req) {
      const account = await this.provider.getAccount(req.accountSnapshot);

      // no date range in schema req - use 1 year from today
      const end = new Date();
      const start = new Date(end.getTime() - yearTime);
      const dateRange = {start, end};

      const config = this.getReqConfig(req);
      config.database = [...config.database][0];

      // build schema from report
      const report: any[] = (
        await this.reportData(account, dateRange, {
          ...config,
          type: 'data',
        })
      ).data;

      const tables = ['data'];
      const columns = SQLGenerator.collectColumns(report);
      const dbColumns: DBColumn[] = [...columns].map(c => ({
        name: c,
        label: readableName(c),
        tables,
        dataType: this.columnType(report.map(r => r[c])),
        comments: new Set(['live']),
      }));

      const builtColumns = this.schemaMaker.buildColumns(dbColumns);
      builtColumns.forEach(c => (c.description = ''));

      schema = schema
        .concat(buildPreColumns(tables))
        .concat(builtColumns as SchemaItem[])
        .concat(buildPostColumns(tables));
    }

    return schema;
  }

  getConfigName(account: SQLAccount, config: any) {
    const accounts = account.databases || [];
    const adAccount = accounts.find(a => a === config[this.configMainKey]);
    if (!adAccount) {
      return super.getConfigName(account, config);
    }

    return adAccount;
  }

  async accountConfig(account: SQLAccount): Promise<ConfigItem[]> {
    const connection = await this.provider.connect(account.token);
    const databases: string[] = await connection.listDatabases();

    await accountsService.update(this.provider.id(account), {databases});

    return [
      {
        type: 'INFO',
        name: 'sqlWriteQueryInstructions',
        displayName: 'Write SQL Query:',
      },
      {
        type: 'INFO',
        name: 'sqlQueryInstructions',
        displayName:
          'To use date range controls in Looker Studio, use $start$ and $end$ instead of fixed dates in your query.',
      },
      {
        type: 'INFO',
        name: 'sqlQueryColumnsInstructions',
        displayName:
          'Looker Studio support only English column names. If needed, please rename columns using "column name AS [column name in English]" in the query.',
      },
      {
        type: 'SELECT_SINGLE', // must be select single (if for some insane reason clients want select multiple - should handle it during schema).
        name: 'database',
        displayName: 'Database',
        helpText: 'Select the database you want to report on',
        options: databases.map(a => ({label: a, value: a})),
      },
      {
        type: 'TEXTINPUT',
        name: 'query',
        displayName: 'SQL Query',
        helpText: 'SELECT * FROM table_name WHERE date BETWEEN $start$ AND $end$',
      },
    ];
  }

  async reportData(account: SQLAccount, dateRange: DateRange, config: SQLReportDataConfig): Promise<DataResponse> {
    const connection = await this.provider.connect(account.token, {database: config.database});

    switch (config.type) {
      case 'data':
        const query = config.query
          .replace('$start$', `"${toShortISO(dateRange.start)}"`)
          .replace('$end$', `"${toShortISO(dateRange.end)} 23:59:59"`);
        const report = await connection.query(query);

        return new DataResponse(report);
      default:
        throw new Error('Must supply type');
    }
  }

  queries(account: SQLAccount) {
    const databases = account.databases || [];

    const configs = databases.map(a => ({database: a, query: ''}));

    const tasks: Dictionary<Omit<SQLReportDataConfig, keyof ReportDataConfig>[]> = {};
    this.reportTypes.forEach(t => (tasks[t] = configs));

    return tasks;
  }

  exportSchema(runTimeOpts: functions.RuntimeOptions) {
    const opts: functions.RuntimeOptions = {
      ...runTimeOpts,
      memory: '4GB', // because it runs report in order to build the schema
    };

    return functions.runWith(opts).https.onRequest(this.exportSchemaApp());
  }
}
