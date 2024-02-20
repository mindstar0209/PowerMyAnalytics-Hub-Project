import {admin} from '../firebase';
import {mailchimpEmailCredentials} from '../connectors/mailchimp/mailchimp.config';
import {cloneDeep} from 'lodash';
import {AccountsService} from './accounts.service';
import {OrganizationsService} from './organizations/organizations.service';
import {UsersService} from './users.service';
import {wait} from '../../../shared/utils/wait/wait';
import {toShortISO} from '../../../shared/utils/date/date';
import {NotificationsService} from './notifications/notifications.service';

const mandrill = require('mandrill-api/mandrill');

export type Attachment = {type: string; file: string; name: string};

export class EmailsService {
  private mailClient = new mandrill.Mandrill(mailchimpEmailCredentials.token);
  private emailTemplates: any;

  private notificationsService!: NotificationsService;
  private organizationsService!: OrganizationsService;
  private accountsService!: AccountsService;

  init(
    notificationsService: NotificationsService,
    organizationsService: OrganizationsService,
    accountsService: AccountsService
  ) {
    this.notificationsService = notificationsService;
    this.organizationsService = organizationsService;
    this.accountsService = accountsService;
  }

  async getEmailTemplates(): Promise<any> {
    const snapshot = await admin.database().ref().child('emails').once('value');

    if (!snapshot.exists()) {
      throw new Error('Email templates do not exist in database');
    }

    return snapshot.val();
  }

  async sendEmails(
    emailTemplateGroup: string,
    emailTemplateName: string,
    emailAddresses: string[],
    emailSubstitutions: any,
    language = 'en'
  ) {
    // console.log('sendEmails', {emailTemplateGroup, emailTemplateName, emailAddresses, emailSubstitutions, language});
    try {
      // Get email templates from realtime database
      if (!this.emailTemplates) {
        this.emailTemplates = await this.getEmailTemplates();
      }

      if (
        this.emailTemplates[emailTemplateGroup] &&
        this.emailTemplates[emailTemplateGroup][emailTemplateName] &&
        this.emailTemplates[emailTemplateGroup][emailTemplateName][language]
      ) {
        // Set email template
        const emailData = cloneDeep(this.emailTemplates[emailTemplateGroup][emailTemplateName][language]);

        // Make email substitutions
        Object.keys(emailSubstitutions).forEach(substitution => {
          const fieldsSubstituted = [
            'subject',
            'subtitleHtml',
            'titleText',
            'footerHtml',
            'buttonText',
            'buttonUrl',
            'hubNotification',
          ];

          fieldsSubstituted
            .filter(field => emailData[field])
            .forEach(
              field =>
                (emailData[field] = this.replaceAllOccurances(
                  emailData[field],
                  substitution,
                  emailSubstitutions[substitution]
                ))
            );
        });

        // Set Mandrill template variables
        const templateVariables = [
          {name: 'TITLE_TEXT', content: emailData.titleText || ''},
          {name: 'SUBTITLE_HTML', content: emailData.subtitleHtml || ''},
          {name: 'BUTTON_TEXT', content: emailData.buttonText || ''},
          {name: 'BUTTON_LINK', content: emailData.buttonUrl || ''},
          {name: 'FOOTER_HTML', content: emailData.footerHtml || ''},
        ];

        // Send emails
        await Promise.all(
          emailAddresses.map(email =>
            this.sendEmailTemplate(emailData.template, [{}], templateVariables, email, emailData.subject)
          )
        );

        // Return email subject (after substitutions) as hub notification message
        if (emailData.isHubNotification) {
          return emailData.hubNotification;
        } else {
          return '';
        }
      } else {
        return '';
      }
    } catch (e) {
      console.error('sendEmails error:', e);
      return '';
    }
  }

  replaceAllOccurances(s: string, find: string, replace: string) {
    return s.replace(new RegExp(this.escapeRegExp(find), 'g'), replace);
  }

  escapeRegExp(s: string) {
    return s.replace(/[.*+\-?^${}()|[\]\\]/g, '\\$&'); // $& means the whole matched string
  }

