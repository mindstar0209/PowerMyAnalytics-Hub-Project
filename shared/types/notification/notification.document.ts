import {DataStudioTemplateErrorNotification, InvitationNotification, RemovalNotification} from './notification.interface';
import {BaseDocument} from '../base';
import {UserRole} from '../user';
import * as admin from 'firebase-admin';


export type NotificationDocument = InvitationNotificationDocument | RemovalNotificationDocument |
  DataStudioTemplateErrorNotificationDocument;

export interface DataStudioTemplateErrorNotificationDocument extends BaseDocument, DataStudioTemplateErrorNotification {
}

export interface InvitationNotificationDocument extends BaseDocument, InvitationNotification {
  user: admin.firestore.DocumentReference;
  role: UserRole;
  organization: admin.firestore.DocumentReference;
}

export interface RemovalNotificationDocument extends BaseDocument, RemovalNotification {
  user: admin.firestore.DocumentReference;
  organization: admin.firestore.DocumentReference;
}
