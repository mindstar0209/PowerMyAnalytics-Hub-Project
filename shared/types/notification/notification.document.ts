import * as firebase from 'firebase/app';
import {DataStudioTemplateErrorNotification, InvitationNotification, RemovalNotification} from './notification.interface';
import {BaseDocument} from '../base';
import {UserRole} from '../user';


export type NotificationDocument = InvitationNotificationDocument | RemovalNotificationDocument |
  DataStudioTemplateErrorNotificationDocument;

export interface DataStudioTemplateErrorNotificationDocument extends BaseDocument, DataStudioTemplateErrorNotification {
}

export interface InvitationNotificationDocument extends BaseDocument, InvitationNotification {
  user: firebase.firestore.DocumentReference;
  role: UserRole;
  organization: firebase.firestore.DocumentReference;
}

export interface RemovalNotificationDocument extends BaseDocument, RemovalNotification {
  user: firebase.firestore.DocumentReference;
  organization: firebase.firestore.DocumentReference;
}
