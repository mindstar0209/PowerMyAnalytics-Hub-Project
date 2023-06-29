import {DbTaskParams, Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {accountsService} from '@pma-functions/core/src/services';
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

interface Aggregator {
  type: string;
  provider: string;
  configMainKey: string;
  dateColumn: string;
  fields: string[];
}

export const aggregatorsConnectors: Dictionary<Aggregator> = {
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
    fields: ['date', 'ad_account', 'currency', 'spend', 'impressions', 'swipes'],
  },
  tiktok: {
    type: 'tiktok',
    provider: 'tiktok',
    configMainKey: 'account_id',
    dateColumn: 'date',
    fields: ['date', 'account_id', 'currency', 'spend', 'impressions', 'clicks'],
  },
  pinterest_ads: {
    type: 'pinterest_ads',
    provider: 'pinterest',
    configMainKey: 'advertiser_id',
    dateColumn: 'DATE',
    fields: ['DATE', 'advertiser_id', 'currency', 'SPEND_IN_MICRO_DOLLAR', 'IMPRESSIONS', 'CLICKTHROUGHS'],
  },
};

export interface AggregatorsReportTask extends Task {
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

  async run(task: AggregatorsReportTask, snapshot: DocumentSnapshot<ProviderAccountDocument>): Promise<Task[]> {
    if (task.type === 'aggregators_config') {
      return this.runConfigTask(task);
    }

    const report: DataResponse = await this.runDataTask(task);
    memoryLog('After getting report data');

    delete task.query!.connectorType;
    delete task.query!.uid;

    await saveToFile(report, task, this.bucket);

    return [];
  }

  private buildReportJobParams(type: string): DbTaskParams {
    return {
      table: `aggregators_${type}`,
      dateColumn: aggregatorsConnectors[type].dateColumn,
      override: 'dates',
    };
  }

  private buildReportJobDates(): DateRange<string> {
    const now = DateTime.now();

    const start = now.minus({days: 7}).toJSDate();
    const end = now.minus({days: 1}).toJSDate();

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

        main_account_id: params.refId,
        account_id: subAccountId,
        organizations_id: params.organizationId,

        uid: params.uid,
      },
      dates: this.buildReportJobDates(),
      params: this.buildReportJobParams(params.connectorType),
    }));
  }

  async runConfigTask(task: AggregatorsReportTask) {
    console.log('Running config task', task);

    // get account config
    const accountOrgs = await accountsService.listAccountOrganizations(task.refId);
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
    });
    await this.createTasks(jobs, true);

    return [];
  }

  async runDataTask(task: AggregatorsReportTask): Promise<DataResponse> {
    console.log('Running data task', task);

    const connector = aggregatorsConnectors[task.query!.connectorType];

    const accountId = task.refId;
    const organizationId = task.query!.organizations_id;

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

    return new DataResponse(report.data);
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
      const accounts = await accountsService.listActiveAccounts(connector.provider);
      for (const account of accounts) {
        const refId = accountsService.id(account);

        jobs.push(this.buildConfigJob(connector.type, refId));
      }
    }

    return jobs;
  }
}
