import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from '../on-write.documennt';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {ServerError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {InitialTask} from '../tasker/tasker';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataConnector} from '../../connectors/base/base.connector';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {ConnectorsList, tasker} from '../../connectors';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  initialDateRange(connector: DataConnector): DateRange<string> {
    return {
      start: toShortISO(new Date(Date.now() - connector.firstCronDays * dayTime)),
      end: toShortISO(new Date()),
    };
  }

  async onCreate(): Promise<any> {
    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = this.getAccountConnectors(account);
    let tasks = connectors.map(c => c.getConfigTask(account, true));

    // Add account tasks for accounts with no config
    await Promise.all(
      connectors
        .filter(c => !c.configMainKey)
        .map(async c => {
          const defaultDateRange = this.initialDateRange(c);

          const queries = c.queries(account);
          tasks = tasks.concat(c.getAccountTasks(account, defaultDateRange, queries, false));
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

    const tasks: InitialTask[] = [];

    await Promise.all(
      this.getAccountConnectors(after).map(async connector => {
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

  private getAccountConnectors(account: ProviderAccountDocument) {
    const connectors = ConnectorsList.filter(p => p.provider.type === account.type);
    if (connectors.length === 0) {
      throw new ServerError(`Missing connectors with provider for account type '${account.type}'`);
    }
    return connectors;
  }
}

export const onWriteAccount = functions.firestore
  .document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
    new OnWriteAccount().init(snap, context)
  );
