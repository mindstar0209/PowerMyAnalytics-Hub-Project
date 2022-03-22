import {Injectable} from '@angular/core';
import {NotificationsService} from '@core/services/notifications/notifications.service';
import {Action, Selector, State, StateContext} from '@ngxs/store';
import {NgxsOnInit} from '@ngxs/store/src/symbols';
import {GetNotificationsAll, GetNotificationsByType, GetNotificationsByTypeForOrganization, GetNotificationsByTypeForUser, MarkNotificationsAsRead, PatchNotificationStatus, PatchStreamedNotifications, StreamNotifications} from '@store/notifications/notifications.actions';
import {tap} from 'rxjs/operators';
import {NotificationModel} from '@pma/shared/types/notification';
import {DisplayError} from '@store/app/app.actions';

export interface NotificationsStateModel {
  isInitialized: boolean;
  collection?: NotificationModel[];
  unreadCount: number;
}

const initialState: NotificationsStateModel = {
  isInitialized: false,
  collection: undefined,
  unreadCount: 0,
};

@Injectable()
@State({
  name: 'notifications',
  defaults: initialState,
})
export class NotificationsState implements NgxsOnInit {

  constructor(private service: NotificationsService) {
  }

  @Selector()
  static count(state: NotificationsStateModel): number | undefined {
    return state.collection ? state.collection.length : undefined;
  }

  /**
   * Count the total unread messages
   */
  @Selector()
  static countUnread(state: NotificationsStateModel): number {
    return state.unreadCount;
  }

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

  @Action(GetNotificationsAll)
  getNotificationsAll({dispatch}: StateContext<NotificationsStateModel>, {userId, organizationId}: GetNotificationsAll) {
    return this.service.getNotifications(userId, organizationId).pipe(
      tap(notifications => dispatch(new PatchStreamedNotifications(notifications)))
    );
  }

  @Action(GetNotificationsByType)
  getNotificationsByType({dispatch}: StateContext<NotificationsStateModel>, {userId, organizationId, type}: GetNotificationsByType) {
    return this.service.getNotificationsByType(userId, organizationId, type).pipe(
      tap(notifications => dispatch(new PatchStreamedNotifications(notifications)))
    );
  }

  @Action(GetNotificationsByTypeForUser)
  getNotificationsByTypeForUser({dispatch}: StateContext<NotificationsStateModel>, {userId, types}: GetNotificationsByTypeForUser) {
    return this.service.getNotificationsByTypeForUser(userId, types).pipe(
      tap(notifications => dispatch(new PatchStreamedNotifications(notifications)))
    );
  }

  @Action(GetNotificationsByTypeForOrganization)
  getNotificationsByTypeForOrganization({dispatch}: StateContext<NotificationsStateModel>, {organizationId, types}: GetNotificationsByTypeForOrganization) {
    return this.service.getNotificationsByTypeForOrganization(organizationId, types).pipe(
      tap(notifications => dispatch(new PatchStreamedNotifications(notifications)))
    );
  }

  /**
   * TODO docs
   */
  @Action(MarkNotificationsAsRead)
  async markAllAsRead({getState, dispatch}: StateContext<NotificationsStateModel>) {
    try {
      return await this.service.markAsRead(getState().collection as NotificationModel[]);
    } catch (e) {
      return dispatch(new DisplayError(e));
    }
  }

  /**
   * TODO docs
   */
  @Action(PatchNotificationStatus)
  async patchStatus({dispatch}: StateContext<NotificationsStateModel>, {notification, action}: PatchNotificationStatus) {
    try {
      return await this.service.patchStatus(notification, action);
    } catch (e) {
      dispatch(new DisplayError(e));
    }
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
      unreadCount: notifications.filter(notification => !notification.hasRead).length
    });
  }

}
