import {DataStudioTemplateErrorNotification, InvitationNotification, RemovalNotification} from './notification.interface';
import {BaseModel} from '../base';

export type NotificationModel =
  InvitationNotificationModel
  | RemovalNotificationModel
  | DataStudioTemplateErrorNotificationModel;

export interface InvitationNotificationModel extends BaseNotificationModel, InvitationNotification {
}

export interface RemovalNotificationModel extends BaseNotificationModel, RemovalNotification {
}

export interface DataStudioTemplateErrorNotificationModel extends BaseNotificationModel, DataStudioTemplateErrorNotification {
}

export interface BaseNotificationModel extends BaseModel {
  id: string;
  actions: Array<{ value: NotificationAction, primary?: boolean }>;
}
