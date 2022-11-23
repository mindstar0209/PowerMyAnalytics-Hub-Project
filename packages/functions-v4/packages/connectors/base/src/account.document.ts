import {Token} from 'simple-oauth2';
import {ProviderAccount} from '@pma/shared/types/account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DocumentReference} from '@firebase/firestore-types';

export {Token};

export interface ProviderAccountDocument extends ProviderAccount {
  token: Token;
  organizations?: DocumentReference[];
  usage?: Dictionary<Dictionary<string>>;
}
