import {CollectionService} from '../collection/collection.service';
import {ProviderAccountClientDocument} from '@pma/shared/lib/types/account';

export class AccountsService extends CollectionService<ProviderAccountClientDocument> {
  constructor() {
    super('accounts');
  }
}
