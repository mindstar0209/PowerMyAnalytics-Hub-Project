import {
  LookerStudioTemplateErrorNotification,
  AccountTokenExpiredNotification,
  SqlConnectionInvalidNotification,
  InvitationNotification,
  RemovalNotification,
  GenericNotification,
  NotificationAction,
} from './notification.interface';
import {BaseModel} from '../base';

export type NotificationModel =
  | GenericNotificationModel
  | InvitationNotificationModel
  | RemovalNotificationModel
  | LookerStudioTemplateErrorNotificationModel
  | AccountTokenExpiredNotificationModel
  | SqlConnectionInvalidNotificationModel;

export interface GenericNotificationModel extends BaseNotificationModel, GenericNotification {}

export interface InvitationNotificationModel extends BaseNotificationModel, InvitationNotification {}

export interface RemovalNotificationModel extends BaseNotificationModel, RemovalNotification {}

export interface LookerStudioTemplateErrorNotificationModel
  extends BaseNotificationModel,
    LookerStudioTemplateErrorNotification {}

export interface AccountTokenExpiredNotificationModel extends BaseNotificationModel, AccountTokenExpiredNotification {}

export interface SqlConnectionInvalidNotificationModel
  extends BaseNotificationModel,
    SqlConnectionInvalidNotification {}

export interface NotificationActionCustom {
  type: 'route' | 'url';
  label: string;
  url?: string;
  route?: Array<string>;
}

export type NotificationIcon = 'success' | 'warning' | 'error' | 'membership' | 'announcement';

export interface BaseNotificationModel extends BaseModel {
  id: string;
  actions: Array<{value: NotificationAction; primary?: boolean; actionCustom?: NotificationActionCustom}>;
  icon?: NotificationIcon;
}
