import {DataStudioTemplateErrorNotification, InvitationNotification, RemovalNotification} from './notification.interface';
import {BaseDocument} from '../base';
import {UserRole} from '../user';
import {AdminDocumentReference} from '../document-reference';


export type NotificationDocument = InvitationNotificationDocument | RemovalNotificationDocument |
  DataStudioTemplateErrorNotificationDocument;

export interface DataStudioTemplateErrorNotificationDocument extends BaseDocument, DataStudioTemplateErrorNotification {
}

export interface InvitationNotificationDocument extends BaseDocument, InvitationNotification {
  user: AdminDocumentReference;
  role: UserRole;
  organization: AdminDocumentReference;
}

export interface RemovalNotificationDocument extends BaseDocument, RemovalNotification {
  user: AdminDocumentReference;
  organization: AdminDocumentReference;
}
