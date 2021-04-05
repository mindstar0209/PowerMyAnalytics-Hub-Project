import {admin} from '../firebase';
import {OrganizationsService} from './organizations/organizations.service';
import {Token} from 'simple-oauth2';
import {LogsService} from './logs/logs.service';
import {ProviderAccount} from '../../../shared/types/account';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';

export class AccountsService {

  static collection = admin.firestore().collection('accounts');

  /**
   * Get account reference by id
   */
  static accountRef(id: string) {
    return AccountsService.collection.doc(id);
  }

  /**
   * Update or create an account by its id
   */
  static async updateOrCreate(id: string, account: any): Promise<any> {
    const accountRef = AccountsService.accountRef(id);
    const accountDoc = await accountRef.get();
    if (accountDoc && accountDoc.exists) {
      return accountRef.update(account);
    }
    return accountRef.set(account, {merge: true});
  }

  /**
   * Update an account by its id
   */
  static async update(id: string, account: any): Promise<any> {
    return AccountsService.accountRef(id).update(account);
  }

  /**
   * Update usage for account and usage key
   */
  static async updateUsage(id: string, type: string, usageKeys: string[], usageNames: (string | null)[], date: string): Promise<any> {
    const updateObj: Dictionary<string> = {};
    usageKeys.forEach((k, i) => {
      updateObj[`usage.${type}.${k}`] = date;
    });

    const ref = AccountsService.accountRef(id);

    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'account.usageUpdated', {usageKeys, usageNames, date})
    ]);
  }

  /**
   * Set all usage
   */
  static async setUsage(id: string, usage: any): Promise<any> {
    return this.update(id, {usage});
  }

  /**
   * Create an account by its id
   */
  static async create(id: string, account: any): Promise<any> {
    const accountRef = AccountsService.accountRef(id);

    return Promise.all([
      AccountsService.updateOrCreate(id, account),
      LogsService.log(accountRef, 'account.accountConnected')
    ]);
  }

  /**
   * Update an account's token by its id
   */
  static async setToken(id: string, token: Token): Promise<any[]> {
    const accountRef = AccountsService.accountRef(id);

    return Promise.all([
      accountRef.update({token}),
      LogsService.log(accountRef, 'account.tokenRefreshed')
    ]);
  }

  /**
   * Add organization to be able to access account
   */
  static async addOrganization(id: string, organizationId: string): Promise<any[]> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);
    const accountRef = AccountsService.accountRef(id);

    return Promise.all([
      accountRef.update({organizations: admin.firestore.FieldValue.arrayUnion(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationAdded')
    ]);
  }

  /**
   * Remove organization from accounts
   */
  static async removeOrganization(id: string, organizationId: string): Promise<any> {
    const organizationRef = OrganizationsService.organizationRef(organizationId);
    const accountRef = AccountsService.accountRef(id);

    return Promise.all([
      accountRef.update({organizations: admin.firestore.FieldValue.arrayRemove(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationRemoved')
    ]);
  }

  /**
   * List all accounts of a specific provider
   */
  static async listByProvider(type: string): Promise<ProviderAccount[]> {
    const accountsSnapshot = await AccountsService.collection.where('type', '==', type).get();

    if (accountsSnapshot.empty) {
      return [];
    }

    return accountsSnapshot.docs.map(doc => doc.data()) as ProviderAccount[];
  }

  /**
   * delete Account
   */
  static async deleteAccount(accountId: string): Promise<void> {
    await AccountsService.accountRef(accountId).delete();
  }
}
