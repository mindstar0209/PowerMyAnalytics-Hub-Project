import {admin} from '../../firebase';
import {LogsService} from './logs/logs.service';
import {UserRole} from '../../../shared/types/user';
import {NotificationsService} from './notifications/notifications.service';
import {mailchimpEmailCredentials} from '../connectors/mailchimp/mailchimp.config';

const mandrill = require('mandrill-api/mandrill');

export class InvitationsService {

  private static collection = admin.firestore().collection('invitations');

  private static mailClient = new mandrill.Mandrill(mailchimpEmailCredentials.token);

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
    const templateName = 'Organization Invitation';
    const organizationName = organization.get('name');
    // Assuming usersData[0] is always the owner.
    const organizationOwnerName = organization.get('usersData')[0].displayName ? organization.get('usersData')[0].displayName : organization.get('usersData')[0].email;
    const templateContent = [{
      'organization': organizationName,
      'organization_name': organizationName,
      'organization_owner': organizationOwnerName
    }];

    const message = {
      merge: true,
      merge_language: 'mailchimp',
      subject: organizationOwnerName + ' added you as a team member to \'' + organizationName + '\'',
      from_email: mailchimpEmailCredentials.from.email,
      from_name: mailchimpEmailCredentials.from.name,
      to: [{
        email: email,
        type: 'to'
      }]
    };


    await new Promise((resolve, reject) => {
      this.mailClient.messages.sendTemplate({
        template_name: templateName,
        template_content: templateContent,
        async: false,
        message
      }, resolve, reject);
    });
  }

  static async listForEmail(email?: string) {
    const snapshot = await InvitationsService.collection.where('email', '==', email).get();

    if (snapshot.empty) {
      return [];
    }

    return snapshot.docs.map(doc => doc.data());
  }
}