  async sendEmailTemplate(
    templateName: string,
    templateContent: any,
    templateVariables: any,
    email: string,
    subject: string
  ) {
    // console.log('sendEmailTemplate', {templateName, templateVariables, email, subject});
    // Send an email using a Mandrill template
    // NOTE: The template_content parameter of sendTemplate() is not used. Instead global_merge_vars are used.

    const message = {
      merge: true,
      merge_language: 'mailchimp',
      subject: subject,
      from_email: mailchimpEmailCredentials.from.email,
      from_name: mailchimpEmailCredentials.from.name,
      to: [
        {
          email: email,
          type: 'to',
        },
      ],
      global_merge_vars: templateVariables,
    };

    await new Promise((resolve, reject) => {
      this.mailClient.messages.sendTemplate(
        {
          template_name: templateName,
          template_content: templateContent,
          message: message,
          async: false,
          send_at: '2020-01-01 00:00:00', // Sends immediately if date is in the past
        },
        resolve,
        (e: Error) => {
          console.error('Mandrill error:', e);
          reject(e.message);
        }
      );
    });
  }

  async sendTest(templateGroup: string, templateName: string, language: string, email: string, isEndToEnd: boolean) {
    // Test email template
    console.log('Email send test:', templateGroup, templateName, language, email, isEndToEnd);

    // Some emails implement an end-to-end test using actual organization/user/account.
    // When there is no end-to-end test simply change the tokens to lowercase.
    const organizationId = 'LythOlpWZHzQFv6XPeRV'; // Organization 'Power My Analytics'
    const userId = 'dz26onyyeQR1dlk73bXXbX9xF8s1'; // Brian, used with template 'orgInvite'
    const accountIdFacebook = 'facebook-145545730534381'; // Chris Facebook account, used with template 'tokenExpired'
    const accountIdCriteo = 'criteo-22708'; // PMA Criteo account, used with template 'providerNotify'

    const today = toShortISO(new Date());
    let emailSubstitutions = {};
    let hubNotification = '';

    switch (templateName) {
      case 'tokenExpired':
        if (isEndToEnd) {
          await this.accountsService.accountRef(accountIdFacebook).update({'token.invalid': true});
          await wait(2000);
          await this.accountsService.accountRef(accountIdFacebook).update({'token.invalid': false});
        } else {
          emailSubstitutions = {
            'ORG-ID': 'ORG-ID'.toLowerCase(),
            'ORG-NAME': 'ORG-NAME'.toLowerCase(),
            'PROVIDER-NAME': 'PROVIDER-NAME'.toLowerCase(),
            'PROVIDER-TYPE': 'PROVIDER-TYPE'.toLowerCase(),
            'ACCOUNT-NAME': 'ACCOUNT-NAME'.toLowerCase(),
            'ACCOUNT-EMAIL': 'ACCOUNT-EMAIL'.toLowerCase(),
          };

          await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        }
        break;

      case 'orgInvite':
        if (isEndToEnd) {
          const organization = await this.organizationsService.organizationRef(organizationId).get();
          const organizationName = organization.get('name');

          const inviterUser = await UsersService.userRef(userId).get();
          const inviterName = inviterUser.get('displayName');

          emailSubstitutions = {
            'INVITER-NAME': inviterName,
            'ORG-ID': organizationId,
            'ORG-NAME': organizationName,
          };

          await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        } else {
          emailSubstitutions = {
            'INVITER-NAME': 'INVITER-NAME'.toLowerCase(),
            'ORG-ID': 'ORG-ID'.toLowerCase(),
            'ORG-NAME': 'ORG-NAME'.toLowerCase(),
          };

          await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        }
        break;

      case 'paymentMethodUpdated':
        if (isEndToEnd) {
          const organization = await this.organizationsService.organizationRef(organizationId).get();
          const organizationName = organization.get('name');

          emailSubstitutions = {
            'ORG-ID': organizationId,
            'ORG-NAME': organizationName,
            'PAYMENT-METHOD': 'Credit card',
          };

          hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
          if (hubNotification !== '') {
            await this.notificationsService.notifyGeneric(
              this.organizationsService.organizationRef(organizationId),
              hubNotification
            );
          }
        } else {
          emailSubstitutions = {
            'ORG-ID': 'ORG-ID'.toLowerCase(),
            'ORG-NAME': 'ORG-NAME'.toLowerCase(),
            'PAYMENT-METHOD': 'PAYMENT-METHOD'.toLowerCase(),
          };

          await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        }
        break;

      case 'providerNotify':
        if (isEndToEnd) {
          const organization = await this.organizationsService.organizationRef(organizationId).get();
          const organizationName = organization.get('name');

          const account = await this.accountsService.accountRef(accountIdCriteo).get();
          const accountName = account.get('name');

          const providerType = 'criteo';
          const providerName = 'Criteo';

          emailSubstitutions = {
            'ORG-ID': organizationId,
            'ORG-NAME': organizationName,
            'PROVIDER-NAME': providerName,
            'PROVIDER-TYPE': providerType,
            'ACCOUNT-NAME': accountName,
            'TOKEN-DATE': today,
          };

          hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
          if (hubNotification !== '') {
            await this.notificationsService.notifyGeneric(
              this.organizationsService.organizationRef(organizationId),
              hubNotification
            );
          }
        } else {
          emailSubstitutions = {
            'ORG-ID': 'ORG-ID'.toLowerCase(),
            'ORG-NAME': 'ORG-NAME'.toLowerCase(),
            'PROVIDER-NAME': 'PROVIDER-NAME'.toLowerCase(),
            'PROVIDER-TYPE': 'PROVIDER-TYPE'.toLowerCase(),
            'ACCOUNT-NAME': 'ACCOUNT-NAME'.toLowerCase(),
            'TOKEN-DATE': 'TOKEN-DATE'.toLowerCase(),
          };

          await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        }
        break;

      case 'trialStarted':
        // There is no end-to-end test for this email template
        emailSubstitutions = {
          'TRIAL-DATE-END': today,
        };

        hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        if (hubNotification !== '') {
          await this.notificationsService.notifyGeneric(
            this.organizationsService.organizationRef(organizationId),
            hubNotification
          );
        }
        break;

      case 'trialEnding':
        // There is no end-to-end test for this email template
        emailSubstitutions = {
          'TRIAL-DATE-END': today,
          'TRIAL-DAYS-REMAINING': '2',
        };

        hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        if (hubNotification !== '') {
          await this.notificationsService.notifyGeneric(
            this.organizationsService.organizationRef(organizationId),
            hubNotification
          );
        }
        break;

      case 'trialEnded':
        // There is no end-to-end test for this email template
        emailSubstitutions = {
          'ORG-ID': organizationId,
        };

        hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        if (hubNotification !== '') {
          await this.notificationsService.notifyGeneric(
            this.organizationsService.organizationRef(organizationId),
            hubNotification
          );
        }
        break;

      case 'billingIncrease':
        // There is no end-to-end test for this email template
        emailSubstitutions = {
          'ORG-ID': 'ORG-ID'.toLowerCase(),
          'ORG-NAME': 'ORG-NAME'.toLowerCase(),
          'BILLING-DATE': '2021-11-27',
          'AMOUNT-CURRENT': '$35.00',
          'AMOUNT-NEXT': '$80.00',
        };

        hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        if (hubNotification !== '') {
          await this.notificationsService.notifyGeneric(
            this.organizationsService.organizationRef(organizationId),
            hubNotification
          );
        }
        break;

      case 'billingOverage':
        // There is no end-to-end test for this email template
        emailSubstitutions = {
          'ORG-ID': 'ORG-ID'.toLowerCase(),
          'ORG-NAME': 'ORG-NAME'.toLowerCase(),
          'PLAN-NAME': 'Business',
          'OVERAGE-ACCOUNT': '7',
          'OVERAGE-LOCATION': '20',
          'OVERAGE-MEMBER': '0',
        };

        hubNotification = await this.sendEmails(templateGroup, templateName, [email], emailSubstitutions);
        if (hubNotification !== '') {
          await this.notificationsService.notifyGeneric(
            this.organizationsService.organizationRef(organizationId),
            hubNotification
          );
        }
        break;
    }
  }

  async sendFreeFormEmail(to: string, subject: string, body: string) {
    await new Promise((resolve, reject) => {
      this.mailClient.messages.send(
        {
          message: {
            to: [{email: to}],
            from_email: 'dev@powermyanalytics.com',
            subject,
            text: body,
          },
        },
        resolve,
        (e: Error) => {
          console.error('Mandrill error:', e);
          reject(e.message);
        }
      );
    });
  }

  async send(
    to: string,
    subject: string,
    body: string,
    attachments: Attachment[] = [],
    from = 'dev@powermyanalytics.com'
  ) {
    await new Promise((resolve, reject) => {
      this.mailClient.messages.send(
        {
          message: {
            to: [{email: to}],
            from_email: from,
            subject,
            text: body,
            attachments: attachments?.map(attachment => ({
              type: attachment.type,
              name: attachment.name,
              content: Buffer.from(attachment.file).toString('base64'),
            })),
          },
        },
        resolve,
        (e: Error) => {
          console.error('Mandrill error:', e);
          reject(e.message);
        }
      );
    });
  }
}
