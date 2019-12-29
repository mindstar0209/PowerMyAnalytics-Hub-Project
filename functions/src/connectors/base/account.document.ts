import {ProviderAccount} from '../../../../shared/types/account';
import {admin} from '../../../firebase';
import * as oauth2 from 'simple-oauth2';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';

export interface ProviderAccountDocument extends ProviderAccount {
  token: oauth2.Token;
  organizations?: admin.firestore.DocumentReference[];
  usage?: Dictionary<Dictionary<string>>
}
