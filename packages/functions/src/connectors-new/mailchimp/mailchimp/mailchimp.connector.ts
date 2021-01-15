import {ConfigItem} from '../../../../../shared/types/connector';
import {AccountsService} from '../../../services/accounts.service';
import {MailchimpCampaignsReport} from './reports/campaigns.report';
import {MailchimpListsReport} from './reports/lists.report';
import {MailchimpUnsubscribesReport} from './reports/unsubscribes.report';
import {MailchimpAutomationsReport} from './reports/automations.report';
import {MailchimpAutomationEmailsReport} from './reports/automation_emails.report';
import {MailchimpListGrowthReport} from './reports/list_growth.report';
import {MailchimpCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {Metadata} from '../../base/base.provider';
import {MailChimpAccount, MailChimpProvider} from '../mailchimp.provider';

const reports = {
  campaigns: new MailchimpCampaignsReport(),
  lists: new MailchimpListsReport(),
  unsubscribes: new MailchimpUnsubscribesReport(),
  automations: new MailchimpAutomationsReport(),
  automation_emails: new MailchimpAutomationEmailsReport(),
  list_growth: new MailchimpListGrowthReport(),
  campaigns_dimensions: new MailchimpCampaignsDimensionsReport(),
};

type MailChimpType = keyof typeof reports;

export class MailchimpConnector extends Connector<MailChimpAccount> {
  type = 'mailchimp';

  provider = new MailChimpProvider()
  metadata = new Metadata(this.type, 'Mailchimp Analytics', this.provider.metadata.color)


  // TODO
  isCurrencySupported = true;

  // TODO
  tasksIncludeQuery = false;

  // TODO
  tasksManagementParallelCounter = 10;

  // TODO
  dataStudioConfig = {
    appsScriptId: '1J-pSSV5KDmKBqdUPRTMTdT-iVBNyhsBh4mOnvld59C7RTYwwCQyZzLEk',
    deploymentId: 'AKfycbzNdjcte_TDZkyB0nD-GvdGHRQprtPLVQlS294a6XgTFGYNbL8ZySurNqojE5IPWHI',
    templateId: 'b3903003-304b-4d24-aa3e-8aaa22c17920'
  };

  async accountConfig(account: MailChimpAccount): Promise<ConfigItem[]> {
    const config = super.accountConfig(account);
    const client = MailChimpProvider.getClient(account);

    const [lists, campaigns, automations] = await Promise.all([client.lists(), client.campaigns(), client.automations()]);

    await AccountsService.update(this.provider.id(account), {lists, campaigns, automations});

    return config;
  }
}
