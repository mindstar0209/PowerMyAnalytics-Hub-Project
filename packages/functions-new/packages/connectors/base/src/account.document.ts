import {Token} from 'simple-oauth2';
import {admin} from '@pma-functions/core/src/firebase';
import {ProviderAccount} from '../../../../../shared/types/account';
import {Dictionary} from '../../../../../shared/interfaces/dictionary.interface';

export {Token};

export interface ProviderAccountDocument extends ProviderAccount {
  token: Token;
  organizations?: admin.firestore.DocumentReference[];
  usage?: Dictionary<Dictionary<string>>
}
