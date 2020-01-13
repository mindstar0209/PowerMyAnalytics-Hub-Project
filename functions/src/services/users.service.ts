import {pick} from 'lodash';
import {admin} from '../../firebase';
import {PublicUserData} from '../../../shared/types/user';
import * as uuid from 'uuid/v4';
import {NotFoundError} from '../utils/errors/errors';

export class UsersService {

  /**
   * Get users by ids
   * @param ids
   */
  static getByIds(ids: string[]): Promise<admin.firestore.DocumentSnapshot[]> {
    return Promise.all(
      ids.map(id => admin.firestore().collection('users').doc(id).get())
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

  /**
   * Create a new user document based on a `UserRecord`
   * @param user
   * @param additionalProps
   */
  static create(user: admin.auth.UserRecord, additionalProps: any) {
    return admin.firestore().collection('users').doc(user.uid).set({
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
