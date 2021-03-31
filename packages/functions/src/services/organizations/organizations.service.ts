import {pick} from 'lodash';
import {OrganizationBilling, OrganizationDocument, OrganizationDocumentBilling, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {UserDocument, UserRole} from '../../../../shared/types/user';
import {admin} from '../../firebase';
import {NotificationsService} from '../notifications/notifications.service';
import {subscriptionService, ZohoSubscriptionsService} from '../subscriptions/zoho.service';
import {UsersService} from '../users.service';
import {generateOrganizationByUser} from './oragnizations.service.utils';
import {LogsService} from '../logs/logs.service';
import {NotFoundError} from '../../utils/errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {zohoSubscriptionsServiceConfig} from '../../config/zoho';
import {ProviderAccountDocument} from '../../connectors/base/account.document';
import {toShortISO} from '../../../../shared/utils/date/date';

const periodCodes: ('monthlyCode' | 'yearlyCode')[] = ['monthlyCode', 'yearlyCode'];


export class OrganizationsService {
  static collection = admin.firestore().collection('organizations');

  static getPublicData(data: any) {
    return pick(data, ['name']);
  }

  /**
   * Create a new organization on behalf `user`
   */
  static async createForUser(user: admin.auth.UserRecord, oldUser?: any) {
    let billing: OrganizationBilling;
    if (oldUser && oldUser.zoho && ZohoSubscriptionsService.isActive(oldUser.zoho.data.status)) {
      let nextBilling = new Date(oldUser.zoho.data.next_billing_at);
      if (isNaN(nextBilling as any)) {
        nextBilling = new Date();
      }

      billing = {
        provider: 'zoho',
        customerId: oldUser.zoho.customerId,
        subscriptionId: oldUser.zoho.subscriptionId,
        status: oldUser.zoho.data.status,
        planCode: zohoSubscriptionsServiceConfig.defaultPlan,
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
      billing = await subscriptionService.createForUser(user);
    }

    console.log('Created billing', billing);
    const organization = {
      ...generateOrganizationByUser(user),
      billing
    };
    const organizationRef = await OrganizationsService.collection.add(organization);

    await LogsService.log(organizationRef, 'organization.created');

    return organizationRef;
  }

  /**
   * Update an organization by its id
   */
  static async update(id: string, organization: any): Promise<any> {
    return OrganizationsService.organizationRef(id).update(organization);
  }

  /**
   * Update usage for account, connector and usage key
   */
  static async updateUsage(id: string, accountId: string, type: string, usageKeys: string[], usageNames: (string | null)[], date: string): Promise<any> {
    const updateObj: Dictionary<string> = {};
    usageKeys.forEach((k, i) => {
      updateObj[`connections.${accountId}.usage.${type}.${k}`] = date;
      const name = usageNames[i];
      if (name) {
        updateObj[`connections.${accountId}.usageNames.${type}.${k}`] = name;
      }
    });

    const ref = OrganizationsService.organizationRef(id);

    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'organization.usageUpdated', {type, usageNames, date}) // TODO move to organizationOnWrite
    ]);
  }

  /**
   * Update integration status
   */
  static async updateIntegrationStatus(organizationId: string, integrationType: string, status: string): Promise<any> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);
    return organizationRef.update({['integrations.' + integrationType + '.status']: status});
  }

  /**
   * Refresh organization's "cached" users data
   * @param snapshot admin.firestore.DocumentSnapshot
   */
  static async patchUsersData(snapshot: admin.firestore.DocumentSnapshot) {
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
  static async addConnection(organizationId: string, connection: OrganizationDocumentConnection): Promise<any[]> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);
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

  static async updateConnectionTokenValidity(organizationId: string, connectionId: string, isTokenValid: boolean): Promise<any> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);

    return organizationRef.update({['connections.' + connectionId + '.data.isTokenValid']: isTokenValid});
  }

  /**
   * Removes a connection from the organization
   */
  static async removeConnection(organizationId: string, accountId: string, account: ProviderAccountDocument): Promise<any> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);
    return Promise.all([
      organizationRef.update({['connections.' + accountId]: admin.firestore.FieldValue.delete()}),
      LogsService.log(organizationRef, 'organization.connectionRemoved', {
        type: account.type,
        name: account.name
      })
    ]);
  }

  /**
   * Get organization reference by id
   */
  static organizationRef(id: string) {
    return OrganizationsService.collection.doc(id);
  }


  /**
   * TODO docs
   * @param organization FirebaseFirestore.DocumentReference
   * @param user FirebaseFirestore.DocumentReference
   * @param role UserRole
   */
  static async addMember(organization: FirebaseFirestore.DocumentReference,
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
        role
      })
    ]);
  }

  /**
   * TODO docs
   * @param organization FirebaseFirestore.DocumentSnapshot
   * @param usersIds string[]
   */
  static async notifyRemovedUsers(organization: FirebaseFirestore.DocumentSnapshot, usersIds: string[]) {
    const users = await UsersService.getByIds(usersIds);
    const notifiers = users.map(user => NotificationsService.notifyRemoval(organization, user));

    return Promise.all(notifiers);
  }


  /**
   * Get organization by subscription ID
   * @param subscriptionId Billing subscription ID
   */
  static async getBySubscriptionId(subscriptionId: string): Promise<FirebaseFirestore.DocumentSnapshot> {
    const query = await OrganizationsService.collection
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
  static async getByCustomerId(customerId: string): Promise<FirebaseFirestore.DocumentSnapshot> {
    const query = await OrganizationsService.collection
      .where('billing.customerId', '==', customerId)
      .limit(1)
      .get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find organization with customerId' + customerId);
    }

    return query.docs[0];
  }

  static async list(): Promise<OrganizationDocument[]> {
    const query = await OrganizationsService.collection.get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find any organization');
    }

    return query.docs.map(d => d.data() as OrganizationDocument);
  }

  static async listForCustomerId(customerId: string): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await OrganizationsService.collection
      .where('billing.customerId', '==', customerId)
      .get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find organizations with customerId' + customerId);
    }

    return query.docs;
  }

  static async listActive(): Promise<FirebaseFirestore.QueryDocumentSnapshot[]> {
    const query = await OrganizationsService.collection.where('billing.status', 'in', ['live', 'trial']).get();

    if (query.docs.length === 0) {
      throw new NotFoundError('Couldn\'t find any active organization');
    }

    return query.docs;
  }

  static async listActiveIds(): Promise<string[]> {
    return (await this.listActive()).map(d => d.id);
  }

  static async listActiveWithSQLDatabases(): Promise<string[]> {
    const query = await OrganizationsService.collection
      .where('billing.status', 'in', ['live', 'trial'])
      .where('sqlDatabase', '!=', '')
      .get();

    return query.docs.map(d => d.id);
  }

  static async listActiveWithIntegration(): Promise<FirebaseFirestore.DocumentData[]> {
    const query = await OrganizationsService.collection
      .where('billing.status', 'in', ['live', 'trial'])
      .where('integrations', '!=', '')
      .get();

    return query.docs;
  }

  static async getZohoAddons(billing: OrganizationDocumentBilling) {
    const orgAddons = billing.addons || {};
    const subscriptionAddons = [];

    const {plans, addons} = await subscriptionService.getPricing();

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

  static async updateIntegrationUsage(organization: FirebaseFirestore.DocumentSnapshot, integration: string) {
    const now = new Date();
    const today = toShortISO(now);
    const currentIntegrations = organization.get('integrations');

    if (!currentIntegrations || !(integration in currentIntegrations)) {
      // Set up new integration
      return OrganizationsService.update(organization.id, {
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
        return OrganizationsService.update(organization.id, {
          [`integrations.${integration}.usedLast`]: now
        });
      }
    }
  }

  static getOwnerEmails(organization: OrganizationDocument): string[] {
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
}
