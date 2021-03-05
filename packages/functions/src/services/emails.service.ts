import {admin} from '../firebase';
import {mailchimpEmailCredentials} from '../connectors/mailchimp/mailchimp.config';
import { cloneDeep } from 'lodash';

const mandrill = require('mandrill-api/mandrill');

export class EmailsService {
  private static mailClient = new mandrill.Mandrill(mailchimpEmailCredentials.token);
  private static emailTemplates: any;

  static async getEmailTemplates(): Promise<any> {
    const snapshot = await admin.database().ref().child('emails').once('value');

    if (!snapshot.exists()) {
      throw new Error('Email templates do not exist in database');
    }

    return snapshot.val();
  }

  static async sendEmails(emailTemplateGroup: string, emailTemplateName: string, emailAddresses: string[], emailSubstitutions: any, language = 'en') {
    console.log('sendEmails', {emailTemplateGroup, emailTemplateName, emailAddresses, emailSubstitutions, language});

    // Get email templates from realtime database
    if (!EmailsService.emailTemplates) {
      EmailsService.emailTemplates = await EmailsService.getEmailTemplates();
    }

    if (EmailsService.emailTemplates[emailTemplateGroup] &&
      EmailsService.emailTemplates[emailTemplateGroup][emailTemplateName] &&
      EmailsService.emailTemplates[emailTemplateGroup][emailTemplateName][language]) {
      // Set email template
      const emailData = cloneDeep(EmailsService.emailTemplates[emailTemplateGroup][emailTemplateName][language]);

      // Make email substitutions
      Object.keys(emailSubstitutions).forEach(substitution => {
        const fieldsSubstituted = ['subject', 'subtitleHtml', 'titleText', 'buttonUrl', 'footerHtml'];

        fieldsSubstituted
          .filter(field => emailData[field])
          .forEach(field => emailData[field] = emailData[field].replace(substitution, emailSubstitutions[substitution]));
      });

      // Set Mandrill template variables
      const templateVariables = [
        {name: 'TITLE_TEXT', content: emailData.titleText || ''},
        {name: 'SUBTITLE_HTML', content: emailData.subtitleHtml || ''},
        {name: 'BUTTON_TEXT', content: emailData.buttonText || ''},
        {name: 'BUTTON_LINK', content: emailData.buttonUrl || ''},
        {name: 'FOOTER_HTML', content: emailData.footerHtml || ''}
      ];

      // Send emails
      await Promise.all(emailAddresses.map(email =>
        EmailsService.sendEmailTemplate(emailData.template, [{}], templateVariables, email, emailData.subject)
      ));

      // Return email subject (after substitutions) as hub notification message
      if (emailData.isHubNotification) {
        return emailData.subject;
      } else {
        return '';
      }
    } else {
      return '';
    }
  }

  static async sendEmailTemplate(templateName: string, templateContent: any, templateVariables: any, email: string, subject: string) {
    console.log('sendEmailTemplate', {templateName, templateVariables, email, subject});
    // Send an email using a Mandrill template
    // NOTE: The template_content parameter of sendTemplate() is not used. Instead global_merge_vars are used.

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

    await new Promise((resolve, reject) => {
      this.mailClient.messages.sendTemplate(
        {
          template_name: templateName,
          template_content: templateContent,
          message: message,
          async: false,
          send_at: '2020-01-01 00:00:00' // Sends immediately if date is in the past
        },
        function (result: any) {
          // console.log('Mandrill message:', mailchimpEmailCredentials.token, templateName, templateContent, templateVariables, message);
          // console.log('Mandrill response:', result);
          resolve(result);
        },
        function (e: any) {
          console.error('Mandrill error:', e);
          reject(e.message);
        });
    });
  }
}
