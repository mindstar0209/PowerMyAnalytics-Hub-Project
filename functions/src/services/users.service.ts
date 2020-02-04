import {pick} from 'lodash';
import {admin} from '../../firebase';
import {PublicUserData} from '../../../shared/types/user';
import * as uuid from 'uuid/v4';
import {NotFoundError} from '../utils/errors/errors';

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
    )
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
      throw new NotFoundError('Couldn\'t find user with email ' + email);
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
      ...additionalProps,
      displayName: user.displayName,
      photoURL: user.photoURL,
      email: user.email,
      apiToken: uuid(),
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

}
