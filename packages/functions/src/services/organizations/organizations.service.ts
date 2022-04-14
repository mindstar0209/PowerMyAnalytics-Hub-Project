import {pick} from 'lodash';
import {OrganizationBilling, OrganizationDocument, OrganizationDocumentBilling, OrganizationDocumentConnection} from '@pma/shared/types/organization';
import {PublicUserData, UserDocument, UserRole} from '@pma/shared/types/user';
import {admin} from '../../firebase';
import {NotificationsService} from '../notifications/notifications.service';
import {SubscriptionsService} from '../subscriptions/zoho.service';
import {UsersService} from '../users.service';
import {generateOrganizationByUser} from './oragnizations.service.utils';
import {LogsService} from '../../../../functions-v4/packages/logs/src/logs.service';
import {NotFoundError} from '../../utils/errors/errors';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SubscriptionsServiceConfig} from '../../config/zoho';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {toShortISO} from '@pma/shared/utils/date/date';

const periodCodes: ('monthlyCode' | 'yearlyCode')[] = ['monthlyCode', 'yearlyCode'];


export class OrganizationsService {
  collection = admin.firestore().collection('organizations');

  private notificationsService!: NotificationsService;
  private subscriptionService!: SubscriptionsService;

  init(notificationsService: NotificationsService,
       subscriptionService: SubscriptionsService) {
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
        emails: data.usersData ? data.usersData.map((u: PublicUserData) => u.email) : []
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
          date: new Date()
        },
        currentBilling: {
          amount: 0,
          date: null,
        },
        nextBilling: {
          amount: oldUser.zoho.data.cost || 0,
          date: nextBilling
        },
        users: [user.uid]
      };
    } else {
      billing = await this.subscriptionService.createForUser(user);
    }

    console.log('Created billing', billing);
    const organization = {
      ...generateOrganizationByUser(user),
      billing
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
  async updateUsage(id: string, accountId: string, type: string, usageKeys: string[], usageNames: (string | null)[], date: string): Promise<any> {
    const updateObj: Dictionary<any> = {};
    usageKeys.forEach((k, i) => {
      updateObj[`connections.${accountId}.usage.${type}.${k}`] = date;
      const name = usageNames[i];
      if (name) {
        updateObj[`connections.${accountId}.usageNames.${type}.${k}`] = name;
      }
      // TODO remove the above usage updated on each connection level. Only keep org level
      updateObj[`usage.${type}.${accountId}.${k}`] = {date, name: (name === undefined) ? null : name, isActive: true};
    });

    // Log usage changes
    const ref = this.organizationRef(id);
    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageUpdated', {type, accountId, usageNames, usageKeys, date, isActive: true})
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
      updateObj[`connections.${data.accountId}.usage.${data.type}.${data.usageKey}`] = admin.firestore.FieldValue.delete();
      updateObj[`connections.${data.accountId}.usageNames.${data.type}.${data.usageKey}`] = admin.firestore.FieldValue.delete();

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
      LogsService.log(ref, 'organization.usageRemoved', {type, accountId, usageNames, usageKeys})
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
      updatedAt: new Date()
    });
  }

  /**
   * Add connection to organization
   */
  async addConnection(organizationId: string, connection: OrganizationDocumentConnection): Promise<any[]> {
    const organizationRef = this.organizationRef(organizationId);
    return Promise.all([
      organizationRef.update({
        ['connections.' + connection.ref.id]: connection
      }),
      LogsService.log(organizationRef, 'organization.connectionAdded', {
        type: connection.type,
        data: connection.data
      })
    ]);
  }

  async updateConnectionTokenValidity(organizationId: string, connectionId: string, isTokenValid: boolean): Promise<any> {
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
        accountId
      })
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
  async addMember(organization: FirebaseFirestore.DocumentReference,
                  user: FirebaseFirestore.DocumentReference | string,
                  role: UserRole) {

    // Get the user data
    let userData: UserDocument | null = null, uid: string;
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
        uid
      })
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
    const query = await this.collection
      .where('billing.subscriptionId', '==', subscriptionId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find organization with subscription Id ' + subscriptionId);
    }

    return query.docs[0];
  }

  /**
   * Get first organization by customer ID
   * @param customerId Billing customer ID
   */
  async getByCustomerId(customerId: string): Promise<FirebaseFirestore.DocumentSnapshot> {
    const query = await this.collection
      .where('billing.customerId', '==', customerId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find organization with customerId' + customerId);
    }

    return query.docs[0];
  }

  async list(): Promise<OrganizationDocument[]> {
    const query = await this.collection.get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find any organization');
    }

    return query.docs.map(d => d.data() as OrganizationDocument);
  }

  async listForCustomerId(customerId: string): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await this.collection
      .where('billing.customerId', '==', customerId)
      .get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find organizations with customerId' + customerId);
    }

    return query.docs;
  }

  async listActive(): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await this.collection.where('billing.status', 'in', ['live', 'trial']).get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find any active organization');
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
          status: 'trial'
        }
      });
    } else {
      // Update last used if necessary
      const lastUsedDate = toShortISO(currentIntegrations[integration].usedLast.toDate());
      if (lastUsedDate !== today) {
        return this.update(organization.id, {
          [`integrations.${integration}.usedLast`]: now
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
    switch (planCode) {
      case 'CART':
      case 'CART-YRLY': return 'À La Carte';
      case 'BIZ':
      case 'BIZ-YRLY': return 'Business';
      case 'PRO':
      case 'PRO-YRLY2': return 'Pro';
      case 'AGEN':
      case 'AGEN-YRLY': return 'Agency';
      case 'ENT':
      case 'ENT-YRLY': return 'Enterprise';
      default: return 'Unknown';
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
}
