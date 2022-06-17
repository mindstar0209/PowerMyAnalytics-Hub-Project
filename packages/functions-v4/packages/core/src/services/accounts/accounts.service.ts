import {CollectionService} from '../collection/collection.service';
import {ProviderAccount, ProviderAccountClientDocument} from '@pma/shared/lib/types/account';

export class AccountsService extends CollectionService<ProviderAccountClientDocument> {
  constructor() {
    super('accounts');
  }

  id(account: ProviderAccount) {
    return account.type + '-' + String(account.id);
  }
}
