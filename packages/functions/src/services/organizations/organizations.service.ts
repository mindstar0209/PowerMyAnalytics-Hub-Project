import {pick, uniq} from 'lodash';
import {
  OrganizationBilling,
  OrganizationDocument,
  OrganizationDocumentBilling,
  OrganizationDocumentConnection,
} from '../../../../shared/types/organization';
import {PublicUserData, UserDocument, UserRole} from '../../../../shared/types/user';
import {admin} from '../../firebase';
import {NotificationsService} from '../notifications/notifications.service';
import {SubscriptionsService} from '../subscriptions/zoho.service';
import {UsersService} from '../users.service';
import {generateOrganizationByUser} from './oragnizations.service.utils';
import {LogsService} from '../logs/logs.service';
import {NotFoundError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {SubscriptionsServiceConfig} from '../../config/zoho';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {toShortISO} from '../../../../shared/utils/date/date';
import {ProviderAccount} from '../../../../shared/types/account';
import {flatArrayList} from '../../utils/flat-array/flat-array';

const periodCodes: ('monthlyCode' | 'yearlyCode')[] = ['monthlyCode', 'yearlyCode'];

export class OrganizationsService {
  collection = admin.firestore().collection('organizations');

  private notificationsService!: NotificationsService;
  private subscriptionService!: SubscriptionsService;

  init(notificationsService: NotificationsService, subscriptionService: SubscriptionsService) {
    this.notificationsService = notificationsService;
    this.subscriptionService = subscriptionService;
  }

  getPublicData(data: any) {
    return pick(data, ['name', 'billing.status']);
  }

  getLookupData(doc: FirebaseFirestore.DocumentSnapshot) {
    const data = doc.data() as OrganizationDocument;

    if (data) {
      return {
        id: doc.id,
        name: data.name,
        subscriptionId: data.billing.subscriptionId,
        emails: data.usersData ? data.usersData.map((u: PublicUserData) => u.email) : [],
      };
    }

    return {};
  }

  /**
   * Create a new organization on behalf `user`
   */
  async createForUser(user: admin.auth.UserRecord, oldUser?: any) {
    let billing: OrganizationBilling;
    if (oldUser && oldUser.zoho && SubscriptionsService.isActive(oldUser.zoho.data.status)) {
      let nextBilling = new Date(oldUser.zoho.data.next_billing_at);
      if (isNaN(nextBilling as any)) {
        nextBilling = new Date();
      }

      billing = {
        provider: 'zoho',
        customerId: oldUser.zoho.customerId,
        subscriptionId: oldUser.zoho.subscriptionId,
        status: oldUser.zoho.data.status,
        planCode: SubscriptionsServiceConfig.defaultPlan,
        addons: {},
        lastBilling: {
          amount: 0,
          date: new Date(),
        },
        currentBilling: {
          amount: 0,
          date: null,
        },
        nextBilling: {
          amount: oldUser.zoho.data.cost || 0,
          date: nextBilling,
        },
        users: [user.uid],
      };
    } else {
      billing = await this.subscriptionService.createForUser(user);
    }

    console.log('Created billing', billing);
    const organization = {
      ...generateOrganizationByUser(user),
      billing,
    };
    const organizationRef = await this.collection.add(organization);

    await LogsService.log(organizationRef, 'organization.created');

    return organizationRef;
  }

  /**
   * Update an organization by its id
   */
  async update(id: string, organization: any): Promise<any> {
    return this.organizationRef(id).update(organization);
  }

  /**
   * Update usage for account, connector and usage key
   */
  async updateUsage(
    id: string,
    accountId: string,
    type: string,
    usageKeys: string[],
    usageNames: (string | null)[],
    date: string
  ): Promise<any> {
    const updateObj: Dictionary<any> = {};
    usageKeys.forEach((k, i) => {
      updateObj[`connections.${accountId}.usage.${type}.${k}`] = date;
      const name = usageNames[i];
      if (name) {
        updateObj[`connections.${accountId}.usageNames.${type}.${k}`] = name;
      }
      // TODO remove the above usage updated on each connection level. Only keep org level
      updateObj[`usage.${type}.${accountId}.${k}`] = {date, name: name === undefined ? null : name, isActive: true};
    });

    // Log usage changes
    const ref = this.organizationRef(id);
    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageUpdated', {type, accountId, usageNames, usageKeys, date, isActive: true}),
    ]);
  }

  /**
   * Remove usage
   */
  async removeUsage(id: string, usageData: any[]): Promise<any> {
    const updateObj: Dictionary<any> = {};
    const usageKeys: string[] = [];
    const usageNames: string[] = [];
    let type;
    let accountId;

    usageData.forEach((data: any) => {
      updateObj[`connections.${data.accountId}.usage.${data.type}.${data.usageKey}`] =
        admin.firestore.FieldValue.delete();
      updateObj[`connections.${data.accountId}.usageNames.${data.type}.${data.usageKey}`] =
        admin.firestore.FieldValue.delete();

      // TODO remove the above usage updated on each connection level. Only keep org level
      updateObj[`usage.${data.type}.${data.accountId}.${data.usageKey}`] = admin.firestore.FieldValue.delete();

      type = data.type;
      accountId = data.accountId;
      usageKeys.push(data.usageKey);
      usageNames.push(data.usageName);
    });

    // Log usage changes
    const ref = this.organizationRef(id);
    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageRemoved', {type, accountId, usageNames, usageKeys}),
    ]);
  }

  /**
   * Update integration status
   */
  async updateIntegrationStatus(organizationId: string, integrationType: string, status: string): Promise<any> {
    const organizationRef = this.organizationRef(organizationId);
    return organizationRef.update({['integrations.' + integrationType + '.status']: status});
  }

  /**
   * Refresh organization's "cached" users data
   * @param snapshot admin.firestore.DocumentSnapshot
   */
  async patchUsersData(snapshot: admin.firestore.DocumentSnapshot) {
    const usersIds = Object.keys(snapshot.get('users'));
    const users = await UsersService.getByIds(usersIds);
    const usersData = users.map(user => ({
      uid: user.id,
      ...UsersService.getPublicData(user),
    }));

    return snapshot.ref.update({
      usersData: usersData,
      updatedAt: new Date(),
    });
  }

  /**
   * Add connection to organization
   */
  async addConnection(organizationId: string, connection: OrganizationDocumentConnection): Promise<any[]> {
    const organizationRef = this.organizationRef(organizationId);
    return Promise.all([
      organizationRef.update({
        ['connections.' + connection.ref.id]: connection,
      }),
      LogsService.log(organizationRef, 'organization.connectionAdded', {
        type: connection.type,
        data: connection.data,
      }),
    ]);
  }

  async updateConnectionTokenValidity(
    organizationId: string,
    connectionId: string,
    isTokenValid: boolean
  ): Promise<any> {
    const organizationRef = this.organizationRef(organizationId);

    return organizationRef.update({['connections.' + connectionId + '.data.isTokenValid']: isTokenValid});
  }

  /**
   * Removes a connection from the organization
   */
  async removeConnection(organizationId: string, accountId: string, account: ProviderAccountDocument): Promise<any> {
    const organizationRef = this.organizationRef(organizationId);
    return Promise.all([
      organizationRef.update({['connections.' + accountId]: admin.firestore.FieldValue.delete()}),
      LogsService.log(organizationRef, 'organization.connectionRemoved', {
        type: account.type,
        name: account.name,
        accountId,
      }),
    ]);
  }

  /**
   * Get organization reference by id
   */
  organizationRef(id: string) {
    return this.collection.doc(id);
  }

  /**
   * TODO docs
   * @param organization FirebaseFirestore.DocumentReference
   * @param user FirebaseFirestore.DocumentReference
   * @param role UserRole
   */
  async addMember(
    organization: FirebaseFirestore.DocumentReference,
    user: FirebaseFirestore.DocumentReference | string,
    role: UserRole
  ) {
    // Get the user data
    let userData: UserDocument | null = null,
      uid: string;
    if (typeof user === 'string') {
      uid = user;
    } else {
      uid = user.id;
      const userSnapshot = await user.get();
      userData = userSnapshot.data() as UserDocument;
    }

    return Promise.all([
      organization.update({[`users.${uid}`]: role}),
      LogsService.log(organization, 'organization.memberAdded', {
        email: userData ? userData.email : null,
        role,
        uid,
      }),
    ]);
  }

  /**
   * TODO docs
   * @param organization FirebaseFirestore.DocumentSnapshot
   * @param usersIds string[]
   */
  async notifyRemovedUsers(organization: FirebaseFirestore.DocumentSnapshot, usersIds: string[]) {
    const users = await UsersService.getByIds(usersIds);
    const notifiers = users.map(user => this.notificationsService.notifyRemoval(organization, user));

    return Promise.all(notifiers);
  }

  /**
   * Get organization by subscription ID
   * @param subscriptionId Billing subscription ID
   */
  async getBySubscriptionId(subscriptionId: string): Promise<FirebaseFirestore.DocumentSnapshot> {
    const query = await this.collection.where('billing.subscriptionId', '==', subscriptionId).limit(1).get();

    if (query.docs.length === 0) {
      throw new NotFoundError("Couldn't find organization with subscription Id " + subscriptionId);
    }

    return query.docs[0];
  }

  /**
   * Get first organization by customer ID
   * @param customerId Billing customer ID
   */
  async getByCustomerId(customerId: string): Promise<FirebaseFirestore.DocumentSnapshot> {
    const query = await this.collection.where('billing.customerId', '==', customerId).limit(1).get();

    if (query.docs.length === 0) {
      throw new NotFoundError("Couldn't find organization with customerId" + customerId);
    }

    return query.docs[0];
  }

  async getOrgsWithSqlWarehouse(): Promise<FirebaseFirestore.DocumentSnapshot[]> {
    const query = await this.collection.where('billing.status', 'in', ['live']).get();

    if (query.docs.length === 0) {
      return [];
    }

    return query.docs;
  }

  async list(): Promise<OrganizationDocument[]> {
    const query = await this.collection.get();

    if (query.docs.length === 0) {
      throw new NotFoundError("Couldn't find any organization");
    }

    return query.docs.map(d => d.data() as OrganizationDocument);
  }

  async listForCustomerId(customerId: string): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await this.collection.where('billing.customerId', '==', customerId).get();

    if (query.docs.length === 0) {
      throw new NotFoundError("Couldn't find organizations with customerId" + customerId);
    }

    return query.docs;
  }

  async listActive(): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await this.collection.where('billing.status', 'in', ['live', 'trial']).get();

    if (query.docs.length === 0) {
      throw new NotFoundError("Couldn't find any active organization");
    }

    return query.docs;
  }

  async listActiveIds(): Promise<string[]> {
    return (await this.listActive()).map(d => d.id);
  }

  async listAllIds(): Promise<string[]> {
    const all = await this.collection.get();
    return all.docs.map(d => d.id);
  }

  async listActiveWithSQLDatabases(): Promise<string[]> {
    const query = await this.collection
      .where('billing.status', 'in', ['live', 'trial'])
      .where('sqlDatabase', '!=', '')
      .get();

    return query.docs.map(d => d.id);
  }

  async listActiveWithIntegration(): Promise<FirebaseFirestore.DocumentData[]> {
    const query = await this.collection
      .where('billing.status', 'in', ['live', 'trial'])
      .where('integrations', '!=', '')
      .get();

    return query.docs;
  }

  async getZohoAddons(billing: OrganizationDocumentBilling) {
    const orgAddons = billing.addons || {};
    const subscriptionAddons = [];

    const {plans, addons} = await this.subscriptionService.getPricing();

    for (const period of periodCodes) {
      for (const plan of plans) {
        if (plan[period] === billing.planCode) {
          for (const addon of addons) {
            if (addon.id in orgAddons) {
              subscriptionAddons.push({addon_code: addon[period], quantity: orgAddons[addon.id]});
            }
          }
        }
      }
    }

    return subscriptionAddons.filter(a => a.quantity > 0);
  }

  async updateIntegrationUsage(organization: FirebaseFirestore.DocumentSnapshot, integration: string) {
    const now = new Date();
    const today = toShortISO(now);
    const currentIntegrations = organization.get('integrations');

    if (!currentIntegrations || !(integration in currentIntegrations)) {
      // Set up new integration
      return this.update(organization.id, {
        [`integrations.${integration}`]: {
          usedFirst: now,
          usedLast: now,
          status: 'trial',
        },
      });
    } else {
      // Update last used if necessary
      const lastUsedDate = toShortISO(currentIntegrations[integration].usedLast.toDate());
      if (lastUsedDate !== today) {
        return this.update(organization.id, {
          [`integrations.${integration}.usedLast`]: now,
        });
      }
    }
  }

  getOwnerUserId(organization: OrganizationDocument): string {
    const owners = Object.entries(organization.users).filter(([_, role]) => role === UserRole.Owner);
    return owners.length > 0 ? owners[0][0] : '';
  }

  getOwnerEmails(organization: OrganizationDocument): string[] {
    const emails: string[] = [];

    if (organization.usersData) {
      for (const user of organization.usersData) {
        if (organization.users[user.uid as string] === 'owner') {
          emails.push(user.email as string);
        }
      }
    }

    return emails;
  }

  getBillingContactEmails(organization: OrganizationDocument): string[] {
    const emails: string[] = [];

    if (organization.billing.users && organization.billing.users.length > 0) {
      if (organization.usersData) {
        for (const userId of organization.billing.users) {
          const user = organization.usersData.find(u => u.uid === userId);
          if (user) {
            emails.push(user.email as string);
          }
        }
      }
    }

    return emails;
  }

  getBillingPlanName(planCode: string): string {
    // TODO: this function is horrible, should use the language file somehow
    switch (planCode) {
      case 'CART':
      case 'CART-YRLY':
        return 'À La Carte';
      case 'SNGL23':
      case 'SNGL23-YRLY':
        return 'À La Carte';
      case 'BIZ':
      case 'BIZ-YRLY':
      case 'BIZ23':
      case 'BIZ23-YRLY':
        return 'Business';
      case 'PRO':
      case 'PRO-YRLY2':
      case 'PRO23':
      case 'PRO23-YRLY':
        return 'Pro';
      case 'AGEN':
      case 'AGEN-YRLY':
        return 'Agency';
      case 'ENT':
      case 'ENT-YRLY':
        return 'Enterprise';
      default:
        return 'Unknown';
    }
  }

  getBillingPlanChangeDescription(planCodeBefore: string, planCodeAfter: string): string {
    const planLevelBefore = this.getBillingPlanLevel(planCodeBefore);
    const planLevelAfter = this.getBillingPlanLevel(planCodeAfter);
    let planChangeDescription = '';

    if (planLevelBefore === planLevelAfter) {
      planChangeDescription = 'period';
    } else if (planLevelBefore < planLevelAfter) {
      planChangeDescription = 'upgrade';
    } else if (planLevelBefore > planLevelAfter) {
      planChangeDescription = 'downgrade';
    }

    return planChangeDescription;
  }

  getBillingPlanLevel(planCode: string) {
    if (planCode.indexOf('CART') > -1) {
      return 1;
    } else if (planCode.indexOf('BIZ') > -1) {
      return 2;
    } else if (planCode.indexOf('PRO') > -1) {
      return 3;
    } else if (planCode.indexOf('AGEN') > -1) {
      return 4;
    } else if (planCode.indexOf('ENT') > -1) {
      return 5;
    }
    return 0;
  }

  getSettingValue(organization: OrganizationDocument, settingPath: string): any {
    let settingValue;

    if (organization.settings) {
      // Traverse setting path. E.G. 'security.dataSecurity.personallyIdentifiableInfo'
      let settingTraverse = organization.settings;
      let settingFound = true;

      for (const path of settingPath.split('.')) {
        settingTraverse = settingTraverse[path];

        if (settingTraverse === undefined) {
          settingFound = false;
          break;
        }
      }

      if (settingFound) {
        settingValue = settingTraverse;
      }
    }

    return settingValue;
  }

  async getHistoricUsage(organizationId: string, dateString: string) {
    // Build historic usage on a given from the usage logs in the new log format began on 2022-05-25 and which includes accountId
    const usageHistoric: any[] = [];
    const organizationRef = this.organizationRef(organizationId);
    const dateOldUsageSnapshot = new Date('2022-05-25');
    const date = new Date(dateString);
    date.setDate(date.getDate() + 1);
    console.log('getHistoricUsage:', organizationId, dateString);

    /*
    There are 3 pieces that must be combined to create the historic usage:
      1. The 'usageUpdated' logs in the new format
      2. The 'usageUpdated' logs manually created in the new format as a snapshot of "old" usage before the new log format began 
      3. The 'usageRemoved' and 'connectionRemoved' logs in the new format
    */

    // Get logs #1
    const logsSnapshot = await admin
      .firestore()
      .collection('logs')
      .where('ref', '==', organizationRef)
      .where('type', '==', 'organization.usageUpdated')
      .where('createdAt', '>', dateOldUsageSnapshot)
      .where('createdAt', '<=', date)
      .get();
    const logs = logsSnapshot.docs.map(doc => doc.data() as any);

    // Get logs #2
    const logsSnapshot2 = await admin
      .firestore()
      .collection('logs')
      .where('ref', '==', organizationRef)
      .where('params.isHistoric', '==', true)
      .get();
    const logs2 = logsSnapshot2.docs.map(doc => doc.data() as any);

    // Get logs #3
    const logsSnapshot3 = await admin
      .firestore()
      .collection('logs')
      .where('ref', '==', organizationRef)
      .where('type', 'in', ['organization.connectionRemoved', 'organization.usageRemoved'])
      .where('createdAt', '>', dateOldUsageSnapshot)
      .where('createdAt', '<=', date)
      .get();
    const logs3 = logsSnapshot3.docs.map(doc => doc.data() as any);

    // Flatten
    const usage = flatArrayList(logs.map(l => this.flattenUsageLog(l)));
    const usageOld = flatArrayList(logs2.map(l => this.flattenUsageLog(l)));
    const usageRemovedSubacccounts = flatArrayList(
      logs3.filter(l => l.type === 'organization.usageRemoved').map(l => this.flattenUsageLog(l, true))
    );
    const usageRemovedAccounts = logs3
      .filter(l => l.type === 'organization.connectionRemoved')
      .map(l => ({type: l.type, accountId: l.params.accountId, createdAt: l.createdAt.toDate()}));

    // Combine all usage components by finding the last "event" for each accountId/usageKey combination
    let usageCombined: any[] = [];
    usageCombined = usageCombined.concat(usage, usageOld, usageRemovedSubacccounts);
    console.log('Usage combined:', usageCombined.length);

    // Capture the last usage "event" for each unique accountId/usageKey combination
    let usageUniqLast: any[] = [];
    uniq(usageCombined.map(u => u.accountId + '::' + u.usageKey)).forEach(accountIdUsageKey => {
      const [accountId, usageKey] = accountIdUsageKey.split('::');
      const usageAll = usageCombined.filter(u => u.accountId === accountId && u.usageKey === usageKey);
      usageAll.sort((a: any, b: any) => (a.createdAt > b.createdAt ? 1 : -1));
      // console.log('accountIdUsageKey', accountId, usageKey, usageAll.length);
      usageUniqLast.push(usageAll[usageAll.length - 1]);
    });
    console.log('usageUniqLast:', usageUniqLast.length);

    // Capture the last account-removal "event" for each account
    const usageRemovedAccountsLast: any[] = [];
    uniq(usageRemovedAccounts.map(u => u.accountId)).forEach(accountId => {
      const usageAll = usageRemovedAccounts.filter(u => u.accountId === accountId);
      usageAll.sort((a: any, b: any) => (a.createdAt > b.createdAt ? 1 : -1));
      usageRemovedAccountsLast.push(usageAll[usageAll.length - 1]);
    });
    console.log('usageRemovedAccountsLast:', usageRemovedAccountsLast.length);

    // Omit usageKeys if the last "event" for a usageKey was removing that key
    console.log(
      'Account usageKey removal was last event:',
      usageUniqLast.filter(u => u.type === 'organization.usageRemoved').length
    );
    usageUniqLast = usageUniqLast.filter(u => u.type !== 'organization.usageRemoved');

    // Omit usageKeys when the account-removal "event" was the last event
    usageUniqLast = usageUniqLast.filter(u => {
      const accountRemoval = usageRemovedAccountsLast.find(a => a.accountId == u.accountId);
      if (accountRemoval && accountRemoval.createdAt > u.createdAt) {
        console.log('Account removal was last event:', u.accountId, u.usageKey, u.usageName);
        return false;
      }
      return true;
    });

    // Get unique account info
    const accountsUniq: Dictionary<any> = {};
    const accountIds = uniq(usageUniqLast.map(u => u.accountId));

    for (const accountId of accountIds) {
      const accountSnapshot = await admin.firestore().collection('accounts').doc(accountId).get();
      if (accountSnapshot.exists) {
        const account = accountSnapshot.data() as ProviderAccount;

        accountsUniq[accountId] = {
          displayName: account.name,
          email: account.email,
          photoURL: account.photoURL,
          timezone: account.timezone || null,
        };
      } else {
        // The account may have been deleted during the cleanup process
        accountsUniq[accountId] = {
          displayName: `Deleted account '${accountId}'`,
          email: 'Unknown',
          photoURL: '',
          timezone: null,
        };
      }
    }

    // Add account info to historic usage
    for (const u of usageUniqLast) {
      const account = accountsUniq[u.accountId];
      usageHistoric.push({...u, account});
    }

    console.log('Usage historic:', usageHistoric.length); // , usageHistoric.slice(0,5));
    return usageHistoric;
  }

  flattenUsageLog(log: any, isOnlyKey = false): any[] {
    // Flatten the usage log entry by creating objects for each usageKey in the usageKeys array
    const usageFlattened: any[] = [];

    let index = 0;
    for (const usageKey of log.params.usageKeys) {
      if (isOnlyKey) {
        usageFlattened.push({
          createdAt: log.createdAt.toDate(),
          type: log.type,
          accountId: log.params.accountId,
          usageKey,
        });
      } else {
        usageFlattened.push({
          createdAt: log.createdAt.toDate(),
          type: log.type,
          accountId: log.params.accountId,
          usageKey,
          usageName: log.params.usageNames.length > index ? log.params.usageNames[index] : 'Unknown',
          usageIsActive: log.params.isActive,
          lastUsed: log.params.date,
          connector: log.params.type,
        });
      }

      index++;
    }

    return usageFlattened;
  }

  updateLastPaymentDate(organizationId: string, date: Date) {
    return admin.firestore().collection('organizations').doc(organizationId).update({lastPaymentDate: date});
  }
}
