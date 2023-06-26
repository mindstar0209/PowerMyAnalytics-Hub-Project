import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {accountsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {isIterable} from '@pma-functions/shared/src/flat-array/flat-array';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {dayTime, toShortISO} from '@pma/shared/utils/date/date';
import {dbTask, DbTaskParams} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURLV3} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';
import {UserRole} from '@pma/shared/types/user';
import {v4 as uuid} from 'uuid';
import {DateTime} from 'luxon';

const aggregatorsConnectors: Dictionary = {
  facebook_ads: {
    type: 'facebook_ads',
    provider: 'facebook',
    configMainKey: 'account',
    dateColumn: 'date',
    fields: ['date', 'account', 'account_currency', 'spend', 'impressions', 'actions_link_click'],
  },
  google_ads: {
    type: 'google_ads',
    provider: 'google',
    configMainKey: 'account_id',
    dateColumn: 'date',
    fields: ['date', 'account_id', 'currency', 'cost', 'impressions', 'clicks'],
  },
  snapchat: {
    type: 'snapchat',
    provider: 'snapchat',
    configMainKey: 'ad_account',
    dateColumn: 'date',
    fields: ['date', 'ad_account', 'spend', 'impressions', 'swipes'], // TODO currency (sub-account parameter)
  },
  tiktok: {
    type: 'tiktok',
    provider: 'tiktok',
    configMainKey: 'account_id',
    dateColumn: 'date',
    fields: ['date', 'account_id', 'currency', 'spend', 'impressions', 'clicks'], // TODO currency (sub-account parameter)
  },
  pinterest_ads: {
    type: 'pinterest_ads',
    provider: 'pinterest',
    configMainKey: 'advertiser_id',
    dateColumn: 'DATE',
    fields: ['DATE', 'advertiser_id', 'currency', 'SPEND_IN_MICRO_DOLLAR', 'IMPRESSIONS', 'CLICKTHROUGHS'], // TODO currency (sub-account parameter)
  },
};

export interface AggregatorsReportJob extends Job {
  params: DbTaskParams;
}

export interface AggregatorsReportTask extends Task, AggregatorsReportJob {
  collection: string;
  refId: string;
  dates: DateRange<string>;
}

export class AggregatorsScheduler extends Scheduler {
  schedule: string | null = '0 2 * * *'; // Run at 2AM UTC every day

  secrets = ['INTERNAL_ROUTING_KEY'];

  constructor(rtdb: FirebaseDatabase, firestore: FirebaseFirestore, storage: Storage) {
    super(`aggregators`, rtdb, firestore, storage);
  }

  private chunkDateRange(chunk: Dictionary[], params: DbTaskParams): DateRange {
    if (params.override === 'all') {
      return {
        start: new Date(0),
        end: new Date(Date.now() + dayTime),
      };
    }

    const dates = chunk.map(d => new Date(d[params.dateColumn]).getTime());
    return {
      start: new Date(dates.reduce((a, b) => Math.min(a, b), Infinity)), // Min date - Math.min causes call stack exceeded
      end: new Date(dates.reduce((a, b) => Math.max(a, b), -Infinity)), // Max date - Math.max causes call stack exceeded
    };
  }

  async run(task: AggregatorsReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    if (task.type === 'aggregators_config') {
      return this.runConfigTask(task);
    }

    const report: DataResponse = await this.runDataTask(task);
    this.memoryLog('After getting report data');

    // Is the report a complex one, creating multiple tables?
    const reportData: Dictionary<any[]> = isIterable(report.data) ? {'': report.data} : report.data;

    for (const [type, data] of Object.entries(reportData)) {
      const chunkBasePath = type === '' ? task.tracker : task.tracker + '/' + type;
      const now = new Date();

      this.memoryLog('Saving data to file');
      const chunks = chunkArrayIterator(data, 10000);
      for (const chunk of chunks) {
        // Get chunk date range for metadata
        const chunkDateRange: DateRange = this.chunkDateRange(chunk, task.params);
        const metadata: Dictionary<string> = {
          start: chunkDateRange.start.toISOString(),
          end: chunkDateRange.end.toISOString(),
        };

        if (chunk.length > 0) {
          // Save data to file
          this.memoryLog('Saving chunk');
          const chunkId = ''; // TODO reporter.chunkId(chunk);

          // Add query parameters and dataFreshness date
          chunk.forEach(d => Object.assign(d, task.query, {dataFreshness: now}));

          const file = this.bucket.file(`${chunkBasePath}/${chunkId}.json`);
          await file.save(JSON.stringify(chunk), {gzip: true, metadata: {metadata}});
        }
      }
    }

    return report.extras.map(e => e.mutate(task));
  }

