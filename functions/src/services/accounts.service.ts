import {admin} from '../../firebase';
import {Account} from '../connectors/base/base.oauth';
import * as firebase from 'firebase';
import {OrganizationsService} from './organizations.service';

export class AccountsService {

  private static collection = admin.firestore().collection('accounts');

  /**
   * Update an account by its id
   */
  static async update(id: string, account: Account): Promise<any>{
    return AccountsService.collection.doc(id).set(account, {merge: true});
  }

  /**
   * Add organization to be able to access account
   */
  static async addOrganization(id: string, organizationId: string): Promise<any>{
    const organizationRef = OrganizationsService.organizationRef(organizationId);
    // TODO check if first time also needs to set `organizations` to be `[]`

    return AccountsService.collection.doc(id).update({
      organizations: firebase.firestore.FieldValue.arrayUnion(organizationRef)
    });
  }
}
