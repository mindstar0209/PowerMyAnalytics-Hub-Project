import { admin } from '../../../firebase';
import { OrganizationsService } from '../organizations/organizations.service';
import { UsersService } from '../users.service';
import {UserRole} from '../../../../shared/types/user';
import {InvitationNotificationDocument, NotificationType} from '../../../../shared/types/notification';

export class NotificationsService {

  /**
   * TODO docs
   * @param user FirebaseFirestore.DocumentSnapshot
   * @param organization FirebaseFirestore.DocumentSnapshot
   * @param role UserRole
   */
  static sendInvitation(organization: FirebaseFirestore.DocumentSnapshot,
                        user: FirebaseFirestore.DocumentSnapshot,
                        role: UserRole) {

    /**
     * TODO docs
     */
    return admin.firestore().collection('notifications').add({
      type: NotificationType.Invitation,
      to: user.ref,
      organization: organization.ref,
      organizationData: OrganizationsService.getPublicData(organization),
      user: user.ref,
      userData: UsersService.getPublicData(user),
      role: role,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  /**
   * TODO docs
   * @param notification FirebaseFirestore.DocumentSnapshot
   */
  static notifyInvitationAcceptance(notification: FirebaseFirestore.DocumentSnapshot) {
    // TODO think on something smart to do.
  }

  /**
   * TODO docs
   * @param notification FirebaseFirestore.DocumentSnapshot
   */
  static notifyInvitationDismissal(notification: FirebaseFirestore.DocumentSnapshot) {
    const data: InvitationNotificationDocument = notification.data() as InvitationNotificationDocument;
    return admin.firestore().collection('notifications').add({
      ...data,
      type: NotificationType.InvitationDismissal,
      to: data.organization,
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }

}
