import {admin} from '../../firebase';
import {OrganizationsService} from './organizations/organizations.service';

export class AccountsService {

  private static collection = admin.firestore().collection('accounts');

  /**
   * Update an account by its id
   */
  static async update(id: string, account: any): Promise<any> {
    return AccountsService.collection.doc(id).set(account, {merge: true});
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
