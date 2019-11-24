import { admin } from '../../firebase';
import { generateOrganizationByUser } from './oragnization.service.utils';
import { subscriptionService } from './subscriptions/zoho.service';
import { UsersService } from './users.service';
import { pick } from 'lodash';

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
   * @param user
   * @param organization
   */
  static async invite(user: FirebaseFirestore.QueryDocumentSnapshot, organization: FirebaseFirestore.DocumentSnapshot) {
    return admin.firestore().collection('notifications').add({
      organization: organization.ref,
      organizationData: OrganizationsService.getPublicData(organization),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }


}
