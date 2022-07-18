import * as functions from 'firebase-functions';
import {OnWriteDocument} from '../on-write.documennt';
import {NotificationAction, NotificationType} from '../../../../shared/types/notification';
import {UserRole} from '../../../../shared/types/user';
import {notificationsService, organizationsService} from '../../services';
import {Analytics} from '../../utils/ga/ga';

class OnWriteNotification extends OnWriteDocument {
  entity = 'Notification';

  updateFieldsTriggers = [
    {description: 'Notification Status Changed', fields: ['status'], handler: this.onUpdateStatus.bind(this)},
  ];

  /**
   * TODO docs
   */
  async onUpdateStatus() {
    const type: NotificationType = this.snapshot.after.get('type');

    switch (type) {
      case NotificationType.Invitation:
        return this.handleInvitationNotification();

      case NotificationType.Generic:
        await this.handleGenericNotification();
    }
    return;
  }

  private async handleGenericNotification() {
    const status: NotificationAction = this.snapshot.after.get('status');
    const to = this.snapshot.after.get('to');
    const subType = this.snapshot.after.get('subType');

    // Create GA page views for "views" on custom notification actions
    if (status === NotificationAction.View && subType && to && Array.isArray(to) && to.length === 1) {
      // Get organization data
      const toDocSnapshot = await (to[0] as FirebaseFirestore.DocumentReference).get();
      const toCollectionId = (to[0] as FirebaseFirestore.DocumentReference).parent.id;

      if (toDocSnapshot.exists && toCollectionId === 'organizations') {
        const clientId = toDocSnapshot.get('trackers.ga.latestClientId');
        const subscriptionId = toDocSnapshot.get('billing.subscriptionId');
        const extraParams = {cd8: subscriptionId};

        await Analytics.pageView(
          clientId,
          null,
          toDocSnapshot.id,
          {
            path: '/vp/notification/' + subType,
            title: subType,
          },
          extraParams
        );
      }
    }
  }

  private handleInvitationNotification() {
    const status: NotificationAction = this.snapshot.after.get('status');

    switch (status) {
      case NotificationAction.Accept:
        const organization: FirebaseFirestore.DocumentReference = this.snapshot.after.get('organization');
        const user: FirebaseFirestore.DocumentReference = this.snapshot.after.get('user');
        const role: UserRole = this.snapshot.after.get('role');
        return organizationsService.addMember(organization, user, role);

      case NotificationAction.Decline:
        return notificationsService.notifyInvitationDismissal(this.snapshot.after);

      default:
        throw new Error(`Unknown Notification Action ${status}`);
    }
  }
}

const onWrite = new OnWriteNotification();

export const onWriteNotification = functions.firestore
  .document('notifications/{id}')
  .onWrite(onWrite.init.bind(onWrite));
