import { Component } from '@angular/core';
import { Select, Store } from '@ngxs/store';
import { MarkNotificationsAsRead, PatchNotificationStatus } from '@store/notifications/notifications.actions';
import { NotificationsState, NotificationsStateModel } from '@store/notifications/notifications.state';
import { Observable } from 'rxjs';
import { NotificationAction, NotificationModel } from '../../../../../shared/types/notification';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss']
})
export class NotificationsComponent {

  @Select(NotificationsState.countUnread) unreadCount$: Observable<number>;
  @Select(state => state.notifications) notificationsState$: Observable<NotificationsStateModel>;

  constructor(private store: Store) {
    //
  }

  dispatch(notification: NotificationModel, action: NotificationAction) {
    this.store.dispatch(new PatchNotificationStatus(notification, action));
  }

  markAllAsRead() {
    this.store.dispatch(MarkNotificationsAsRead);
  }

}
