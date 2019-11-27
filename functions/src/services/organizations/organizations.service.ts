import { pick } from 'lodash';
import { OrganizationConnection } from '../../../../shared/types/organization';
import { UserRole } from '../../../../shared/types/user';
import { admin } from '../../../firebase';
import { NotificationsService } from '../notifications/notifications.service';
import { subscriptionService } from '../subscriptions/zoho.service';
import { UsersService } from '../users.service';
import { generateOrganizationByUser } from './oragnizations.service.utils';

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
   * @param user
   */
  static async createForUser(user: admin.auth.UserRecord) {
    const billing = await subscriptionService.createForUser(user);
    console.log("Created billing", billing);
    return OrganizationsService.collection.add({
      ...generateOrganizationByUser(user),
      billing
    });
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
  static async addConnection(organizationId: string, connection: OrganizationConnection) {
    return OrganizationsService.organizationRef(organizationId).update({
      connections: admin.firestore.FieldValue.arrayUnion(connection)
    });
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
                            role: UserRole) {
    return NotificationsService.sendInvitation(organization, user, role);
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
    return organization.update({
      [`users.${user.id}`]: role
    });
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


}
