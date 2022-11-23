import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export type MailchimpListReportConfig = ReportDataConfig;

export class MailchimpListsReport extends LifetimeConnectorReport<MailchimpAccount, MailchimpListReportConfig> {
  type = 'lists';

  snapshotDateColumn = 'day';
  dateColumns = ['day'];
  groupKeys = ['list_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpListReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const lists = await client.listsReport(config.page);
    return lists
      .map((c: any) => {
        const list_id = c.id;
        delete c.id;
        if ('stats' in c) {
          // Divide rates by 100
          c.stats.open_rate /= 100;
          c.stats.click_rate /= 100;
        }
        return {...c, day, list_id};
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
