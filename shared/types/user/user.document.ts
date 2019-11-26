import * as firebase from 'firebase/app';
import { BaseDocument } from '../base/base.document';

export interface UserDocument extends BaseDocument {
  displayName: string;
  email: string;
  photoURL: string;
  organizations: Array<firebase.firestore.DocumentReference>;
}
