import {MailchimpCampaignsReport} from './reports/campaigns.report';
import {MailchimpListsReport} from './reports/lists.report';
import {MailchimpUnsubscribesReport} from './reports/unsubscribes.report';
import {MailchimpAutomationsReport} from './reports/automations.report';
import {MailchimpAutomationEmailsReport} from './reports/automation_emails.report';
import {MailchimpListGrowthReport} from './reports/list_growth.report';
import {MailchimpCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {MailchimpProvider} from '../../provider/mailchimp.provider';
import {MailchimpConnectorConfig} from './config/mailchimp.config';
import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {MailchimpLandingPagesReport} from './reports/landing_pages.report';
import {MailchimpAccount} from '../../mailchimp.account';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {MailChimpConnectorSchema} from './schema/mailchimp.schema';

export class MailchimpConnector extends Connector<MailchimpAccount> {
  type = 'mailchimp';

  provider = new MailchimpProvider();
  metadata = new Metadata(this.type, 'Mailchimp Analytics');

  config = new MailchimpConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = MailChimpConnectorSchema;

  tasker = null; // TODO
  // TODO
  tasksIncludeQuery = false;
  tasksManagementParallelCounter = 10;

  secrets = ['MAILCHIMP_CLIENT_SECRET'];

  reports = [
    new MailchimpCampaignsReport(),
    new MailchimpListsReport(),
    new MailchimpUnsubscribesReport(),
    new MailchimpAutomationsReport(),
    new MailchimpAutomationEmailsReport(),
    new MailchimpListGrowthReport(),
    new MailchimpCampaignsDimensionsReport(),
    new MailchimpLandingPagesReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI',
    templateId: 'b3903003-304b-4d24-aa3e-8aaa22c17920',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
