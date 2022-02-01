import {DataConnector, ReportDataConfig} from '../base/base.connector';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataResponse} from '../base/data-response/data-response';
import {ConfigItem, SchemaItem} from '../../../../shared/types/connector';
import {SQLAccount, SQLOAuthProvider} from './sql.oauth';
import {Request} from 'express';

type SQLType = 'data';

export interface SQLReportDataConfig extends ReportDataConfig {
  type: SQLType;
  database: string;
  query: string;
}

export class SQLConnector extends DataConnector<SQLAccount, SQLOAuthProvider, SQLReportDataConfig> {
  dontFetch = new Set<SQLType>(['data']);

  dataStudioConfig = {
    appsScriptId: '1GmrfAh_MDjbzqIiOS1Cttww1MNjiJ87md7yfgCVYPwroKpZz5NAhLPSP', // TODO
    deploymentId: 'AKfycbyTbmUgMCEiMbj1LQ66tP6k8xcLjgefxLowATuQzMoSjWhv2f5gLmhEujyxbPU9AyPm', // TODO
    templateId: '53756dc0-97fe-439e-9b64-84db3599a704' // TODO
  };

  reportTypes: SQLType[] = ['data'];

  constructor() {
    super('sql', new SQLOAuthProvider());
    this.init();
  }

  async schema(req?: Request, forceAdmin = false): Promise<SchemaItem[]> {
    const schema = await super.schema(req, forceAdmin);

    if (req && 'accountSnapshot' in req) {
      // TODO request report, build schema,push to schema
      const currency = (req as any).accountSnapshot.get('currency');

      this.accountSchemaCurrency(schema, [currency]);
    }

    return schema;
  }

  async accountConfig(account: SQLAccount): Promise<ConfigItem[]> {
    const connection = await this.provider.connect(account.token);
    const databases: string[] = await connection.listDatabases();

    return [{
      type: 'INFO_LIST',
      name: 'sqlQueryInstructions',
      displayName: 'Write an SQL query',
      options: [{
        label: 'Use $start$ for start date and $end$ for end date instead of using fixed dates. We will replace them with the Data Studio report date range values.',
        value: ''
      }]
    }, {
      type: 'SELECT_SINGLE',
      name: 'database',
      displayName: 'Database',
      helpText: 'Select the database you want to report on',
      options: databases.map(a => ({label: a, value: a}))
    }, {
      type: 'TEXTINPUT',
      name: 'query',
      displayName: 'SQL Query',
      helpText: 'SELECT * FROM table_name WHERE date BETWEEN $start$ AND $end$'
    }];
  }

  async reportData(account: SQLAccount, dateRange: DateRange, config: SQLReportDataConfig): Promise<DataResponse> {
    // let req: DataResponse, res: any, report: any[];
    switch (config.type) {
      case 'data': // TODO connect db, query db
        // req = await this.provider.connect(account.token);

        // res = req.data;
        // report = res.ads.map((ad: any) => {
        //   ad.ad_id = ad._id;
        //   delete ad._id;
        //
        //   const utm: any = {};
        //   // destination_url not always contains utm data. utm_source is required
        //   if (ad.click_url.indexOf('utm') > -1) {
        //     const params = new url.URLSearchParams(url.parse(ad.click_url).query || undefined);
        //     utm.source = params.get('utm_source');
        //     utm.medium = params.get('utm_medium');
        //     utm.campaign = params.get('utm_campaign');
        //     utm.content = params.get('utm_content');
        //     utm.term = params.get('utm_term');
        //   }
        //
        //   return {
        //     ...ad,
        //     utm
        //   };
        // });

        return new DataResponse([]);
      default:
        throw new Error('Must supply type');
    }
  }

  // TODO may need reportQueries
}
