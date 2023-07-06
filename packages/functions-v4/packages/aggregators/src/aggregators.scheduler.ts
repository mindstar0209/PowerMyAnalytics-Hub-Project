import {DbTaskParams, Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {accountsService, sql} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {toShortISO} from '@pma/shared/utils/date/date';
import {dbTask, saveToFile} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURLV3} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';
import {UserRole} from '@pma/shared/types/user';
import {v4 as uuid} from 'uuid';
import {DateTime} from 'luxon';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import * as functions from 'firebase-functions';
import {MAX_TIMEOUT_SECONDS} from 'firebase-functions';
import {ParquetType} from 'parquets/src/declare';
import {ParquetSchema, ParquetWriter} from 'parquets';
import path from 'path';
import os from 'os';
import fs from 'fs';
import {S3Client} from '@aws-sdk/client-s3';
import {FieldsMapper} from '@pma-functions/shared/src/fields-mapper/fields-mapper';
import {cloneDeep} from 'lodash';

const {Upload} = require('@aws-sdk/lib-storage');

const mysqlToParquetTypes: Dictionary<ParquetType> = {
  text: 'UTF8',
  varchar: 'UTF8',
  bigint: 'INT64',
  double: 'DOUBLE',
  date: 'TIMESTAMP_MILLIS',
  datetime: 'TIMESTAMP_MILLIS',
};

interface Aggregator {
  type: string;
  provider: string;
  configMainKey: string;
  fields: string[];
  fieldsMapper: Dictionary<string>; // consolidate fields (we want all aggregators to have the same fields - date, currency, spend, impressions and clicks)
}

// Yipit data delivery guidelines: https://drive.google.com/file/d/13rdtIFw3-MozLowCe6IRrCh5k2tByWue/view?usp=drive_link

/*
Adding a new aggregator:
1. Add the connector to the aggregatorsConnectors dictionary
2. If connector dateColumn is not 'date' - add it to the fieldsMapper
3. If other fields are not standard - add them to the fieldsMapper
 */
export const aggregatorsConnectors: Dictionary<Aggregator> = {
  facebook_ads: {
    type: 'facebook_ads',
    provider: 'facebook',
    configMainKey: 'account',
    fields: ['date', 'account_currency', 'spend', 'impressions', 'actions_link_click'],
    fieldsMapper: {
      currency: 'account_currency',
      clicks: 'actions_link_click',
    },
  },
  google_ads: {
    type: 'google_ads',
    provider: 'google',
    configMainKey: 'account_id',
    fields: ['date', 'currency', 'cost', 'impressions', 'clicks'],
    fieldsMapper: {
      spend: 'cost',
    },
  },
  snapchat: {
    type: 'snapchat',
    provider: 'snapchat',
    configMainKey: 'ad_account',
    fields: ['date', 'currency', 'spend', 'impressions', 'swipes'],
    fieldsMapper: {
      clicks: 'swipes',
    },
  },
  tiktok: {
    type: 'tiktok',
    provider: 'tiktok',
    configMainKey: 'account_id',
    fields: ['date', 'currency', 'spend', 'impressions', 'clicks'],
    fieldsMapper: {},
  },
  pinterest_ads: {
    type: 'pinterest_ads',
    provider: 'pinterest',
    configMainKey: 'advertiser_id',
    fields: ['DATE', 'currency', 'SPEND_IN_MICRO_DOLLAR', 'IMPRESSIONS', 'CLICKTHROUGHS'],
    fieldsMapper: {
      date: 'DATE',
      spend: 'SPEND_IN_MICRO_DOLLAR',
      impressions: 'IMPRESSIONS',
      clicks: 'CLICKTHROUGHS',
    },
  },
};

export interface AggregatorsReportTask extends Task {
  collection: string;
  refId: string;
  dates: DateRange<string>;
  organizations: string[];
}

export class AggregatorsScheduler extends Scheduler {
  schedule: string | null = '0 2 * * *'; // Run at 2AM UTC every day

  maxConcurrentDispatches = 20;
  maxDispatchesPerSecond = 10;

