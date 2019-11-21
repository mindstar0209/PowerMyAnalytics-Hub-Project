import { admin } from '../../firebase';
import { generateOrganizationByUser, pluckUsersData } from './oragnization.service.utils';
import { UsersService } from './users.service';

export class OrganizationsService {

  /**
   * Create a new organization on behalf `user`
   * @param user
   */
  static createForUser(user: admin.auth.UserRecord) {
    return admin.firestore().collection('organizations').add(generateOrganizationByUser(user));
  }

  /**
   * Refresh organization's "cached" users data
   * @param snapshot
   */
  static async patchUsersData(snapshot: admin.firestore.DocumentSnapshot) {
    const usersIds = Object.keys(snapshot.get('users'));

    return snapshot.ref.update({
      usersData: pluckUsersData(await UsersService.getByIds(usersIds))
    });
  }

}
