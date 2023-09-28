import {ProviderAccountDocument} from '@pma-functions/connectors-base/src/account.document';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export interface TaboolaAccount extends ProviderAccountDocument {
  accounts?: Dictionary<string>;
}
