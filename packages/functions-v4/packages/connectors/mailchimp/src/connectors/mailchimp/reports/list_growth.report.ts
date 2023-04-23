import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {MailchimpAccount} from '../../../mailchimp.account';

export interface MailchimpListGrowthReportConfig extends ReportDataConfig {
  list_id: string;
}

export class MailchimpListGrowthReport extends DateInvariantConnectorReport<
  MailchimpAccount,
  MailchimpListGrowthReportConfig
> {
  type = 'list_growth';

  dateColumns = ['day'];

  dataAvailabilityDescription = 'Data is available on a monthly basis';

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpListGrowthReportConfig) {
    const client = MailchimpAuth.getClient(account);

    const growth = await client.listGrowthReport(config.list_id, config.page);

    // get list name
    const list = account.lists ? account.lists.find(l => l.id === config.list_id) : undefined;
    const listName = list ? list.name : undefined;

    return growth.map((c: any) => {
      c.month = c.month.split('-').join('');
      c.name = listName;
      c.stats_member_count = c.subscribed;
      delete c.subscribed;
      return c;
    });
  }

  queries(account: MailchimpAccount) {
    const lists = account.lists ? account.lists : [];
    return lists.map(c => ({list_id: c.id}));
  }
}
