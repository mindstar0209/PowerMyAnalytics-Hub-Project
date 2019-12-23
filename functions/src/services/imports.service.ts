import {admin} from '../../firebase';

export class ImportsService {

  private static collection = admin.firestore().collection('gaImports');

  /**
   * Get account reference by id
   */
  static accountRef(id: string) {
    return ImportsService.collection.doc(id);
  }

  /**
   * Update an account by its id
   */
  static async update(id: string, account: any): Promise<any> {
    return ImportsService.accountRef(id).update(account);
  }
}
