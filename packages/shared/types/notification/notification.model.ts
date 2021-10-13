import {SqlConnectionInvalidNotification, AccountTokenExpiredNotification, DataStudioTemplateErrorNotification, InvitationNotification, NotificationAction, RemovalNotification, GenericNotification, AnnouncementNotification} from './notification.interface';
import {BaseModel} from '../base';

export type NotificationModel =
  GenericNotificationModel
  | AnnouncementNotificationModel
  | InvitationNotificationModel
  | RemovalNotificationModel
  | DataStudioTemplateErrorNotificationModel
  | AccountTokenExpiredNotificationModel
  | SqlConnectionInvalidNotificationModel;

export interface GenericNotificationModel extends BaseNotificationModel, GenericNotification {
}

export interface AnnouncementNotificationModel extends BaseNotificationModel, AnnouncementNotification {
}
  
export interface InvitationNotificationModel extends BaseNotificationModel, InvitationNotification {
}

export interface RemovalNotificationModel extends BaseNotificationModel, RemovalNotification {
}

export interface DataStudioTemplateErrorNotificationModel extends BaseNotificationModel, DataStudioTemplateErrorNotification {
}

export interface AccountTokenExpiredNotificationModel extends BaseNotificationModel, AccountTokenExpiredNotification {
}

export interface SqlConnectionInvalidNotificationModel extends BaseNotificationModel, SqlConnectionInvalidNotification {
}

export interface BaseNotificationModel extends BaseModel {
  id: string;
  actions: Array<{ value: NotificationAction, primary?: boolean }>;
}
