import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/providers/firestore';
import {OrganizationsService} from '../../services/organizations/organizations.service';
import {OnWriteDocument} from '../on-write.documennt';
import {OrganizationDocument, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {admin} from '../../firebase';
import {ConnectorsList, tasker} from '../../connectors';
import {ServerError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {InitialTask} from '../tasker/tasker';
import {dayTime} from '../../../../shared/utils/date/date';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {EmailsService} from '../../services/emails.service';
import {DataConnector} from '../../connectors/base/base.connector';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  updateFieldsTriggers = [
    {
      description: 'Account Organizations Changed',
      fields: ['organizations'],
      handler: this.onUpdateOrganizations.bind(this)
    },
    {
      description: 'Token validity changed',
      fields: ['token.invalid'],
      handler: this.onTokenValidityChange.bind(this)
    }
  ];

  initialDateRange(connector: DataConnector): DateRange {
    return {
      start: new Date(Date.now() - connector.firstCronDays * dayTime),
      end: new Date()
    };
  }

  async onCreate(): Promise<any> {
    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = this.getAccountConnectors(account);
    let tasks = connectors.map(c => c.getConfigTask(account, true));

    // Add account tasks for accounts with no config
    await Promise.all(connectors.filter(c => !c.configMainKey).map(async c => {
      const defaultDateRange: DateRange = this.initialDateRange(c);

      tasks = tasks.concat(await c.getAccountTasks(account, defaultDateRange, false));
    }));

    for (const task of tasks) {
      task.priority = true;
    }

    return tasker.create(tasks, false, true);
  }

  async onUpdate(): Promise<any> {
    const before: ProviderAccountDocument = this.snapshot.before.data() as ProviderAccountDocument;
    const after: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const tasks: InitialTask[] = [];

    await Promise.all(this.getAccountConnectors(after).map(async connector => {
      // Check if there are any new tasks to run, from this change.
      const beforeQueries: Dictionary<any[]> = await connector.queries(before) as Dictionary<any[]>;
      const afterQueries: Dictionary<any[]> = await connector.queries(after) as Dictionary<any[]>;

      const queryKey = (obj: any) => Object.keys(obj).map(k => obj[k]).join('@@');

      const initialDateRange: DateRange = this.initialDateRange(connector);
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
            splitDateRange(task.dates, connector.dateRangeSensitive, task.subType)
              .forEach(dates => tasks.push({...task, dates, priority: true}));
          }
        });
      });
    }));

    console.log('Account update triggered', tasks.length, 'tasks');
    console.log(tasks);
    return tasker.create(tasks, false, true);
  }

  async onDelete(): Promise<any> {
    const before = this.snapshot.before.data() as ProviderAccountDocument;

    if (!before.organizations) {
      return;
    }

    await Promise.all(before.organizations.map(organization =>
      OrganizationsService.removeConnection(organization.id, this.snapshot.before.id, before)));
  }

  /**
   * When an organization is added to an account
   */
  async onUpdateOrganizations() {
    const after = this.snapshot.after.data() as ProviderAccountDocument;
    const before = this.snapshot.before.data() as ProviderAccountDocument;

    if (!after.organizations || (before.organizations && after.organizations.length < before.organizations.length)) {
      return;
    }

    const organization = after.organizations[after.organizations.length - 1];

    const connection: OrganizationDocumentConnection = {
      ref: this.snapshot.after.ref,
      type: after.type,
      data: {
        displayName: after.name,
        email: after.email,
        photoURL: after.photoURL,
        isTokenValid: !after.token.invalid
      },
      usage: {},
      createdAt: admin.firestore.Timestamp.fromDate(new Date())
    };

    console.log(connection);

    return OrganizationsService.addConnection(organization.id, connection);
  }

  async onTokenValidityChange() {
    const account = this.snapshot.after.data() as ProviderAccountDocument;
    if (!account.organizations || account.organizations.length === 0) {
      return;
    }

    if (account.token.invalid) {
      // Notfiy user via email when token becomes invalid

      const connectorObj = ConnectorsList.find(c => c.provider.type === account.type);
      if (connectorObj) {
        const providerName = connectorObj.title;

        // Get account owner email and primary organization owner emails
        const emails: string[] = [];
        if (account.email) {
          emails.push(account.email as string);
        }

        const organizationPrimary = await account.organizations[0].get();
        const organization = organizationPrimary.data() as OrganizationDocument;

        if (organization.usersData) {
          for (const user of organization.usersData) {
            if (organization.users[user.uid as string] === 'owner') {
              emails.push(user.email as string);
            }
          }
        }

        // Compose the email
        const emailSubstitutions = {
          'ORG-ID': organizationPrimary.id,
          'PROVIDER-NAME': providerName,
          'PROVIDER-TYPE': account.type,
          'ACCOUNT-NAME': account.name
        };

        await EmailsService.sendEmails('hub', 'tokenExpired', emails, emailSubstitutions);
      }
    }

    return Promise.all(account.organizations.map(org =>
      OrganizationsService.updateConnectionTokenValidity(org.id, this.snapshot.after.ref.id, !account.token.invalid)));
  }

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
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteAccount().init(snap, context));
