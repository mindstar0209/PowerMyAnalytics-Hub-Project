import {admin} from '../../firebase';
import {LogsService} from './logs/logs.service';
import {UserRole} from '../../../shared/types/user';
import {NotificationsService} from './notifications/notifications.service';
import {mailchimpEmailCredentials} from '../connectors/mailchimp/mailchimp.config';

const Mailchimp = require('mailchimp-api-v3');

export class InvitationsService {

  private static collection = admin.firestore().collection('invitations');

  private static mailClient = new Mailchimp(mailchimpEmailCredentials.token + '-' + mailchimpEmailCredentials.dc);

  /**
   * Get account reference by id
   */
  static invitationRef(id: string) {
    return InvitationsService.collection.doc(id);
  }

  static createInvitation(organizationId: string, email: string, role: UserRole) {
    return InvitationsService.collection.add({
      organizationId: organizationId,
      email,
      role
    });
  }

  static async inviteNotification(organization: FirebaseFirestore.DocumentSnapshot,
                                  user: FirebaseFirestore.DocumentSnapshot,
                                  role: UserRole): Promise<any[]> {
    const userData = user.data();

    return Promise.all([
      NotificationsService.sendInvitation(organization, user, role),
      LogsService.log(organization.ref, 'organization.userInvited', {
        email: userData ? userData.email : null,
        role
      })
    ]);
  }

  static async inviteEmail(organization: FirebaseFirestore.DocumentSnapshot, email: string) {
    return; // TODO
    // @ts-ignore
    InvitationsService.mailClient.post('campaigns/3130649/actions/send', {})
  }

  static async listForEmail(email?: string) {
    const snapshot = await InvitationsService.collection.where('email', '==', email).get();

    if (snapshot.empty) {
      return [];
    }

    return snapshot.docs.map(doc => doc.data());
  }
}
