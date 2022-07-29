import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export type MailchimpCampaignsReportConfig = ReportDataConfig;

export class MailchimpCampaignsReport extends LifetimeConnectorReport<
  MailchimpAccount,
  MailchimpCampaignsReportConfig
> {
  type = 'campaigns';

  snapshotDateColumn = 'day';
  dateColumns = ['send_time'];
  groupKeys = ['campaign_id'];

  joins = {
    campaigns_dimensions: {keys: ['campaign_id']},
  };

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpCampaignsReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const reports = await client.campaignsReport(config.page);

    return reports
      .map((c: any) => {
        const campaign_id = c.id;
        delete c.id;

        if (c.list_stats) {
          Object.keys(c.list_stats)
            .filter(n => n.endsWith('_rate') && c.list_stats[n])
            .forEach(n => (c.list_stats[n] /= 100));
        }

        // mailchimp-32823450 campaign send time start with '-' #1030
        c.send_time = c.send_time === '' || c.send_time.charAt(0) === '-' ? null : new Date(c.send_time);

        return {
          campaign_id,
          day,
          recipients: {
            recipient_count: c.opens.open_rate ? Math.round(c.opens.unique_opens / c.opens.open_rate) : 0,
          },
          ...c,
        };
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
