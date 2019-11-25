import { Injectable } from '@angular/core';
import { NotificationsService } from '@core/services/notifications/notifications.service';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { NgxsOnInit } from '@ngxs/store/src/symbols';
import {
  PatchNotificationStatus,
  PatchStreamedNotifications,
  StreamNotifications
} from '@store/notifications/notifications.actions';
import { tap } from 'rxjs/operators';
import { NotificationModel } from '../../../../../shared/models/notification.model';

export interface NotificationsStateModel {
  isInitialized: boolean;
  collection: NotificationModel[];
}

const initialState: NotificationsStateModel = {
  isInitialized: false,
  collection: undefined
};

@Injectable()
@State({
  name: 'notifications',
  defaults: initialState,
})
export class NotificationsState implements NgxsOnInit {

  constructor(private service: NotificationsService) {
    //
  }

  @Selector()
  static count(state: NotificationsStateModel): number {
    return state.collection ? state.collection.length : undefined;
  }

  /**
   * TODO docs
   * @param dispatch new action
   */
  ngxsOnInit({dispatch}: StateContext<NotificationsStateModel>): void {
    dispatch(StreamNotifications);
  }

  /**
   * TODO docs
   */
  @Action(StreamNotifications)
  stream({dispatch}: StateContext<NotificationsStateModel>) {
    return this.service.notifications$.pipe(
      tap(notifications => dispatch(new PatchStreamedNotifications(notifications)))
    );
  }

  /**
   * TODO docs
   */
  @Action(PatchNotificationStatus)
  patchStatus({dispatch}: StateContext<NotificationsStateModel>, {notification, action}: PatchNotificationStatus) {
    return this.service.patchStatus(notification, action);
  }

  /**
   * TODO docs
   * @param patchState of the current state
   * @param notifications from the stream
   */
  @Action(PatchStreamedNotifications)
  patchStreamed({patchState}: StateContext<NotificationsStateModel>, {notifications}: PatchStreamedNotifications) {
    patchState({
      isInitialized: true,
      collection: notifications,
    });
  }

}
