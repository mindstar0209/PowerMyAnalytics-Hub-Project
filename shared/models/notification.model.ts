import { InvitationNotification, RemovalNotification } from '../interfaces/notification.interface';
import { BaseModel } from './base.model';

export type NotificationModel = InvitationNotificationModel | RemovalNotificationModel;

export interface InvitationNotificationModel extends BaseNotificationModel, InvitationNotification {
  //
}

export interface RemovalNotificationModel extends BaseNotificationModel, RemovalNotification {
  //
}

export interface BaseNotificationModel extends BaseModel {
  id: string;
  actions: Array<{ value: NotificationAction, primary?: boolean }>
}
