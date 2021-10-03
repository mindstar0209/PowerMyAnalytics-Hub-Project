import {Provider} from '../base.provider';
import {ConnectorReport} from './report/connector.report';
import {ProviderAccountDocument} from '../account.document';
import {Metadata} from '../metadata/metadata';
import {ConnectorConfig} from './config/connector.config';
import {functions} from '@pma-functions/core/src/firebase';
import * as express from 'express';
import * as cors from 'cors';
import * as compression from 'compression';
import {errorMiddleware} from '../../../../../../functions/src/http/middlewares/error.middleware';
import {anyAuthMiddleware, jwtAuthMiddleware} from '../../../../../../functions/src/http/middlewares/auth.middleware';
import {organizationMiddleware} from '../../../../../../functions/src/http/middlewares/organization.middleware';
import {pageViewMiddleware} from '../../../../../../functions/src/http/middlewares/pageview.middleware';
import * as core from 'express-serve-static-core';
import {accountMiddleware} from '../../../../../../functions/src/http/middlewares/account.middleware';
import {optionalMiddleware} from '../../../../../../functions/src/http/middlewares/optional.middleware';
import {ConnectorSchema} from './schema/connector.schema';
import {BadRequestError} from '../../../../../../functions/src/utils/errors/errors';
import {body, query} from 'express-validator';
import {Dictionary} from '../../../../../../shared/interfaces/dictionary.interface';
import {SchemaItem} from '../../../../../../shared/types/connector';
import {ConnectorReporter} from './reporter/connector.reporter';

