import {CollectionService} from '../collection/collection.service';
import {ProviderAccount, ProviderAccountClientDocument} from '@pma/shared/lib/types/account';
import {arrayUnion} from 'firebase/firestore';
import {LogsService} from '@pma-functions/logs/src/logs.service';
import {OrganizationsService} from '../organizations/organizations.service';
import {Token} from 'simple-oauth2';
import {Dictionary} from '@pma/shared/lib/interfaces/dictionary.interface';
import {toShortISO} from '@pma/shared/lib/utils/date/date';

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

  async addOrganization(id: string, organizationId: string): Promise<any[]> {
    const organizationRef = this.organizationsService.ref(organizationId);
    const accountRef = this.ref(id);

    return Promise.all([
      accountRef.update({organizations: arrayUnion(organizationRef)}),
      LogsService.log(accountRef, 'account.organizationAdded'),
    ]);
  }

  async setToken(id: string, token: Token): Promise<any[]> {
    const accountRef = this.ref(id);

    return Promise.all([accountRef.update({token}), LogsService.log(accountRef, 'account.tokenRefreshed')]);
  }

  // TODO test
  async updateUsage(id: string, type: string, obj: Dictionary<string>): Promise<any> {
    const date = toShortISO(new Date());

    const updateObj: Dictionary<string> = {};
    for (const [key, _] of Object.entries(obj)) {
      updateObj[`usage.${type}.${key}`] = date;
    }

    const ref = this.ref(id);

    return Promise.all([this.update(id, updateObj), LogsService.log(ref, 'account.usageUpdated', {obj, date})]);
  }
}