  secrets = ['INTERNAL_ROUTING_KEY'];

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    super(`aggregators`, rtdb, firestore, storage);
  }

  fakeTaskByOrg(task: AggregatorsReportTask, orgId: string): AggregatorsReportTask {
    const fakeTask = cloneDeep(task);

    fakeTask.tracker = `${task.tracker}/${orgId}`;
    fakeTask.query!.organization_id = orgId;

    return fakeTask;
  }

  async run(task: AggregatorsReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    if (task.type === 'aggregators_config') {
      return this.runConfigTask(task);
    }

    const report: DataResponse = await this.runDataTask(task);
    memoryLog('After getting report data');

    // remove query keys that we do not want to handle with the db task
    delete task.query!.connectorType;
    delete task.query!.uid;

    // save data in storage for each organization (we have separate file for each organization, and it appends the relevant organization_id for each row)
    for (const orgId of task.organizations) {
      const fakeTask = this.fakeTaskByOrg(task, orgId);
      await saveToFile(report, fakeTask, this.bucket);
    }

    return [];
  }

  private buildParams(type: string): DbTaskParams {
    return {
      table: `aggregators_${type}`,
      dateColumn: 'date',
      override: 'dates',
    };
  }

  private buildDateRange(): DateRange<string> {
    const now = DateTime.now();

    // 7 days of data, we have db data until the day before yesterday
    const start = now.minus({days: 8}).toJSDate();
    const end = now.minus({days: 2}).toJSDate();

    return {
      start: toShortISO(start),
      end: toShortISO(end),
    };
  }

  async routing(path: string, params: any = {}, headers: Dictionary, method?: string, body?: any) {
    const url = `${functionsURLV3}${path}?${new URLSearchParams(params)}`;

    console.info('Routing', url, headers, method, body);

    const res = await fetch(url, {
      headers,
      body: JSON.stringify(body),
      method,
    });

    const json: any = await res.json();
    if (!res.ok) {
      throw new httpErrors.BadRequest(json.message);
    }

    return json;
  }

  buildReportJobs(subAccountIds: string[], params: Dictionary) {
    return subAccountIds.map(subAccountId => ({
      type: `aggregators_${params.connectorType}`,
      refId: params.refId,
      collection: 'accounts',
      tracker: `aggregators/tracker/${params.connectorType}/${uuid()}`,
      query: {
        connectorType: params.connectorType,

        account_id: subAccountId,
        main_account_id: params.refId,
        organization_id: params.organizationId,

        uid: params.uid,
      },
      dates: this.buildDateRange(),
      params: this.buildParams(params.connectorType),
      organizations: params.organizations,
    }));
  }

  async runConfigTask(task: AggregatorsReportTask) {
    console.log('Running config task', task);

    // get account config
    const accountOrgs = await accountsService.listAccountOrganizations(task.refId, true);
    if (!accountOrgs?.length) {
      return []; // do not create report tasks if no organization
    }

    // get organization and organization user
    const orgSnapshot = await accountOrgs[0].get();
    const organizationId = orgSnapshot.id;

    const organizationUsers = orgSnapshot.get('users') as Dictionary<UserRole>;
    const uid = Object.keys(organizationUsers)[0];

    const connector = aggregatorsConnectors[task.query!.connectorType];

    // fetch from v3, TODO after migration of all the connectors, better way will be to fetch queries from the queries endpoint (introduced in https://github.com/Power-My-Analytics/pma/commit/b474a39aa7525994aa05f13d3bf07cebf4966a92)
    const path = `connectors-${connector.type.replace(/_/g, '-')}-config`;
    const params = {
      accountId: task.refId,
      organizationId,
    };
    const headers = {
      authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`,
      uid,
    };
    const configs = await this.routing(path, params, headers);

    // create report task for each sub-account
    const subAccounts = configs.find((c: any) => c.name === connector.configMainKey).options;
    const subAccountsIds = subAccounts.map((a: any) => a.value);
    const jobs = this.buildReportJobs(subAccountsIds, {
      connectorType: connector.type,
      refId: task.refId,
      organizationId,
      uid,
      organizations: accountOrgs.map(o => o.id),
    });
    await this.createTasks(jobs, true);

    return [];
  }

  async runDataTask(task: AggregatorsReportTask): Promise<DataResponse> {
    console.log('Running data task', task);

    const connector = aggregatorsConnectors[task.query!.connectorType];

    const accountId = task.refId;
    const organizationId = task.query!.organization_id;

    const uid = task.query!.uid;

    const path = `connectors-${connector.type.replace(/_/g, '-')}-report`;
    const params = {
      accountId,
      organizationId,
      start: task.dates.start,
      end: task.dates.end,
      fields: connector.fields.join(','),
      connector: connector.type,
      source: 'aggregators',
      aggregate: '', // aggregate data - daily account level
    };
    const headers = {
      authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY}`,
      uid,
      usage: 'ignore', // Do not count usage for this request (the clients should not pay for this)
      'content-type': 'application/json',
    };
    const body = {
      config: {
        [connector.configMainKey]: task.query!.account_id,
      },
    };

    const report = await this.routing(path, params, headers, 'POST', body);

    const fieldsMapper = new FieldsMapper(connector.fieldsMapper);
    const consolidated = fieldsMapper.buildData(report.data);

    return new DataResponse(consolidated);
  }

  async postRun(
    task: AggregatorsReportTask,
    tracker?: number | null,
    manageRef?: admin.database.Reference
  ): Promise<Task[]> {
    if (tracker !== null || !task.tracker) {
      return super.postRun(task, tracker);
    }

    // create db task for each organization
    return task.organizations.map(orgId => {
      const fakeTask = this.fakeTaskByOrg(task, orgId);
      return dbTask(fakeTask);
    });
  }

  buildConfigJob(connectorType: string, refId: string) {
    return {
      type: 'aggregators_config',
      refId,
      query: {connectorType},
    };
  }

  async periodicJobs() {
    const jobs: Job[] = [];

    for (const connector of Object.values(aggregatorsConnectors)) {
      console.log('Creating', connector.type, 'config jobs');

      const accounts = await accountsService.listActiveAccounts(connector.provider);
      for (const account of accounts) {
        const refId = accountsService.id(account);
        jobs.push(this.buildConfigJob(connector.type, refId));
      }
    }

    return jobs;
  }

  async buildParquetSchema(table: string) {
    const query = `SELECT COLUMN_NAME, DATA_TYPE
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME LIKE '${table}' AND TABLE_SCHEMA = '${sql.database}'`;
    const mysqlSchema = await sql.query(query);

    const parquetSchema: Dictionary = {};
    for (const column of mysqlSchema) {
      parquetSchema[column.COLUMN_NAME] = {type: mysqlToParquetTypes[column.DATA_TYPE]};
    }

    delete parquetSchema.dataFreshness;

    parquetSchema.delivery_time = {type: 'TIMESTAMP_MILLIS'};
    parquetSchema.uuid = {type: 'UTF8'};

    return new ParquetSchema(parquetSchema);
  }

  async getData(table: string) {
    const dateRange = this.buildDateRange();
    const data = await sql.query(
      `SELECT * FROM ${table} WHERE date BETWEEN "${toShortISO(dateRange.start)}" AND "${toShortISO(
        dateRange.end
      )} 23:59:59"`
    );

    // format data
    const now = DateTime.now().toJSDate();
    return data.map(datum => {
      delete datum.dataFreshness;

      datum.delivery_time = now;
      datum.uuid = uuid();

      return datum;
    });
  }

  async s3Export(s3Client: S3Client, connectorType: string, data: any[], schema: ParquetSchema) {
    console.log('Exporting', data.length, 'rows');

    // Save data to parquet temp file
    const tempFilePath = path.join(os.tmpdir(), 'items.parquet');

    const writer = await ParquetWriter.openFile(schema, tempFilePath);
    for (const datum of data) {
      await writer.appendRow(datum);
    }
    await writer.close();

    // Read the Parquet file into a buffer
    const file = fs.readFileSync(tempFilePath);

    const today = toShortISO(new Date());
    const uploadResult = await new Upload({
      client: s3Client,
      params: {
        Bucket: 'pma-yipit',
        Key: `feeds/pma-yipit/v1/dt=${today}/${connectorType}.parquet`, // required path by Yipit data delivery guidelines
        Body: file,
      },
    }).done();
    console.log('File uploaded successfully. Location:', uploadResult);

    fs.rmSync(tempFilePath);
  }

  async exportToS3() {
    const s3Client = new S3Client({
      region: 'us-east-2',
      credentials: {
        accessKeyId: 'AKIAUN2K5JW4AV7SVYMM',
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
      },
    });

    for (const connector of Object.values(aggregatorsConnectors)) {
      console.log('Exporting', connector.type);

      const table = `aggregators_${connector.type}`;
      const schema = await this.buildParquetSchema(table);
      const data = await this.getData(table);

      await this.s3Export(s3Client, connector.type, data, schema);
    }
  }

  exports() {
    const exportedFunctions: Dictionary = super.exports();

    exportedFunctions.export = functions
      .runWith({
        timeoutSeconds: MAX_TIMEOUT_SECONDS,
        memory: this.memory,
        secrets: ['S3_SECRET_ACCESS_KEY'],
        maxInstances: 1,
      })
      .pubsub.schedule('0 14 * * *') // Run at 2PM UTC every day
      .timeZone('Europe/London')
      .onRun(this.exportToS3.bind(this));

    return exportedFunctions;
  }
}
