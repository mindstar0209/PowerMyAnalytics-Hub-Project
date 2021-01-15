import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailChimpAccount, MailChimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {LifetimeReport} from '../../../base/base.report';

interface MailchimpUnsubscribesReportConfig extends ReportDataConfig {
  campaign_id: string;
}


export class MailchimpUnsubscribesReport extends LifetimeReport {
  type = 'unsubscribes';
  dateColumns = ['day'];
  groupKeys = ['day'];

  noQueriesError = 'Only "admin" or "owner" mailchimp accounts can view unsubscribes.';

  async report(account: MailChimpAccount, dateRange: DateRange, config: MailchimpUnsubscribesReportConfig) {
    const client = MailChimpProvider.getClient(account);

    const report = await client.unsubscribesReport(config.campaign_id, config.page);

    return report.map((u: any) => ({
      campaign_id: u.campaign_id,
      day: toShortISO(u.timestamp),
      list_id: u.list_id,
      email: u.email_address,
      reason: u.reason
    }));
  }

  queries(account: MailChimpAccount) {
    if (['admin', 'owner'].indexOf(account.metadata.role) === -1) {
      return null;
    }

    const campaigns = account.campaigns ? account.campaigns : [];
    return campaigns.map(c => ({campaign_id: c.id}));
  }
}