  private buildReportJobParams(type: string): DbTaskParams {
    return {
      table: `aggregators_${type}`,
      dateColumn: aggregatorsConnectors[type].dateColumn,
      override: 'dates',
    };
  }

  private buildReportJobDates(): DateRange {
    const now = DateTime.now();

    const start = now.minus({days: 7}).toJSDate();
    const end = now.minus({days: 1}).toJSDate();

    return {
      start: new Date(toShortISO(start)),
      end: new Date(toShortISO(end)),
    };
  }

  async runConfigTask(task: AggregatorsReportTask) {
    console.log('Running config task', task);

    // get account config
    const accountOrgs = await accountsService.listAccountOrganizations(task.refId);
    if (!accountOrgs?.length) {
      return []; // do not create report tasks if no organization
    }

    // get organization and organization user, in order to pass the organizationMiddleware
    const orgSnapshot = await accountOrgs[0].get();
    const organizationId = orgSnapshot.id;

    const organizationUsers = orgSnapshot.get('users') as Dictionary<UserRole>;
    const uid = Object.keys(organizationUsers)[0];

    const connector = aggregatorsConnectors[task.query!.connectorType];

    // fetch from v3, TODO after migration of all the connectors, better way will be to fetch queries from the queries endpoint (introduced in https://github.com/Power-My-Analytics/pma/commit/b474a39aa7525994aa05f13d3bf07cebf4966a92)
    const baseUrl = `${functionsURLV3}connectors-${connector.type.replace(/_/g, '-')}`;
    const params = {
      accountId: task.refId,
      organizationId,
    };
    const path = `${baseUrl}-config?${new URLSearchParams(params)}`;

    console.log('Requesting account config with routing', path, uid);

    const req = await fetch(path, {
      headers: {
        authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY!}`,
        uid,
      },
    });
    const json: any = await req.json();
    if (!req.ok) {
      throw new httpErrors.BadRequest(json.message);
    }

    // create report task for each sub-account
    const subAccounts = json.find((c: any) => c.name === connector.configMainKey).options;
    return subAccounts.map((subAccount: any) => ({
      type: `aggregators_${connector.type}`,
      refId: task.refId,
      collection: 'accounts',
      tracker: `aggregators/tracker/${connector.type}/${uuid()}`,
      query: {
        connectorType: connector.type,
        sub_account: subAccount.value,

        organizationId,
        uid,
      },
      dates: this.buildReportJobDates(),
      params: this.buildReportJobParams(connector.type),
    }));
  }

  async runDataTask(task: AggregatorsReportTask): Promise<DataResponse> {
    console.log('Running data task', task);

    const uid = task.query!.uid;

    const connector = aggregatorsConnectors[task.query!.connectorType];

    const organizationId = task.query!.organizationId;
    const accountId = task.refId;

    const baseUrl = `${functionsURLV3}connectors-${connector.type.replace(/_/g, '-')}`;
    const params = {
      accountId,
      organizationId,
      start: task.dates.start,
      end: task.dates.end,
      fields: connector.fields.join(','),
      connector: connector.type,
      source: 'aggregators',
      aggregate: '',
    };
    const path = `${baseUrl}-report?${new URLSearchParams(params)}`;

    const body = {
      config: {
        [connector.configMainKey]: task.query!.sub_account,
      },
    };

    console.log('Requesting report with routing', path, uid, JSON.stringify(body));

    const req = await fetch(path, {
      headers: {
        authorization: `Bearer ${process.env.INTERNAL_ROUTING_KEY!}`,
        uid,
        usage: 'ignore', // Do not count usage for this request (the clients should not pay for this)
        'content-type': 'application/json',
      },
      method: 'POST',
      body: JSON.stringify(body),
    });
    const json: any = await req.json();
    if (!req.ok) {
      throw new httpErrors.BadRequest(json.message);
    }

    console.log(json);
    // TODO query report endpoint
    throw new Error('Not implemented');
    return new DataResponse([]); // TODO format data reporter.report(account, dates, dataConfig);
  }

  async postRun(
    task: AggregatorsReportTask,
    tracker?: number | null,
    manageRef?: admin.database.Reference
  ): Promise<Task[]> {
    if (tracker !== null || !task.tracker) {
      return super.postRun(task, tracker);
    }

    return [dbTask(task)];
  }

  async periodicJobs() {
    const jobs: Job[] = [];

    for (const connector of Object.values(aggregatorsConnectors)) {
      const accounts = await accountsService.listActiveAccounts(connector.provider);
      for (const account of accounts) {
        const refId = accountsService.id(account);

        jobs.push({
          type: 'aggregators_config',
          refId,
          query: {connectorType: connector.type},
        });
      }
    }

    return jobs;
  }
}
