import * as firebase from 'firebase/app';
import { BaseDocument } from './base.document';

export interface InvitationNotificationDocument extends NotificationDocument {
  type: 'invitation';
  user: firebase.firestore.DocumentReference;
  organization: firebase.firestore.DocumentReference;
  organizationDismiss?: boolean | undefined;
}

export interface RemovalNotificationDocument extends NotificationDocument {
  type: 'removal';
  user: firebase.firestore.DocumentReference;
  organization: firebase.firestore.DocumentReference;
  userDismiss?: boolean | undefined;
}

export interface NotificationDocument extends BaseDocument {
  to: firebase.firestore.DocumentReference;
  status: undefined | boolean;
}
