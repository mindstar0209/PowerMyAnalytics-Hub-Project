import {admin} from '../../firebase';
import {OrganizationsService} from './organizations/organizations.service';
import {Token} from 'simple-oauth2';

export class AccountsService {

  private static collection = admin.firestore().collection('accounts');

  /**
   * Get account reference by id
   */
  static accountRef(id: string) {
    return AccountsService.collection.doc(id);
  }

  /**
   * Update an account by its id
   */
  static async update(id: string, account: any): Promise<any> {
    return AccountsService.accountRef(id).set(account, {merge: true});
  }

  /**
   * Update an account's token by its id
   */
  static async setToken(id: string, token: Token): Promise<any> {
    return AccountsService.update(id, {token});
  }

  /**
   * Add organization to be able to access account
   */
  static async addOrganization(id: string, organizationId: string): Promise<any> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);

    return AccountsService.update(id, {
      organizations: admin.firestore.FieldValue.arrayUnion(organizationRef)
    });
  }

  /**
   * Remove organization from accounts
   */
  static async removeOrganization(id: string, organizationId: string): Promise<any> {
    const accountDoc = AccountsService.collection.doc(id);

    const organizations = (await accountDoc.get()).get('organizations') as admin.firestore.DocumentReference[];

    return AccountsService.update(id, {
      organizations: organizations.filter(org => org.id !== organizationId)
    });
  }
}
