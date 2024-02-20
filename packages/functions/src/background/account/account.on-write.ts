import * as functions from 'firebase-functions';
import {DocumentSnapshot} from 'firebase-functions/lib/v1/providers/firestore';
import {OnWriteDocument} from '../on-write.documennt';
import {OrganizationDocument, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {admin} from '../../firebase';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {InitialTask} from '../tasker/tasker';
import {dayTime, toShortISO} from '../../../../shared/utils/date/date';
import {DateRange} from '../../../../shared/interfaces/date-range';
import {DataConnector} from '../../connectors/base/base.connector';
import {splitDateRange} from '../../utils/split-date-range/split-date-range';
import {emailsService, organizationsService} from '../../services';
import {ConnectorsList, tasker} from '../../connectors';

export class OnWriteAccount extends OnWriteDocument {
  entity = 'Account';

  updateFieldsTriggers = [
    {
      description: 'Account Organizations Changed',
      fields: ['organizations'],
      handler: this.onUpdateOrganizations.bind(this),
    },
    {
      description: 'Token validity changed',
      fields: ['token.invalid'],
      handler: this.onTokenValidityChange.bind(this),
    },
    {
      description: 'Public metadata changed',
      fields: ['timezone', 'name', 'email', 'photoURL'],
      handler: this.onPublicMetadataChange.bind(this),
    },
  ];

  initialDateRange(connector: DataConnector): DateRange<string> {
    return {
      start: toShortISO(new Date(Date.now() - connector.firstCronDays * dayTime)),
      end: toShortISO(new Date()),
    };
  }

  logConnectorType(type: string) {
    console.log(`Connector: ${type}`);
  }

  logUnsupportedConnector(type: string) {
    console.log(`Connector ${type} is migrated, will not create v3 tasks`);
  }

  async onCreate(): Promise<any> {
    const account: ProviderAccountDocument = this.snapshot.after.data() as ProviderAccountDocument;

    const connectors = this.getAccountConnectors(account);

    let tasks: InitialTask[] = [];
    await Promise.all(
      connectors.map(async c => {
        this.logConnectorType(c.type);

        if (c.isV4Migrated) {
          this.logUnsupportedConnector(c.type);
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

    const tasks: InitialTask[] = [];

    await Promise.all(
      this.getAccountConnectors(after).map(async connector => {
        this.logConnectorType(connector.type);

        if (connector.isV4Migrated) {
          this.logUnsupportedConnector(connector.type);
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
              const secondaryKey = connector.dateRangeSensitiveSecondaryKey;
              const secondaryValue = secondaryKey ? task.query[secondaryKey] : undefined;
              splitDateRange(task.dates, connector.dateRangeSensitive, task.subType, secondaryValue).forEach(dates =>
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

  async onDelete(): Promise<any> {
    const before = this.snapshot.before.data() as ProviderAccountDocument;

    if (!before.organizations) {
      return;
    }

    await Promise.all(
      before.organizations.map(organization =>
        organizationsService.removeConnection(organization.id, this.snapshot.before.id, before)
      )
    );
  }

  /**
   * When an organization is added to an account
   */
  async onUpdateOrganizations() {
    const after = this.snapshot.after.data() as ProviderAccountDocument;
    const before = this.snapshot.before.data() as ProviderAccountDocument;

    const existingOrgs = new Set((before.organizations || []).map(org => org.id));

    return Promise.all(
      (after.organizations || [])
        .filter(org => !existingOrgs.has(org.id))
        .map(organization => {
          const connection: OrganizationDocumentConnection = {
            ref: this.snapshot.after.ref as any,
            type: after.type,
            data: {
              displayName: after.name,
              email: after.email,
              photoURL: after.photoURL,
              isTokenValid: !after.token.invalid,
              timezone: after.timezone || null,
            },
            usage: {},
            createdAt: admin.firestore.Timestamp.fromDate(new Date()) as any,
          };

          console.log(connection);

          return organizationsService.addConnection(organization.id, connection);
        })
    );
  }

  /**
   * When the public metadata for an account is changed, propagate the data to the connection in all organizations
   */
  async onPublicMetadataChange() {
    const account = this.snapshot.after.data() as ProviderAccountDocument;
    const path = `connections.${account.type}-${account.id}.data`;

    return Promise.all(
      (account.organizations || []).map(organizationRef => {
        const data = {
          displayName: account.name,
          email: account.email,
          photoURL: account.photoURL,
          isTokenValid: !account.token.invalid,
          timezone: account.timezone || null,
        };

        return organizationRef.update({[path]: data});
      })
    );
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
        const organizationPrimary = await account.organizations[0].get();
        const organization = organizationPrimary.data() as OrganizationDocument;

        const emails = organizationsService.getOwnerEmails(organization);
        if (account.email && emails.indexOf(account.email) === -1) {
          emails.push(account.email as string);
        }

        if (emails.length > 0) {
          const emailSubstitutions = {
            'ORG-ID': organizationPrimary.id,
            'ORG-NAME': organization.name || 'Unnamed',
            'PROVIDER-NAME': providerName,
            'PROVIDER-TYPE': account.type,
            'ACCOUNT-NAME': account.name,
            'ACCOUNT-EMAIL': account.email ? account.email : '',
          };

          await emailsService.sendEmails('hub', 'tokenExpired', emails, emailSubstitutions);
        }
      }
    }

    return Promise.all(
      account.organizations.map(org =>
        organizationsService.updateConnectionTokenValidity(org.id, this.snapshot.after.ref.id, !account.token.invalid)
      )
    );
  }

  private getAccountConnectors(account: ProviderAccountDocument) {
    return ConnectorsList.filter(p => p.provider.type === account.type);
  }
}

export const onWriteAccount = functions
  .runWith({memory: '512MB'})
  .firestore.document('accounts/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) =>
    new OnWriteAccount().init(snap, context)
  );
