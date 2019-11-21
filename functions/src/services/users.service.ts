import { admin } from '../../firebase';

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
      createdAt: new Date(),
      updatedAt: new Date(),
    })
  }

}
