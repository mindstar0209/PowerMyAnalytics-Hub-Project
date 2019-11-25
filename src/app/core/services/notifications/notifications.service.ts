import * as firebase from 'firebase/app';
import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/firestore';
import { CollectionReference } from '@angular/fire/firestore/interfaces';
import { AuthService } from '@core/services/auth/auth.service';
import { NotificationPipe } from '@shared/pipes/notification/notification.pipe';
import { Observable } from 'rxjs';
import { filter, map, switchMap } from 'rxjs/operators';
import { NotificationDocument } from '../../../../../shared/documents/notification.document';
import { NotificationAction } from '../../../../../shared/interfaces/notification.interface';
import { WithId } from '../../../../../shared/interfaces/with-id';
import { NotificationModel } from '../../../../../shared/models/notification.model';
import { UserModel } from '../../../../../shared/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class NotificationsService {

  /**
   * TODO docs
   */
  static readonly MAX_LIMIT: number = 50;

  /**
   * TODO docs
   */
  notifications$: Observable<NotificationModel[]> = this.auth.user$.pipe(
    filter(user => Boolean(user)),
    switchMap(user => this.afs
      .collection<NotificationDocument>('notifications', this.queryByUser(user))
      .valueChanges({idField: 'id'})
      .pipe(map(collection => this.transformCollection(collection)))
    ),
  );

  constructor(private auth: AuthService,
              private afs: AngularFirestore,
              private notificationPipe: NotificationPipe) {
    //
  }

  /**
   * TODO docs
   * @param notification NotificationModel
   * @param action NotificationAction
   */
  patchStatus(notification: NotificationModel, action: NotificationAction) {
    return this.afs.collection('notifications').doc(notification.id).update({
      status: action,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    });
  }

  /**
   * TODO docs
   * @param user UserModel
   */
  private queryByUser(user: UserModel) {
    return (ref: CollectionReference) => ref
      .where('to', '==', this.afs.doc(`users/${user.uid}`).ref)
      .limit(NotificationsService.MAX_LIMIT);
  }

  /**
   * TODO docs
   * @param collection WithId<NotificationDocument>[]
   */
  private transformCollection(collection: WithId<NotificationDocument>[]) {
    return collection.map(doc => this.notificationPipe.transform(doc));
  }
}
