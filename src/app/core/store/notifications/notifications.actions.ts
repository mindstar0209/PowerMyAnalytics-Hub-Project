import { NotificationModel } from '../../../../../shared/models/notification.model';
import { NotificationAction } from '../../../../../shared/interfaces/notification.interface';

export namespace Notifications {

  export class Stream {
    static readonly type = '[Notifications] Stream';
  }

  export class PatchStreamed {
    static readonly type = '[Notifications] Patch Synced Data';
    constructor(public notifications: NotificationModel[]) {}
  }

  export class MarkAsRead {
    static readonly type = '[Notifications] Mark as Read';
    constructor(public notification: NotificationModel) {}
  }

  export class PatchStatus {
    static readonly type = '[Notifications] Patch Status';
    constructor(public notification: NotificationModel, public action: NotificationAction) {}
  }

}
