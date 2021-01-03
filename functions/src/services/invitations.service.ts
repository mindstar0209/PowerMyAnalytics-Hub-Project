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
      role,
      createdAt: new Date()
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

  static async inviteEmail(organization: FirebaseFirestore.DocumentSnapshot, inviterUser: FirebaseFirestore.DocumentSnapshot, email: string) {
    const templateName = 'Organization Invitation';
    const organizationName = organization.get('name');
    const inviterName = inviterUser.get('displayName');
    const templateContent = [{
      'organization': organizationName,
      'organization_name': organizationName,
      'inviter_name': inviterName
    }];

    const message = {
      merge: true,
      merge_language: 'mailchimp',
      subject: inviterName + ' added you as a team member to \'' + organizationName + '\'',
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

  static async emailTemplate(templateName: string, templateContent: any, templateVariables: any, email: string, subject: string) {
    // Send an email using a template

    /*
    NOTE: The template_content parameter of sendTemplate() does not seem to work like the documentation says, where there are replaceable template regions.
    E.G.  <div mc:edit="header">
    So only use template variables
    */

    const message = {
      merge: true,
      merge_language: 'mailchimp',
      subject: subject,
      from_email: mailchimpEmailCredentials.from.email,
      from_name: mailchimpEmailCredentials.from.name,
      to: [{
        email: email,
        type: 'to'
      }],
      global_merge_vars: templateVariables
    };

    // console.log('Mandrill message:', mailchimpEmailCredentials.token, templateName, templateContent, templateVariables, message);

    await new Promise((resolve, reject) => {
      this.mailClient.messages.sendTemplate(
        {
          template_name: templateName,
          template_content: templateContent,
          message: message,
          async: false,
          send_at: '2020-01-01 00:00:00' // Send immediately if date is in the past
        },
        function (result: any) {
          // console.log('Mandrill result:', result);
          resolve(result);
        },
        function (e: any) {
          console.error('Mandrill error:', e);
          reject(e.message);
        });
    });
  }
}
