import {ProviderAccount} from '@pma/shared/types/account';
import * as oauth2 from 'simple-oauth2';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DocumentReference} from '@firebase/firestore-types';

export interface ProviderAccountDocument extends ProviderAccount {
  token: oauth2.Token;
  organizations?: DocumentReference[];
  usage?: Dictionary<Dictionary<string>>;
}
