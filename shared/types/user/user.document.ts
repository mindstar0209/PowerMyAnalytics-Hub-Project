import * as admin from 'firebase-admin';
import {BaseDocument} from '../base';

export interface UserDocument extends BaseDocument {
  displayName: string;
  email: string;
  photoURL: string;
  apiToken: string;
  isAdmin?: boolean;
  organizations: Array<admin.firestore.DocumentReference>;
}
