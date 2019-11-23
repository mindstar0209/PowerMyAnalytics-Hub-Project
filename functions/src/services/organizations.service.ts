import {admin} from '../../firebase';
import {generateOrganizationByUser, pluckUsersData} from './oragnization.service.utils';
import {UsersService} from './users.service';
import {subscriptionService} from './subscriptions/zoho.service';

export class OrganizationsService {

  /**
   * Create a new organization on behalf `user`
   * @param user
   */
  static async createForUser(user: admin.auth.UserRecord) {
    const billing = await subscriptionService.createForUser(user);
    return admin.firestore().collection('organizations').add({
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

    return snapshot.ref.update({
      usersData: pluckUsersData(await UsersService.getByIds(usersIds)),
      updatedAt: new Date()
    });
  }

}
