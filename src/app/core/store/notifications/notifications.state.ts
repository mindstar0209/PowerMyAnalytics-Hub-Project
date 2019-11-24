import { Injectable } from '@angular/core';
import { NotificationsService } from '@core/services/notifications/notifications.service';
import { Action, Selector, State, StateContext } from '@ngxs/store';
import { NgxsOnInit } from '@ngxs/store/src/symbols';
import { Notifications } from '@store/notifications/notifications.actions';
import { tap } from 'rxjs/operators';
import { NotificationModel } from '../../../../../shared/models/notification.model';

export interface NotificationsStateModel {
  isInitialized: boolean;
  collection: NotificationModel[]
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
  static count(state: NotificationsStateModel) {
    return state.collection ? state.collection.length : undefined;
  }

  /**
   * TODO docs
   * @param dispatch
   */
  ngxsOnInit({dispatch}: StateContext<NotificationsStateModel>): void {
    dispatch(Notifications.Stream)
  }

  /**
   * TODO docs
   */
  @Action(Notifications.Stream)
  stream({dispatch}: StateContext<NotificationsStateModel>) {
    return this.service.notifications$.pipe(
      tap(notifications => dispatch(new Notifications.PatchStreamed(notifications)))
    )
  }

  /**
   * TODO docs
   */
  @Action(Notifications.PatchStatus)
  patchStatus({dispatch}: StateContext<NotificationsStateModel>, {notification, action}: Notifications.PatchStatus) {
    return this.service.patchStatus(notification, action);
  }

  /**
   * TODO docs
   * @param patchState
   * @param notifications
   */
  @Action(Notifications.PatchStreamed)
  patchStreamed({patchState}: StateContext<NotificationsStateModel>, {notifications}: Notifications.PatchStreamed) {
    patchState({
      isInitialized: true,
      collection: notifications,
    });
  }

}
