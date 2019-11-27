import * as functions from 'firebase-functions';
import { DocumentSnapshot } from 'firebase-functions/lib/providers/firestore';
import { NotificationsService } from '../../services/notifications/notifications.service';
import { OrganizationsService } from '../../services/organizations/organizations.service';
import { OnWriteDocument } from '../on-write.documennt';
import {NotificationAction, NotificationType} from '../../../../shared/types/notification';
import {UserRole} from '../../../../shared/types/user';

class OnWriteNotification extends OnWriteDocument {
  protected entity = 'Notification';

  protected updateFieldsTriggers = [
    {description: 'Notification Status Changed', fields: ['status'], handler: this.onUpdateStatus.bind(this)}
  ];

  /**
   * TODO docs
   */
  async onUpdateStatus() {
    const type: NotificationType = this.snapshot.after.get('type');

    switch (type) {
      case NotificationType.Invitation:
        return this.handleInvitationNotification();

      default:
        throw new Error('Unknown notification type')
    }
  }

  private handleInvitationNotification() {
    const status: NotificationAction = this.snapshot.after.get('status');

    switch (status) {
      case NotificationAction.Accept:
        const organization: FirebaseFirestore.DocumentReference = this.snapshot.after.get('organization');
        const user: FirebaseFirestore.DocumentReference = this.snapshot.after.get('user');
        const role: UserRole = this.snapshot.after.get('role');
        return OrganizationsService.addMember(organization, user, role);

      case NotificationAction.Decline:
        return NotificationsService.notifyInvitationDismissal(this.snapshot.after);

      default:
        throw new Error(`Unknown Notification Action ${status}`);
    }
  }
}

export const onWriteNotification = functions.firestore
  .document('notifications/{id}')
  .onWrite((snap: functions.Change<DocumentSnapshot>, context: functions.EventContext) => new OnWriteNotification().init(snap, context));
