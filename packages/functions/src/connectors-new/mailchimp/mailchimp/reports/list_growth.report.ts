import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailChimpAccount, MailChimpProvider} from '../../mailchimp.provider';
import {DateInvariantReport} from '../../../base/connector.report';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';

interface MailchimpListGrowthReportConfig extends ReportDataConfig {
  list_id: string;
}

export class MailchimpListGrowthReport extends DateInvariantReport {
  type = 'list_growth';

  async report(account: MailChimpAccount, dateRange: DateRange, config: MailchimpListGrowthReportConfig) {
    const client = MailChimpProvider.getClient(account);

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

  queries(account: MailChimpAccount) {
    const lists = account.lists ? account.lists : [];
    return lists.map(c => ({list_id: c.id}));
  }
}
