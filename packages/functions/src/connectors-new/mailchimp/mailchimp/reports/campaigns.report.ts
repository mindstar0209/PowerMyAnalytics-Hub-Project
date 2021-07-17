import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailchimpAccount, MailchimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '../../../base/connector.report';

type MailchimpCampaignsReportConfig = ReportDataConfig;

export class MailchimpCampaignsReport extends LifetimeConnectorReport {
  type = 'campaigns';
  dateColumns = ['send_time'];
  groupKeys = ['campaign_id'];

  // TODO make joins into a class?
  joins = {
    campaigns_dimensions: {
      keys: ['campaign_id']
    }
  };

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpCampaignsReportConfig) {
    const client = MailchimpProvider.getClient(account);
    const day: string = toShortISO(new Date());

    const reports = await client.campaignsReport(config.page);

    return reports.map((c: any) => {
      const campaign_id = c.id;
      delete c.id;

      if (c.list_stats) {
        Object.keys(c.list_stats)
          .filter(n => n.endsWith('_rate') && c.list_stats[n])
          .forEach(n => c.list_stats[n] /= 100);
      }

      let send_time;
      if (c.send_time.charAt(0) === '-') { // mailchimp-32823450 campaign send time start with '-' #1030
        send_time = null;
      } else { // empty send time
        send_time = c.send_time !== '' ? new Date(c.send_time) : null;
      }

      return {
        campaign_id,
        day,
        recipients: {
          recipient_count: c.opens.open_rate ? Math.round(c.opens.unique_opens / c.opens.open_rate) : 0
        },
        ...c,
        send_time
      };
    }).tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    const campaigns = account.campaigns ? account.campaigns : [];
    return campaigns.length > 0 ? [{campaign_id: campaigns.map(c => c.id)}] : [];
  }
}
