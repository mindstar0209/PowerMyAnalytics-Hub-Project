import {pick} from 'lodash';
import {PublicUserData, UserDocument} from '../../../shared/types/user';
import {v4 as uuid} from 'uuid';
import {EntityNotFoundError} from '../utils/errors/errors';
import {admin} from '../firebase';

export class UsersService {
  static collection = admin.firestore().collection('users');

  /**
   * Get user reference by id
   */
  static userRef(id: string) {
    return UsersService.collection.doc(id);
  }

  /**
   * Get users by ids
   * @param ids
   */
  static getByIds(ids: string[]): Promise<admin.firestore.DocumentSnapshot[]> {
    return Promise.all(
      ids.map(id => UsersService.userRef(id).get())
    );
  }

  /**
   * TODO docs
   */
  static async getByEmail(email: string) {
    const query = await admin.firestore()
      .collection('users')
      .where('email', '==', email)
      .limit(1)
      .get();


    if (query.docs.length === 0) {
      throw new EntityNotFoundError('user');
    }

    return query.docs[0];
  }

  static getPublicData(snapshot: admin.firestore.DocumentSnapshot) {
    return pick(snapshot.data(), ['displayName', 'email', 'photoURL']) as PublicUserData;
  }

  static addOrganizationAccess(uid: string, organizationRef: FirebaseFirestore.DocumentReference) {
    return UsersService.userRef(uid).update({
      organizations: admin.firestore.FieldValue.arrayUnion(organizationRef)
    });
  }

  static removeOrganizationAccess(uid: string, organizationRef: FirebaseFirestore.DocumentReference) {
    return UsersService.userRef(uid).update({
      organizations: admin.firestore.FieldValue.arrayRemove(organizationRef)
    });
  }

  /**
   * Create a new user document based on a `UserRecord`
   * @param user
   * @param additionalProps
   */
  static create(user: admin.auth.UserRecord, additionalProps: any) {
    return UsersService.userRef(user.uid).set({
      displayName: user.displayName,
      photoURL: user.photoURL,
      email: user.email,
      apiToken: uuid(),
      createdAt: new Date(),
      updatedAt: new Date(),
      ...additionalProps
    });
  }

  static async isSettingEnabled(userId: string, settingPath: string): Promise<boolean> {
    // User settings are true by default
    let isEnabled = true;

    const users = await UsersService.getByIds([userId]);
    if (users.length > 0) {
      const user = users[0].data() as UserDocument;

      if (user.settings) {
        // Traverse setting path. E.G. 'notifications.email.billing'
        let settingTraverse = user.settings;
        let settingFound = true;

        for (const path of settingPath.split('.')) {
          settingTraverse = settingTraverse[path];

          if (settingTraverse === undefined) {
            settingFound = false;
            break;
          }
        }

        if (settingFound) {
          isEnabled = Boolean(settingTraverse);
        }
      }
    }

    return isEnabled;
  }
}
