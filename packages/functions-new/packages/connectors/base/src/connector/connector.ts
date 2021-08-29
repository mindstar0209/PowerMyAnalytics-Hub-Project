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
import {Dictionary} from 'express-serve-static-core';
import {accountMiddleware} from '../../../../../../functions/src/http/middlewares/account.middleware';
import {optionalMiddleware} from '../../../../../../functions/src/http/middlewares/optional.middleware';
import {NotImplementedError} from '@pma-functions/core/src/errors';
import {ConnectorSchema} from './schema/connector.schema';
import {BadRequestError} from '../../../../../../functions/src/utils/errors/errors';
import {Scheduler} from '@pma-functions/core/src/scheduler/scheduler';

export abstract class Connector<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract readonly type: string;

  abstract readonly provider: Provider<T>;
  metadata!: Metadata;

  abstract readonly config: ConnectorConfig;
  schema!: ConnectorSchema;
  readonly reports: ConnectorReport[] = []; // The order of the reports sets their priority

  scheduler!: Scheduler;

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

    if (!this.scheduler) {
      this.scheduler = new Scheduler(this.type);
    }
  }

  async getAccount(req: express.Request): Promise<T> {
    return this.provider.auth.getAccount(req.accountSnapshot)
  }

  parseConfig(config: Dictionary<string>) {
    // TODO
    return config;
  }

  reqConfig(req: express.Request) {
    // For POST requests
    if (req.body && 'config' in req.body) {
      return this.parseConfig(req.body.config);
    }

    // For GET requests
    let config;
    try {
      config = JSON.parse(req.query.config as string);
    } catch (e) {
      throw new BadRequestError('Must include a valid JSON config');
    }

    return this.parseConfig(config);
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

  async schemaRequest(req: express.Request, res: express.Response) {
    const lang = req && req.query.lang ? (req.query.lang as string).split('-')[0].split(' ')[0] : undefined;
    const isAdmin = req && req.userSnapshot ? Boolean(req.userSnapshot.get('isAdmin')) : false;

    const dbColumns = await this.schema.columns();
    let schemaItems = await this.schema.columnsSchemaItems(dbColumns);

    // Add schema date columns
    const dates = new Set(this.reports.filter(r => r.dateColumns.length > 0).map(r => r.dateColumns[0]));
    for (const date of dates) {
      schemaItems.push(...this.schema.dateSchemaItems(schemaItems, date));
    }

    schemaItems = await this.schema.internationalize(schemaItems, lang, !isAdmin);

    // TODO add custom schema?

    this.schema.applyCurrency(schemaItems, this.reqConfig(req));

    this.schema.applyJoins(schemaItems, this.joinPaths());

    res.json(schemaItems);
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
    throw new NotImplementedError(); // TODO
  }

  exportReportEndpoint(app: core.Express): void {
    const middleware = [
      compression(),
      jwtAuthMiddleware,
      organizationMiddleware,
      pageViewMiddleware(this.type, 'report', 'Report ' + this.metadata.title),
      accountMiddleware,
    ];

    app.get('/report', middleware, this.reportRequest.bind(this));
    app.post('/report', middleware, this.reportRequest.bind(this));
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
    return functions.runWith(opts).https.onRequest(app);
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
