import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export type MailchimpAutomationsReportConfig = ReportDataConfig;

export class MailchimpAutomationsReport extends LifetimeConnectorReport<
  MailchimpAccount,
  MailchimpAutomationsReportConfig
> {
  type = 'automations';

  snapshotDateColumn = 'day';
  dateColumns = ['start_time'];
  groupKeys = ['automation_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpAutomationsReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const automations = await client.automationsReport(config.page);
    return automations
      .map((c: any) => {
        const automation_id = c.id;
        delete c.id;
        const automation_emails_sent = c.emails_sent;
        delete c.emails_sent;
        return {automation_id, day, ...c, automation_emails_sent};
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
