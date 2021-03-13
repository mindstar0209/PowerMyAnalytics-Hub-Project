import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailChimpAccount, MailChimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '../../../base/connector.report';

type MailChimpListReportConfig = ReportDataConfig;

export class MailchimpListsReport extends LifetimeConnectorReport {
  type = 'lists';
  dateColumns = ['day'];
  groupKeys = ['list_id'];

  async report(account: MailChimpAccount, dateRange: DateRange, config: MailChimpListReportConfig) {
    const client = MailChimpProvider.getClient(account);
    const day: string = toShortISO(new Date());

    const lists = await client.listsReport(config.page);
    return lists.map((c: any) => {
      const list_id = c.id;
      delete c.id;
      if ('stats' in c) { // Divide rates by 100
        Object.keys(c.stats)
          .filter(n => n.endsWith('_rate') && c.stats[n])
          .forEach(n => c.stats[n] /= 100);
      }
      return {...c, day, list_id};
    });
  }

  queries(account: MailChimpAccount) {
    const lists = account.lists ? account.lists : [];
    return lists.length > 0 ? [{list_id: lists.map(c => c.id)}] : [];
  }
}
