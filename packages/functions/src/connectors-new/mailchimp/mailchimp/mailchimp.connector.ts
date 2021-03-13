import {MailchimpCampaignsReport} from './reports/campaigns.report';
import {MailchimpListsReport} from './reports/lists.report';
import {MailchimpUnsubscribesReport} from './reports/unsubscribes.report';
import {MailchimpAutomationsReport} from './reports/automations.report';
import {MailchimpAutomationEmailsReport} from './reports/automation_emails.report';
import {MailchimpListGrowthReport} from './reports/list_growth.report';
import {MailchimpCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {MailChimpAccount, MailChimpProvider} from '../mailchimp.provider';
import {MailchimpConnectorConfig} from './mailchimp.config';
import {Connector} from '../../base/base.connector';
import {Metadata} from '../../base/base.metadata';


export class MailchimpConnector extends Connector<MailChimpAccount> {
  type = 'mailchimp';

  provider = new MailChimpProvider()
  metadata = new Metadata(this.type, 'Mailchimp Analytics', this.provider.metadata.color)

  config = new MailchimpConnectorConfig(this);

  tasker = null; // TODO
  // TODO
  tasksIncludeQuery = false;
  tasksManagementParallelCounter = 10;

  reports = [
    new MailchimpCampaignsReport(),
    new MailchimpListsReport(),
    new MailchimpUnsubscribesReport(),
    new MailchimpAutomationsReport(),
    new MailchimpAutomationEmailsReport(),
    new MailchimpListGrowthReport(),
    new MailchimpCampaignsDimensionsReport()
  ];

  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI',
    templateId: 'b3903003-304b-4d24-aa3e-8aaa22c17920'
  };
}
