import {AccountTokenExpiredNotification, DataStudioTemplateErrorNotification, InvitationNotification, NotificationAction, RemovalNotification} from './notification.interface';
import {BaseModel} from '../base';

export type NotificationModel =
  InvitationNotificationModel
  | RemovalNotificationModel
  | DataStudioTemplateErrorNotificationModel
  | AccountTokenExpiredNotificationModel;

export interface InvitationNotificationModel extends BaseNotificationModel, InvitationNotification {
}

export interface RemovalNotificationModel extends BaseNotificationModel, RemovalNotification {
}

export interface DataStudioTemplateErrorNotificationModel extends BaseNotificationModel, DataStudioTemplateErrorNotification {
}

export interface AccountTokenExpiredNotificationModel extends BaseNotificationModel, AccountTokenExpiredNotification {
}

export interface BaseNotificationModel extends BaseModel {
  id: string;
  actions: Array<{ value: NotificationAction, primary?: boolean }>;
}
