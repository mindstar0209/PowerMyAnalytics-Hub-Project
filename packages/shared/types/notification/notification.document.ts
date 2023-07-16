import {
  AccountTokenExpiredNotification,
  LookerStudioTemplateErrorNotification,
  SqlConnectionInvalidNotification,
  InvitationNotification,
  RemovalNotification,
  GenericNotification,
} from './notification.interface';
import {BaseDocument} from '../base';
import {UserRole} from '../user';
import {AdminDocumentReference} from '../document-reference';
import {LookerStudioTemplateErrorNotificationDocument} from '../../lib/types/notification';

export type NotificationDocument =
  | LookerStudioTemplateErrorNotificationDocument
  | AccountTokenExpiredNotificationDocument
  | SqlConnectionInvalidNotificationDocument
  | GenericNotificationDocument
  | InvitationNotificationDocument
  | RemovalNotificationDocument;

export interface DataStudioTemplateErrorNotificationDocument
  extends BaseDocument,
    LookerStudioTemplateErrorNotification {}

export interface AccountTokenExpiredNotificationDocument extends BaseDocument, AccountTokenExpiredNotification {}

export interface SqlConnectionInvalidNotificationDocument extends BaseDocument, SqlConnectionInvalidNotification {}

export interface GenericNotificationDocument extends BaseDocument, GenericNotification {}

export interface InvitationNotificationDocument extends BaseDocument, InvitationNotification {
  user: AdminDocumentReference;
  role: UserRole;
  organization: AdminDocumentReference;
}

export interface RemovalNotificationDocument extends BaseDocument, RemovalNotification {
  user: AdminDocumentReference;
  organization: AdminDocumentReference;
}
