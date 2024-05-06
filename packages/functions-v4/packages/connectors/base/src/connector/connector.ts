import {Provider} from '../base.provider';
import {ConnectorReport} from './report/connector.report';
import {ProviderAccountDocument} from '../account.document';
import {Metadata} from '../metadata/metadata';
import {ConnectorConfig} from './config/connector.config';
import * as functions from 'firebase-functions';
import express from 'express';
import cors from 'cors';
import compression from 'compression';
import * as core from 'express-serve-static-core';
import {ConnectorSchema} from './schema/connector.schema';
import {body, query} from 'express-validator';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {Schema, SchemaItem} from '@pma/shared/types/connector';
import {ConnectorReporter} from './reporter/connector.reporter';
import {errorMiddleware} from '@pma-functions/http/src/error.middleware';
import {optionalMiddleware} from '@pma-functions/http/src/optional.middleware';
import {accountMiddleware} from '@pma-functions/http/src/account.middleware';
import {anyAuthMiddleware} from '@pma-functions/http/src/auth.middleware';
import {organizationMiddleware} from '@pma-functions/http/src/organization.middleware';
import {pageViewMiddleware} from '@pma-functions/http/src/pageview.middleware';
import * as httpErrors from 'http-errors';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {MAX_TIMEOUT_SECONDS} from 'firebase-functions';
import {Storage} from '@google-cloud/storage';
import {validateDateRange} from '@pma-functions/shared/src/split-date-range/split-date-range';
import {Writable} from 'node:stream';

export abstract class Connector<T extends ProviderAccountDocument = ProviderAccountDocument> {
  abstract readonly type: string;

  abstract readonly provider: Provider<T>;
  metadata!: Metadata;

  abstract readonly config: ConnectorConfig<T>;
  schema!: ConnectorSchema;
  customSchema: Schema = [];
  schemaClass: any = ConnectorSchema; // TODO this any is a temporary hack!

  readonly reports: ConnectorReport<T>[] = []; // The order of the reports sets their priority
  fallbackReport?: ConnectorReport<T>; // Do we have a catch-all report if none of the others match? (custom report)

  asyncPollingWait = 1000; // Time to wait between asynchronous polling TODO move to report

  // TODO move to db
  abstract readonly dataStudioConfig: {
    appsScriptId: string;
    deploymentId: string;
    templateId?: string;
    type?: string; // Type for data studio, for connectors like instagram_ads
  };

  readonly secrets: string[] = [];

