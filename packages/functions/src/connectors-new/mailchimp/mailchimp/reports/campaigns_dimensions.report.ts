import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailChimpAccount, MailChimpProvider} from '../../mailchimp.provider';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {DateInvariantConnectorReport} from '../../../base/connector.report';

type MailchimpCampaignsDimensionsReportConfig = ReportDataConfig;

export class MailchimpCampaignsDimensionsReport extends DateInvariantConnectorReport {
  type = 'campaigns_dimensions';

  async report(account: MailChimpAccount, dateRange: DateRange, config: MailchimpCampaignsDimensionsReportConfig) {
    const client = MailChimpProvider.getClient(account);

    const campaigns = await client.campaignsDimensionsReport(config.page);

    return campaigns.map((c: any) => {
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

      let send_time;
      if (c.send_time.charAt(0) === '-') { // mailchimp-32823450 campaign send time start with '-' #1030
        send_time = null;
      } else { // empty send time
        send_time = c.send_time !== '' ? new Date(c.send_time) : null;
      }

      return {...c, send_time};
    }).tz(account.timezone);
  }

  queries(account: MailChimpAccount) {
    const campaigns = account.campaigns ? account.campaigns : [];
    return campaigns.length > 0 ? [{campaign_id: campaigns.map(c => c.id)}] : [];
  }
}
