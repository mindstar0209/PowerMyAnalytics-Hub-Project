import * as firebase from 'firebase/app';
import { InvitationNotification, RemovalNotification } from './notification.interface';
import { UserRole } from '../user/user.interface';
import { BaseDocument } from '../base/base.document';

export type NotificationDocument = InvitationNotificationDocument | RemovalNotificationDocument;

export interface InvitationNotificationDocument extends BaseDocument, InvitationNotification {
  user: firebase.firestore.DocumentReference;
  role: UserRole;
  organization: firebase.firestore.DocumentReference;
}

export interface RemovalNotificationDocument extends BaseDocument, RemovalNotification {
  user: firebase.firestore.DocumentReference;
  organization: firebase.firestore.DocumentReference;
}
