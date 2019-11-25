import { Component } from '@angular/core';
import { Select, Store } from '@ngxs/store';
import { PatchNotificationStatus } from '@store/notifications/notifications.actions';
import { NotificationsState, NotificationsStateModel } from '@store/notifications/notifications.state';
import { OrganizationsState } from '@store/organizations/organizations.state';
import { Observable } from 'rxjs';
import { NotificationAction } from '../../../../../shared/interfaces/notification.interface';
import { NotificationModel } from '../../../../../shared/models/notification.model';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss']
})
export class NotificationsComponent {

  @Select(NotificationsState.count) notificationsCount$: Observable<number>;
  @Select(state => state.notifications) notificationsState$: Observable<NotificationsStateModel>;

  constructor(private store: Store) {
    //
  }

  dispatch(notification: NotificationModel, action: NotificationAction) {
    this.store.dispatch(new PatchNotificationStatus(notification, action));
  }

}