export abstract class Connector<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract readonly type: string;

  abstract readonly provider: Provider<T>;
  metadata!: Metadata;

  abstract readonly config: ConnectorConfig;
  schema!: ConnectorSchema;
  readonly reports: ConnectorReport<T>[] = []; // The order of the reports sets their priority

  asyncPollingWait: number = 1000; // Time to wait between asynchronous polling

  // TODO move to db
  abstract readonly dataStudioConfig: {
    appsScriptId: string;
    deploymentId: string;
    templateId?: string;
    type?: string; // Type for data studio, for connectors like instagram_ads
  };

  protected init() {
    // Set metadata to be the provider metadata if not set
    if (!this.metadata) {
      this.metadata = this.provider.metadata;
    }

    // Set color to be the provider color if not explicitly specified
    if (!this.metadata.color) {
      this.metadata.color = this.provider.metadata.color;
    }

    if (!this.schema) {
      this.schema = new ConnectorSchema(this.type);
    }
  }

  async getAccount(req: express.Request): Promise<T> {
    return this.provider.auth.getAccount(req.accountSnapshot);
  }

  reqConfig(req: express.Request) {
    // For POST requests
    if (req.body && 'config' in req.body) {
      return this.config.parse(req.body.config);
    }

    // For GET requests
    let config;
    try {
      config = JSON.parse(req.query.config as string);
    } catch (e) {
      throw new BadRequestError('Must include a valid JSON config');
    }

    return this.config.parse(config);
  }

  /** Config **/
  async configRequest(req: express.Request, res: express.Response) {
    const account = await this.getAccount(req);

    // Start with the base config, shared between all reports
    const config = await this.config.get(account);

    // For each report supporting a custom dates config, add that config item
    for (const report of this.reports) {
      const datesConfig = report.datesConfig();
      if (datesConfig) {
        config.push(datesConfig);
      }
    }

    res.json(config);
  }

  exportConfigEndpoint(app: core.Express): void {
    app.get('/config', [
      anyAuthMiddleware,
      organizationMiddleware,
      pageViewMiddleware(this.type, 'config', 'Config ' + this.metadata.title),
      accountMiddleware,
    ], this.configRequest.bind(this));
  }

  /** Schema **/
  joinPaths(): Dictionary<string[]> {
    const joins: Dictionary<string[]> = {};
    const traverse = (to: string, path: Array<string>) => {
      path.push(to);

      const report = this.reports.find(({type}) => type === to) as ConnectorReport;
      for (const join of Object.keys(report.joins)) {
        traverse(join, path);
      }

      return path;
    };
    for (const report of this.reports) {
      joins[report.type] = traverse(report.type, []);
    }

    return joins;
  }

  async getSchema(config: Dictionary, hideFields = true, lang?: string): Promise<SchemaItem[]> {
    const dbColumns = await this.schema.columns();
    let schemaItems = await this.schema.columnsSchemaItems(dbColumns);

    // Add schema date columns
    const dates = new Set(this.reports.filter(r => r.dateColumns.length > 0).map(r => r.dateColumns[0]));
    for (const date of dates) {
      schemaItems.push(...this.schema.dateSchemaItems(schemaItems, date));
    }

    schemaItems = await this.schema.internationalize(schemaItems, lang, hideFields);

    // TODO add custom schema?

    this.schema.applyCurrency(schemaItems, config);

    this.schema.applyJoins(schemaItems, this.joinPaths());

    return schemaItems as SchemaItem[];
  }

  async schemaRequest(req: express.Request, res: express.Response) {
    const lang = req && req.query.lang ? (req.query.lang as string).split('-')[0].split(' ')[0] : undefined;
    const isAdmin = req && req.userSnapshot ? Boolean(req.userSnapshot.get('isAdmin')) : false;
    const config = this.reqConfig(req);
    const schema = await this.getSchema(config, !isAdmin, lang);
    res.json(schema);
  }

  exportSchemaEndpoint(app: core.Express): void {
    app.get('/schema', [
      optionalMiddleware(anyAuthMiddleware),
      optionalMiddleware(organizationMiddleware),
      optionalMiddleware(accountMiddleware),
      pageViewMiddleware(this.type, 'schema', 'Schema ' + this.metadata.title),
      accountMiddleware,
    ], this.schemaRequest.bind(this));
  }

  /** Report **/
  async reportRequest(req: express.Request, res: express.Response) {
    const config = this.reqConfig(req);
    const schema = await this.getSchema(config, false);
    const params = ConnectorReporter.reportRequestParams(req, config);
    const reqParams = {
      uid: req.uid,
      executionId: req.header('function-execution-id'),
      source: (req.query.source as any) || null
    };

    const organization = req.organizationSnapshot;
    const account = await this.getAccount(req);

    const report = new ConnectorReporter(this.type, organization, account, params, reqParams, schema, this.reports, this.config.mainKeys);
    await report.log();
    try {
      await report.init();
      const response = JSON.stringify(await report.get());
      await report.updateLog({status: 200, responseBytes: response.length});
      res.send(response);
    } catch (e) {
      await report.updateLog({status: e.code, error: e.message});
      throw e;
    }
  }

  // TODO move to async reporter
  // async pollReportRequest(req: express.Request, res: express.Response) {
  //   const data = await ConnectorReporter.getAsyncData(req.query.asyncId as string);
  //   res.send(data);
  // }
  // static async getAsyncData(asyncId: string): Promise<string> {
  //   const query = {directory: asyncId, maxResults: 1};
  //   const [file] = (await tasksBucket.getFiles(query))[0];
  //   if (!file) {
  //     throw new CodedError(202, 'Report is not ready yet');
  //   }
  //   const content = await tasksBucket.file(file.name).download();
  //   // The response is stored in the first row of the file content
  //   return JSON.stringify(JSON.parse(String(content))[0]);
  // }

  exportReportEndpoint(app: core.Express): void {
    const middleware = [
      compression(),
      jwtAuthMiddleware,
      organizationMiddleware,
      pageViewMiddleware(this.type, 'report', 'Report ' + this.metadata.title),
      accountMiddleware,
    ];

    const reportMiddleware = [
      ...middleware,
      query('start').exists(),
      query('end').exists(),
      query('fields').exists()
    ];
    app.get('/report', [...reportMiddleware, query('config').exists()], this.reportRequest.bind(this));
    app.post('/report', [...reportMiddleware, body('config').exists()], this.reportRequest.bind(this));


    // TODO move "poll report" and "creare async report" to `GET/POST scheduler/report`
    // const pollMiddleware = [...middleware, query('asyncId').exists()];
    // app.get('/poll-report', pollMiddleware, this.pollReportRequest.bind(this));
  }

  exportEndpoints(app: core.Express): void {
    this.exportConfigEndpoint(app);
    this.exportSchemaEndpoint(app);
    this.exportReportEndpoint(app);
  }

  exports(): functions.HttpsFunction {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    this.exportEndpoints(app);
    app.use(errorMiddleware);

    const opts: functions.RuntimeOptions = {timeoutSeconds: 60, memory: '1GB'};
    return functions.runWith(opts).https.onRequest(app as any);
  }
}


//   readonly queriesGroupKeys?: string[]; // used to group different queries TODO
//
//   readonly onlyLastDay: TypedDictionary<S['type'], number> = {}; // Lifetime, but still can snapshot days in the past TODO
//   readonly childTables: TypedDictionary<S['type'], S['type'][]> = {};


//   readonly tasksIncludeQuery: boolean = true; // Do we include the query in the DB or not
//   protected readonly tasksManagementParallelCounter: number | null = null;
//   protected readonly minTaskDays: number = 2;
//   protected readonly taskTimes: Dictionary<null | Set<string>> = {0: null};
//   protected readonly tasksCollection: string = 'accounts';
//   readonly firstCronDays: number = 31;


//   tablesJoin: TypedDictionary<S['type'], ExtraTablesJoin<S['type']>> = {}; // An object, keyed with the MAIN report table, valued with another object keyed with the OTHER tables, valued with an array of join keys
//   readonly googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig; // Mapping of fields for Google Analytics Imports
//   readonly reportTypes: S['type'][] = [];
//   readonly optionalQueries: Set<string> = new Set(); // TODO not sure what this is
//   readonly templateTester: DataConnectorTemplateTester = new DataConnectorTemplateTester(this); // TODO add in wrapper
//   readonly schemaMaker: ConnectorSchema = new ConnectorSchema(this, hourTime);
