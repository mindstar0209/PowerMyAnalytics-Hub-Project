import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export type MailchimpCampaignsDimensionsReportConfig = ReportDataConfig;

export class MailchimpCampaignsDimensionsReport extends DateInvariantConnectorReport<
  MailchimpAccount,
  MailchimpCampaignsDimensionsReportConfig
> {
  type = 'campaigns_dimensions';

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpCampaignsDimensionsReportConfig) {
    const client = MailchimpAuth.getClient(account);

    const campaigns = await client.campaignsDimensionsReport(config.page);

    return campaigns
      .map((c: any) => {
        c.campaign_id = c.id;
        c.campaign_title = c.settings.title;
        c.subject_line = c.settings.subject_line;
        c.preview_text = c.settings.preview_text;
        c.from_name = c.settings.from_name;
        c.reply_to = c.settings.reply_to;
        c.tracking_google_analytics = c.tracking.google_analytics;
        c.tracking_clicktale = c.tracking.clicktale;
        delete c.id;
        delete c.settings;
        delete c.tracking;

        // mailchimp-32823450 campaign send time start with '-' #1030
        c.send_time = c.send_time === '' || c.send_time.charAt(0) === '-' ? null : new Date(c.send_time);

        return c;
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
