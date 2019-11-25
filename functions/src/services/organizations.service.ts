import { pick } from 'lodash';
import { NotificationType } from '../../../shared/interfaces/notification.interface';
import { UserRole } from '../../../shared/interfaces/user.interface';
import { admin } from '../../firebase';
import { generateOrganizationByUser } from './oragnization.service.utils';
import { subscriptionService } from './subscriptions/zoho.service';
import { UsersService } from './users.service';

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
    return OrganizationsService.collection.add({
      ...generateOrganizationByUser(user),
      billing
    });
  }

  /**
   * Refresh organization's "cached" users data
   * @param snapshot
   */
  static async patchUsersData(snapshot: admin.firestore.DocumentSnapshot) {
    const usersIds = Object.keys(snapshot.get('users'));
    const users = await UsersService.getByIds(usersIds);

    return snapshot.ref.update({
      usersData: users.map(user => UsersService.getPublicData(user)),
      updatedAt: new Date()
    });
  }

  /**
   * Get organization reference by id
   */
  static async organizationRef(id: string) {
    return OrganizationsService.collection.doc(id);
  }

  /**
   * TODO docs
   * @param user DocumentSnapshot
   * @param organization DocumentSnapshot
   * @param role UserRole
   */
  static async invite(organization: FirebaseFirestore.DocumentSnapshot,
                      user: FirebaseFirestore.DocumentSnapshot,
                      role: UserRole) {
    return admin.firestore().collection('notifications').add({
      type: NotificationType.Invitation,
      to: user.ref,
      organization: organization.ref,
      organizationData: OrganizationsService.getPublicData(organization),
      user: user.ref,
      role: role,
      userData: UsersService.getPublicData(user),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }


}
