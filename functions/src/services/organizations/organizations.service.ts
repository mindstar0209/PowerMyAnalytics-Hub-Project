import {pick} from 'lodash';
import {OrganizationBilling, OrganizationDocumentConnection} from '../../../../shared/types/organization';
import {UserDocument, UserRole} from '../../../../shared/types/user';
import {admin} from '../../../firebase';
import {NotificationsService} from '../notifications/notifications.service';
import {subscriptionService, ZohoSubscriptionsService} from '../subscriptions/zoho.service';
import {UsersService} from '../users.service';
import {generateOrganizationByUser} from './oragnizations.service.utils';
import {LogsService} from '../logs/logs.service';
import {NotFoundError} from '../../utils/errors/errors';

export class OrganizationsService {
  static collection = admin.firestore().collection('organizations');

  /**
   * TODO docs
   * @param snapshot
   */
  static getPublicData(snapshot: FirebaseFirestore.DocumentSnapshot) {
    return pick(snapshot.data(), ['name']);
  }

  /**
   * Create a new organization on behalf `user`
   */
  static async createForUser(user: admin.auth.UserRecord, oldUser?: any) {
    let billing: OrganizationBilling;
    if (oldUser && oldUser.zoho && ZohoSubscriptionsService.isActive(oldUser.zoho.data.status)) {
      billing = {
        provider: 'zoho',
        customerId: oldUser.zoho.customerId,
        subscriptionId: oldUser.zoho.subscriptionId,
        status: oldUser.zoho.data.status,
        planType: 'monthly',
        lastBilling: {
          amount: 0,
          date: new Date()
        },
        nextBilling: {
          amount: oldUser.zoho.data.cost || 0,
          date: new Date(oldUser.zoho.data.next_billing_at)
        }
      }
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

    return organizationRef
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
  static async updateUsage(id: string, accountId: string, type: string, usageKey: string, usageName: string|null, date: string): Promise<any> {
    const usageKeyPath = `connections.${accountId}.usage.${type}.${usageKey}`;
    const usageNamePath = `connections.${accountId}.usageNames.${type}.${usageKey}`;
    const ref = OrganizationsService.organizationRef(id);


    return Promise.all([
      this.update(id, {
        [usageKeyPath]: date,
        [usageNamePath]: usageName,
      }),
      LogsService.log(ref, 'organization.usageUpdated', {type, usageKey, date})
    ]);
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

  /**
   * Get organization reference by id
   */
  static organizationRef(id: string) {
    return OrganizationsService.collection.doc(id);
  }

  /**
   * TODO docs
   * @param user FirebaseFirestore.DocumentSnapshot
   * @param organization FirebaseFirestore.DocumentSnapshot
   * @param role UserRole
   */
  static async inviteMember(organization: FirebaseFirestore.DocumentSnapshot,
                            user: FirebaseFirestore.DocumentSnapshot,
                            role: UserRole): Promise<any[]> {
    const userData = user.data();

    return Promise.all([
      NotificationsService.sendInvitation(organization, user, role),
      LogsService.log(organization.ref, 'organization.userInvited', {
        email: userData ? userData.email : null,
        role
      })
    ]);
  }

  /**
   * TODO docs
   * @param organization FirebaseFirestore.DocumentReference
   * @param user FirebaseFirestore.DocumentReference
   * @param role UserRole
   */
  static async addMember(organization: FirebaseFirestore.DocumentReference,
                         user: FirebaseFirestore.DocumentReference,
                         role: UserRole) {

    // Get the user data
    const userSnapshot = await user.get();
    const userData: UserDocument = userSnapshot.data() as UserDocument;

    return Promise.all([
      organization.update({[`users.${user.id}`]: role}),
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


}
