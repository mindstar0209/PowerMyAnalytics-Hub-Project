import {ProviderAccount} from '../../../../shared/types/account';
import {admin} from '../../../firebase';
import * as oauth2 from 'simple-oauth2';

export interface ProviderAccountDocument extends ProviderAccount {
  token: oauth2.Token;
  organizations?: admin.firestore.DocumentReference[];
}
