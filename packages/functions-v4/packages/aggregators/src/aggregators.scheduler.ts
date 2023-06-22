import {Job, Scheduler, Task} from '@pma-functions/core/src/scheduler/scheduler';
import {accountsService} from '@pma-functions/core/src/services';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {isIterable} from '@pma-functions/shared/src/flat-array/flat-array';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {chunkArrayIterator} from '@pma/shared/utils/chunk-array/chunk-array';
import {FirebaseDatabase} from '@firebase/database-types';
import {DocumentReference, DocumentSnapshot, FirebaseFirestore} from '@firebase/firestore-types';
import {Storage} from '@google-cloud/storage';
import {dayTime} from '@pma/shared/utils/date/date';
import {DbTaskParams} from '@pma-functions/warehouse/src/db.scheduler';
import {admin} from '@pma-functions/core/src/firebase';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import fetch from 'node-fetch';
import {functionsURLV3} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';
import {UserRole} from '@pma/shared/types/user';

const aggregatorsConnectors = [
  {
    type: 'facebook_ads',
    provider: 'facebook',
    fields: [],
  },
  {
    type: 'google_ads',
    provider: 'google',
    fields: [],
  },
  {
    type: 'snapchat',
    provider: 'snapchat',
    fields: [],
  },
  {
    type: 'tiktok',
    provider: 'tiktok',
    fields: [],
  },
  {
    type: 'pinterest_ads',
    provider: 'pinterest',
    fields: [],
  },
];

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

  // secrets = this.connector.secrets; // TODO routing key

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
    if (task.type === 'config') {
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

  async runConfigTask(task: AggregatorsReportTask) {
    // get account config
    const accountOrgs = await accountsService.listAccountOrganizations(task.refId);
    if (!accountOrgs?.length) {
      return []; // do not create report tasks if no organization
    }

    // get organization and organization user, in order to pass the organizationMiddleware
    const orgSnapshot = await accountOrgs[0].get();
    const organizationUsers = orgSnapshot.get('users') as Dictionary<UserRole>;
    const uid = Object.keys(organizationUsers)[0];

    // fetch from v3, TODO after migration of all the connectors, better way will be to fetch queries from the queries endpoint (introduced in https://github.com/Power-My-Analytics/pma/commit/b474a39aa7525994aa05f13d3bf07cebf4966a92)
    const baseUrl = `${functionsURLV3}connectors-${task.query!.connectorType.replace(/_/g, '-')}`;
    const params = {
      accountId: task.refId,
      organizationId: orgSnapshot.id,
    };

    const routingKey = 'Bearer c4e71a83-0eca-4a26-b591-a78c059bb400'; // TODO move to secrets and secret manager
    const req = await fetch(`${baseUrl}-config?${new URLSearchParams(params)}`, {
      headers: {
        authorization: routingKey,
        uid,
      },
    });
    const json: any = await req.json();
    if (!req.ok) {
      throw new httpErrors.BadRequest(json.message);
    } // TODO query config endpoint

    // jobs.push({
    //   type: 'aggregators',
    //   tracker: `aggregators/${uuid()}`, // TODO move to report task, don't need tracker here
    //   query: {connectorType, account: account.id},
    // });
    return []; // TODO return report tasks
  }

  async runDataTask(task: AggregatorsReportTask): Promise<DataResponse> {
    // const dataConfig: ReportDataConfig = {...task.query, type: task.type};
    // const dates: DateRange = {
    //   start: new Date(task.dates.start),
    //   end: new Date(task.dates.end),
    //   exclusive: task.dates.exclusive,
    // };

    // TODO query report endpoint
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

    const account = await accountsService.ref(task.refId).get();
    const accountOrgs: DocumentReference[] = account.get('organizations') || [];
    const organizations: any[] = await Promise.all(accountOrgs.map(orgRef => orgRef.get()));
    const dbs: string[] = [];
    if (dbs.length < organizations.length) {
      dbs.push('');
    }

    const dbTask = (t: AggregatorsReportTask, orgId: string) => {
      const dbT: Partial<AggregatorsReportTask> = {
        type: 'db',
        queue: 'db',
        dates: t.dates,
        jobId: t.jobId, // Continue parent's job
        query: t,
        tracker: `${t.tracker}/db`,
      };

      if (orgId) {
        // Organization warehouse
        dbT.refId = orgId;
        dbT.collection = 'organizations';
      }
      return dbT as Task;
    };

    return dbs.map(db => dbTask(task, db));
  }

  // private buildReportJobParams(type: string, dateColumn: string): DbTaskParams {
  //   return {
  //     table: `aggregators_${type}`,
  //     dateColumn, // TODO specify connector date column
  //     override: 'dates',
  //   };
  // }

  async periodicJobs() {
    const jobs: Job[] = [];

    for (const connector of aggregatorsConnectors) {
      const accounts = await accountsService.listActiveAccounts(connector.provider);
      for (const account of accounts) {
        const refId = accountsService.id(account);

        jobs.push({
          type: 'config',
          refId,
          query: {connectorType: connector.type},
        });
      }
    }

    return jobs;
  }
}
