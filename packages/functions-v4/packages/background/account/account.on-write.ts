import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from './on-write.document';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import fetch from 'node-fetch';
import {functionsURL} from '@pma-functions/core/src/constants';
import * as httpErrors from 'http-errors';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  initialDateRange(connector: Connector): DateRange<string> {
    return {
      start: toShortISO(new Date(Date.now() - connector.firstCronDays * dayTime)),
      end: toShortISO(new Date()),
    };
  }

  async onCreate(): Promise<any> {
    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = await this.getAccountConnectors(account);

    // TODO add b scheduler backfill endpoint that can backfill config and reports
    let tasks: InitialTask[] = [];
    await Promise.all(
      connectors.map(async c => {
        if (!c.isV4Migrated) {
          return;
        }

        tasks.push(c.getConfigTask(account, true));

        if (!c.configMainKey) {
          // Add account tasks only for accounts with no sub-accounts
          const defaultDateRange = this.initialDateRange(c);

          const queries = c.queries(account);
          tasks = tasks.concat(c.getAccountTasks(account, defaultDateRange, queries, false));
        }
      })
    );

    for (const task of tasks) {
      task.priority = true;
    }

    return tasker.create(tasks, false, true);
  }

  async onUpdate(): Promise<any> {
    const before: ProviderAccountDocument = this.snapshot.before.data() as ProviderAccountDocument;
    const after: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = await this.getAccountConnectors(after);

    const tasks: InitialTask[] = [];
    await Promise.all(
      connectors.map(async connector => {
        if (!connector.isV4Migrated) {
          return;
        }

        // Check if there are any new tasks to run, from this change.
        const beforeQueries: Dictionary<any[]> = (await connector.queries(before)) as Dictionary<any[]>;
        const afterQueries: Dictionary<any[]> = (await connector.queries(after)) as Dictionary<any[]>;

        const queryKey = (obj: any) =>
          Object.keys(obj)
            .map(k => obj[k])
            .join('@@');

        const initialDateRange: DateRange<string> = this.initialDateRange(connector);
        Object.keys(afterQueries).forEach(type => {
          // Only create tasks for date invariant / lifetime reporting types
          // if (connector.dontFetch.has(type) || (!connector.dateRangeInvariant.has(type) && !(type in connector.lifetimeReporting) && !connector.forcedCache.has(type))) {
          //   return;
          // }

          // Remove don't fetch types
          if (connector.dontFetch.has(type)) {
            return;
          }

          const beforeTasks = new Set();
          if (type in beforeQueries) {
            beforeQueries[type].forEach(q => beforeTasks.add(queryKey(q)));
          }
          afterQueries[type].forEach(q => {
            const k = queryKey(q);
            if (!beforeTasks.has(k)) {
              const task = connector.getSingleTask(after, initialDateRange, type, q);
              // Split tasks by their maximum date sensitivity
              splitDateRange(task.dates, connector.dateRangeSensitive, task.subType).forEach(dates =>
                tasks.push({...task, dates, priority: true})
              );
            }
          });
        });
      })
    );

    console.log('Account update triggered', tasks.length, 'tasks');
    console.log(tasks);
    return tasker.create(tasks, false, true);
  }

  // TODO Migrate from v3 when done with connectors migration
  // async onDelete()
  // async onUpdateOrganizations()
  // async onPublicMetadataChange()
  // async onTokenValidityChange()

  private async getAccountConnectors(account: ProviderAccountDocument) {
    // TODO for now it call v3 http-connectors endpoint, change when done with connectors migration
    const ConnectorsListReq = await fetch(`${functionsURL}http-connectors`);
    const ConnectorsList: any[] = await ConnectorsListReq.json();

    const connectors = ConnectorsList.filter(p => p.provider === account.type);
    if (connectors.length === 0) {
      throw new httpErrors.InternalServerError(`Missing connectors with provider for account type '${account.type}'`);
    }
    return connectors;
  }
}

export const onWriteAccount = functions.firestore
  .document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
    new OnWriteAccount().init(snap, context)
  );
