import {admin} from '../firebase';
import {OrganizationsService} from './organizations/organizations.service';
import {Token} from 'simple-oauth2';
import {LogsService} from './logs/logs.service';
import {ProviderAccount} from '../../../shared/types/account';
import {Dictionary} from '../../../shared/interfaces/dictionary.interface';
import {ProviderAccountDocument} from '../connectors/base/account.document';

export class AccountsService {
  collection = admin.firestore().collection('accounts');

  private organizationsService!: OrganizationsService;

  init(organizationsService: OrganizationsService) {
    this.organizationsService = organizationsService;
  }

  id(account: ProviderAccount) {
    return account.type + '-' + String(account.id);
  }

  /**
   * Get account reference by id
   */
  accountRef(id: string) {
    return this.collection.doc(id);
  }

  /**
   * Update or create an account by its id
   */
  async updateOrCreate(id: string, account: any): Promise<any> {
    const accountRef = this.accountRef(id);
    const accountDoc = await accountRef.get();
    if (accountDoc && accountDoc.exists) {
      return accountRef.update(account);
    }
    return accountRef.set(account, {merge: true});
  }

  /**
   * Update an account by its id
   */
  async update(id: string, account: any): Promise<any> {
    return this.accountRef(id).update(account);
  }

  /**
   * Update usage for account and usage key
   */
  async updateUsage(
    id: string,
    type: string,
    usageKeys: string[],
    usageNames: (string | null)[],
    date: string
  ): Promise<any> {
    const updateObj: Dictionary<string> = {};
    usageKeys.forEach((k, i) => {
      updateObj[`usage.${type}.${k}`] = date;
    });

    const ref = this.accountRef(id);

    return Promise.all([
      this.update(id, updateObj),
      LogsService.log(ref, 'account.usageUpdated', {usageKeys, usageNames, date}),
    ]);
  }

  /**
   * Set all usage
   */
  async setUsage(id: string, usage: any): Promise<any> {
    return this.update(id, {usage});
  }

  /**
   * Create an account by its id
   */
  async create(id: string, account: any): Promise<any> {
    const accountRef = this.accountRef(id);

    return Promise.all([this.updateOrCreate(id, account), LogsService.log(accountRef, 'account.accountConnected')]);
  }

  /**
   * Update an account's token by its id
   */
  async setToken(id: string, token: Token): Promise<any[]> {
    const accountRef = this.accountRef(id);

    return Promise.all([accountRef.update({token}), LogsService.log(accountRef, 'account.tokenRefreshed')]);
  }

  /**
   * Add organization to be able to access account
   */
  async addOrganization(id: string, organizationId: string): Promise<any[]> {
    const organizationRef = this.organizationsService.organizationRef(organizationId);
    const accountRef = this.accountRef(id);

    return Promise.all([
      accountRef.update({organizations: admin.firestore.FieldValue.arrayUnion(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationAdded'),
    ]);
  }

  /**
   * Remove organization from accounts
   */
  async removeOrganization(id: string, organizationId: string): Promise<any> {
    const organizationRef = this.organizationsService.organizationRef(organizationId);
    const accountRef = this.accountRef(id);

    return Promise.all([
      accountRef.update({organizations: admin.firestore.FieldValue.arrayRemove(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationRemoved'),
    ]);
  }

  /**
   * List the account organizations
   */
  async listAccountOrganizations(id: string): Promise<any[]> {
    const accountRef = this.accountRef(id);
    const accountSnapshot = await accountRef.get();
    if (!accountSnapshot.exists) {
      throw new Error('Account not Found - ' + id);
    }
    const account: any = accountSnapshot.data();

    if (!account.organizations.length) {
      throw new Error("Account doesn't matched to an organization");
    }

    return account.organizations;
  }

  /**
   * List all accounts of a specific provider
   */
  async listByProvider(type: string): Promise<ProviderAccount[]> {
    const accountsSnapshot = await this.collection.where('type', '==', type).get();

    if (accountsSnapshot.empty) {
      return [];
    }

    return accountsSnapshot.docs.map(doc => doc.data()) as ProviderAccount[];
  }

  async listActiveByProvider(type: string, organizations: Set<string>): Promise<ProviderAccountDocument[]> {
    let accounts: ProviderAccountDocument[] = (await this.listByProvider(type)) as ProviderAccountDocument[];
    console.log('total accounts', accounts.length);

    // Filter out accounts that have no usage
    accounts = accounts.filter(a => a.usage && Object.keys(a.usage).length > 0);

    // Filter out accounts not belonging to any active organization
    accounts = accounts.filter(
      a =>
        a.organizations &&
        a.organizations.length > 0 &&
        a.organizations.map(org => org.id).some(id => organizations.has(id))
    );

    console.log('active accounts', accounts.length);

    return accounts;
  }

  /**
   * delete Account
   */
  async deleteAccount(accountId: string): Promise<void> {
    await this.accountRef(accountId).delete();
  }

  async removeAccountWithConnections(account: ProviderAccountDocument, type: string): Promise<void> {
    const accountId = `${type}-${account.id}`;
    console.log('remove account ' + accountId);

    const organizations = account.organizations || [];
    for (const org of organizations) {
      // remove organization's connections
      console.log(`remove connections from organization organizations/${org.id}`);
      await org.update(`connections.${accountId}`, admin.firestore.FieldValue.delete());
    }

    await this.deleteAccount(accountId); // delete account
  }
}
