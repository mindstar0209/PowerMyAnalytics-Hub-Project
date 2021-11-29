import {Token} from 'simple-oauth2';
import {admin} from '@pma-functions/core/lib/src/firebase';
import {ProviderAccount} from '@pma/shared/lib/types/account';
import {Dictionary} from '@pma/shared/lib/interfaces/dictionary.interface';

export {Token};

export interface ProviderAccountDocument extends ProviderAccount {
  token: Token;
  organizations?: admin.firestore.DocumentReference[];
  usage?: Dictionary<Dictionary<string>>
}
