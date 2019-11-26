import { NotificationModel, NotificationAction } from '../../../../../shared/types/notification';

export class StreamNotifications {
  static readonly type = '[Notifications] Stream';
}

export class PatchStreamedNotifications {
  static readonly type = '[Notifications] Patch Synced Data';
  constructor(public notifications: NotificationModel[]) {}
}

export class MarkNotificationAsRead {
  static readonly type = '[Notifications] Mark as Read';
  constructor(public notification: NotificationModel) {}
}

export class PatchNotificationStatus {
  static readonly type = '[Notifications] Patch Status';
  constructor(public notification: NotificationModel, public action: NotificationAction) {}
}
