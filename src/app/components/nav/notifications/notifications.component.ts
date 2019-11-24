import { Component } from '@angular/core';
import { Select, Store } from '@ngxs/store';
import { Notifications } from '@store/notifications/notifications.actions';
import { NotificationsStateModel } from '@store/notifications/notifications.state';
import { Observable } from 'rxjs';
import { NotificationAction } from '../../../../../shared/interfaces/notification.interface';
import { NotificationModel } from '../../../../../shared/models/notification.model';

@Component({
  selector: 'app-notifications',
  templateUrl: './notifications.component.html',
  styleUrls: ['./notifications.component.scss']
})
export class NotificationsComponent {

  @Select(state => state.notifications) notificationsState$: Observable<NotificationsStateModel>;

  constructor(private store: Store) {
    //
  }

  dispatch(notification: NotificationModel, action: NotificationAction) {
    this.store.dispatch(new Notifications.PatchStatus(notification, action));
  }

}
