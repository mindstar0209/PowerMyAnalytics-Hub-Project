import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BadRequestError} from '@pma-functions/shared/src/errors';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {MailchimpAccount} from '../../../mailchimp.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';

interface MailchimpUnsubscribesReportConfig extends ReportDataConfig {
  campaign_id: string;
}

export class MailchimpUnsubscribesReport extends LifetimeConnectorReport<
  MailchimpAccount,
  MailchimpUnsubscribesReportConfig
> {
  type = 'unsubscribes';

  snapshotDateColumn = 'day';
  dateColumns = ['day'];
  groupKeys = ['day'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpUnsubscribesReportConfig) {
    const client = MailchimpAuth.getClient(account);

    const report = await client.unsubscribesReport(config.campaign_id, config.page);

    return report.map((u: any) => ({
      campaign_id: u.campaign_id,
      day: toShortISO(u.timestamp),
      list_id: u.list_id,
      email: u.email_address,
      reason: u.reason,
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
