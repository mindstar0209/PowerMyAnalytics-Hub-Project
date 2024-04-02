import {CollectionService} from '../collection/collection.service';
import {ProviderAccount, ProviderAccountClientDocument} from '@pma/shared/types/account';
import {arrayRemove, arrayUnion} from 'firebase/firestore';
import {LogsService} from '@pma-functions/logs/src/logs.service';
import {OrganizationsService} from '../organizations/organizations.service';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/utils/date/date';
import {organizationsService} from '../index';
import {DocumentReference} from '@firebase/firestore-types';
import {memoryLog} from '@pma/shared/utils/inspect/memory';
import {filterAsyncGenerator} from '@pma/shared/utils/generator/generator';

export class AccountsService extends CollectionService<ProviderAccountClientDocument> {
  constructor() {
    super('accounts');
  }

  private organizationsService!: OrganizationsService;

  init(organizationsService: OrganizationsService) {
    this.organizationsService = organizationsService;
  }

  id(account: ProviderAccount) {
    return account.type + '-' + String(account.id);
  }

  /**
   * Add organization to be able to access account
   */
  async addOrganization(id: string, organizationId: string): Promise<any[]> {
    const organizationRef = this.organizationsService.ref(organizationId);
    const accountRef = this.ref(id);

    return Promise.all([
      accountRef.update({organizations: arrayUnion(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationAdded'),
    ]);
  }

  /**
   * Remove organization from accounts
   */
  async removeOrganization(id: string, organizationId: string): Promise<any> {
    const organizationRef = this.organizationsService.ref(organizationId);
    const accountRef = this.ref(id);

    return Promise.all([
      accountRef.update({organizations: arrayRemove(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationRemoved'),
    ]);
  }

  /**
   * List the account organizations
   */
  async listAccountOrganizations(id: string, onlyActive = false): Promise<any[]> {
    const accountRef = this.ref(id);
    const accountSnapshot = await accountRef.get();
    if (!accountSnapshot.exists) {
      throw new Error('Account not Found - ' + id);
    }
    const account: any = accountSnapshot.data();

    if (!account.organizations.length) {
      throw new Error("Account doesn't matched to an organization");
    }

    if (onlyActive) {
      const activeOrganizationsDocs = await organizationsService.filterActive(
        account.organizations.map((org: any) => org.id)
      );
      return activeOrganizationsDocs.map((org: any) => org.ref);
    }

    return account.organizations;
  }

  async setToken(id: string, token: any): Promise<any[]> {
    const accountRef = this.ref(id);

    return Promise.all([accountRef.update({token}), LogsService.log(accountRef, 'account.tokenRefreshed')]);
  }

  async updateUsage(id: string, type: string, obj: Dictionary<string>): Promise<any> {
    const date = toShortISO(new Date());

    const updateObj: Dictionary<string> = {};
    for (const [key, _] of Object.entries(obj)) {
      updateObj[`usage.${type}.${key}`] = date;
    }

    const ref = this.ref(id);

    return Promise.all([this.update(id, updateObj), LogsService.log(ref, 'account.usageUpdated', {obj, date})]);
  }

  async listActiveAccounts(type: string) {
    // Filter out accounts not belonging to any active organization
    const activateOrganizations = new Set(await organizationsService.listActiveIds());
    memoryLog('Got active organization IDs', activateOrganizations.size);

    let accounts = this.listBy('type', '==', type);
    accounts = filterAsyncGenerator(accounts, account => !account.token.invalid);
    accounts = filterAsyncGenerator(accounts, account => {
      const organizations = account.organizations?.map((org: DocumentReference) => org.id);
      return organizations?.some((id: string) => activateOrganizations.has(id));
    });
    memoryLog('Got active accounts');

    return accounts;
  }
}
