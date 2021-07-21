import {DateRange} from '../../../../../../../../../shared/interfaces/date-range';
import {MailchimpAccount, MailchimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BadRequestError} from '../../../../../../../utils/errors/errors';

interface MailchimpUnsubscribesReportConfig extends ReportDataConfig {
  campaign_id: string;
}


export class MailchimpUnsubscribesReport extends LifetimeConnectorReport {
  type = 'unsubscribes';
  dateColumns = ['day'];
  groupKeys = ['day'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpUnsubscribesReportConfig) {
    const client = MailchimpProvider.getClient(account);

    const report = await client.unsubscribesReport(config.campaign_id, config.page);

    return report.map((u: any) => ({
      campaign_id: u.campaign_id,
      day: toShortISO(u.timestamp),
      list_id: u.list_id,
      email: u.email_address,
      reason: u.reason
    }));
  }

  queries(account: MailchimpAccount) {
    if (['admin', 'owner'].indexOf(account.metadata.role) === -1) {
      throw new BadRequestError('Only "admin" or "owner" mailchimp accounts can view unsubscribes.');
    }

    const campaigns = account.campaigns ? account.campaigns : [];
    return campaigns.map(c => ({campaign_id: c.id}));
  }
}
