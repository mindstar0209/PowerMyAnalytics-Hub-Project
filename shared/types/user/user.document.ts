import * as firebase from 'firebase/app';
import { BaseDocument } from '../base';

export interface UserDocument extends BaseDocument {
  displayName: string;
  email: string;
  photoURL: string;
  apiToken: string;
  organizations: Array<firebase.firestore.DocumentReference>;
}
