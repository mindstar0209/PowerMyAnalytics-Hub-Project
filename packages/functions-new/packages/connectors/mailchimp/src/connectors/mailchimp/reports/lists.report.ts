import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpProvider} from '../../../provider/mailchimp.provider';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '../../../../../../../../functions/src/connectors/base/base.connector';

type MailchimpListReportConfig = ReportDataConfig;

export class MailchimpListsReport extends LifetimeConnectorReport {
  type = 'lists';

  snapshotDateColumn = 'day';
  dateColumns = ['day'];
  groupKeys = ['list_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpListReportConfig) {
    const client = MailchimpProvider.getClient(account);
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

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