  // These parameters are only used for the exported cloud functions
  constructor(
    protected database: FirebaseDatabase,
    protected firestore: FirebaseFirestore,
    public auth: FirebaseAuth,
    protected storage: Storage
  ) {}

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
      const dates = this.reportsDateColumns();
      this.schema = new this.schemaClass(this.type, this.database, this.customSchema, dates);
    }
  }

  async getAccount(res: express.Response): Promise<T> {
    return this.provider.auth.getAccount(res.locals.accountSnapshot);
  }

  async formatReportData(data: Dictionary[], account?: T, config?: any): Promise<Dictionary[]> {
    return data;
  }

  private reportsDateColumns(): Set<string> {
    return new Set(this.reports.filter(r => r.dateColumns.length > 0).map(r => r.dateColumns[0]));
  }

  // Check if the account has the required scopes for the connector
  verifyScopes(account: T) {
    return;
  }

  getChildren(report: ConnectorReport) {
    return this.reports.filter(r => r.parent && r.parent.type === report.type);
  }

  isParent(report: ConnectorReport) {
    return this.getChildren(report).length > 0;
  }

  reqConfig(req: express.Request) {
    console.log('req', req.method, JSON.stringify(req.body));

    // For POST requests
    if (req.body && 'config' in req.body) {
      return this.config.parse(req.body.config);
    }

    if (!req.query.config) {
      throw new httpErrors.BadRequest('Must include a config');
    }

    // For GET requests
    let config;
    try {
      config = JSON.parse(req.query.config as string);
    } catch (e) {
      throw new httpErrors.BadRequest('Must include a valid JSON config');
    }

    return this.config.parse(config);
  }

  optionalReqConfig(req: express.Request) {
    let config: any;
    try {
      config = this.reqConfig(req);
    } catch (e) {
      if (e.message !== 'Must include a config') {
        throw e;
      }
    }
    return config;
  }

  /** Config **/
  async configRequest(req: express.Request, res: express.Response) {
    const account = await this.getAccount(res);

    this.verifyScopes(account);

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
    app.get(
      '/config',
      [
        anyAuthMiddleware(this.firestore, this.auth),
        organizationMiddleware,
        pageViewMiddleware(this.type, 'config', 'Config ' + this.metadata.title),
        accountMiddleware(this.firestore),
      ],
      this.configRequest.bind(this)
    );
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

  async getSchema(
    config: Dictionary,
    hideFields = true,
    isCached = true,
    lang?: string,
    account?: T
  ): Promise<SchemaItem[]> {
    let schemaItems = await this.schema.getCachedConstantSchema(hideFields, isCached, lang);

    schemaItems = await this.schema.customize(schemaItems as Schema, config, account);

    this.schema.applyFaker(schemaItems);
    this.schema.applyCurrency(schemaItems, config, account);
    this.schema.applyJoins(schemaItems, this.joinPaths());

    return schemaItems as SchemaItem[];
  }

  async schemaRequest(req: express.Request, res: express.Response) {
    const lang = req && req.query.lang ? (req.query.lang as string).split('-')[0].split(' ')[0] : undefined;
    const isAdmin = req && res.locals.userSnapshot ? Boolean(res.locals.userSnapshot.get('isAdmin')) : false;
    const config = this.optionalReqConfig(req);
    const account = res.locals.accountSnapshot ? res.locals.accountSnapshot.data() : undefined;

    const isCache = !req || !req.query.nocache;
    const schema = await this.getSchema(config, !isAdmin, isCache, lang, account);
    res.json(schema);
  }

  exportSchemaEndpoint(app: core.Express): void {
    const middleware = [
      optionalMiddleware(anyAuthMiddleware(this.firestore!, this.auth!)),
      optionalMiddleware(organizationMiddleware),
      optionalMiddleware(accountMiddleware(this.firestore!)),
      pageViewMiddleware(this.type, 'schema', 'Schema ' + this.metadata.title),
    ];
    app.get('/schema', middleware, this.schemaRequest.bind(this));
    app.post('/schema', middleware, this.schemaRequest.bind(this));
  }

  async sendAsyncGenerator(writable: Writable, generator: AsyncGenerator) {
    // Based on https://github.com/expressjs/compression/issues/135 should be removed when adding buckets
    let onDrain: any;
    writable.on('drain', () => {
      if (onDrain) {
        onDrain();
        onDrain = undefined;
      }
    });

    for await (const chunk of generator) {
      const didWrite = writable.write(chunk);
      if (!didWrite) {
        await new Promise(resolve => {
          onDrain = resolve;
        });
      }
    }
    writable.end();
  }

  /** Report **/
  async reportRequest(req: express.Request, res: express.Response) {
    if (res.locals.uid && !req.query.source) {
      // Require an organization-level token for API access
      const urlTokenGeneration = 'https://hub.powermyanalytics.com/organizations?orgRoute=integrations/api';

      throw new httpErrors.BadRequest(
        'API requests are no longer supported using a user access token. Please create an organization access token here. | ' +
          urlTokenGeneration
      );
    }

    const account = await this.getAccount(res);

    this.verifyScopes(account);

    const config = this.reqConfig(req);
    const schema = await this.getSchema(config, false, true, undefined, account);
    const params = ConnectorReporter.reportRequestParams(req, res, config);
    const reqParams = {
      uid: res.locals.uid,
      executionId: req.header('function-execution-id'),
      source: (req.query.source as any) || null,
    };

    const organization = res.locals.organizationSnapshot;

    const report = new ConnectorReporter(this, organization, account, params, reqParams, schema);
    await report.log();
    try {
      // Will throw an error if the date range is invalid
      validateDateRange(params.dateRange);

      await report.init();

      // When using res.write it doesn't get the content-type by default
      // and the compression doesn't work as expected
      res.setHeader('Content-Type', 'application/json');
      await this.sendAsyncGenerator(res, report.getAsString());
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
      compression({memLevel: 6}), // Compress the response, firebase only allows 10MB
      anyAuthMiddleware(this.firestore!, this.auth!),
      organizationMiddleware,
      pageViewMiddleware(this.type, 'report', 'Report ' + this.metadata.title),
      accountMiddleware(this.firestore!),
    ];

    const reportMiddleware = [...middleware, query('start').exists(), query('end').exists(), query('fields').exists()];
    app.get('/report', [...reportMiddleware, query('config').exists()], this.reportRequest.bind(this));
    app.post('/report', [...reportMiddleware, body('config').exists()], this.reportRequest.bind(this));

    // TODO move "poll report" and "creare async report" to `GET/POST scheduler/report`
    // const pollMiddleware = [...middleware, query('asyncId').exists()];
    // app.get('/poll-report', pollMiddleware, this.pollReportRequest.bind(this));
  }

  exportIndexEndpoint(app: core.Express): void {
    app.get('/', (req, res) => {
      res.json({
        type: this.type,
        metadata: {
          title: this.metadata.title,
          color: this.metadata.color,
          logo: this.metadata.logo,
        },
        endpoints: ['/config', '/schema', '/report'],
      });
    });
  }

  exportEndpoints(app: core.Express): void {
    this.exportIndexEndpoint(app);
    this.exportConfigEndpoint(app);
    this.exportSchemaEndpoint(app);
    this.exportReportEndpoint(app);
  }

  exports(): functions.HttpsFunction {
    const app = express();
    app.use(cors({origin: true, credentials: true})); // Allow cross-origin requests
    this.exportEndpoints(app);
    app.use(errorMiddleware);

    const opts: functions.RuntimeOptions = {
      timeoutSeconds: MAX_TIMEOUT_SECONDS,
      memory: '4GB',
      secrets: this.secrets.concat(['INTERNAL_ROUTING_KEY']),
      invoker: 'public',
    };
    return functions.runWith(opts).https.onRequest(app as any);
  }
}

//   protected readonly tasksManagementParallelCounter: number | null = null;
//   protected readonly minTaskDays: number = 2;
//   protected readonly taskTimes: Dictionary<null | Set<string>> = {0: null};
//   protected readonly tasksCollection: string = 'accounts';
//   readonly firstCronDays: number = 31;

//   readonly googleAnalyticsConfig?: GoogleAnalyticsConnectorConfig; // Mapping of fields for Google Analytics Imports
//   readonly reportTypes: S['type'][] = [];
//   readonly optionalQueries: Set<string> = new Set(); // TODO not sure what this is
//   readonly templateTester: DataConnectorTemplateTester = new DataConnectorTemplateTester(this); // TODO add in wrapper
//   readonly schemaMaker: ConnectorSchema = new ConnectorSchema(this, hourTime);
