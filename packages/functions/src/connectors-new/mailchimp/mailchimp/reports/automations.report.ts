import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailchimpAccount, MailchimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '../../../base/connector.report';

type MailchimpAutomationsReportConfig = ReportDataConfig;

export class MailchimpAutomationsReport extends LifetimeConnectorReport {
  type = 'automations';
  dateColumns = ['start_time'];
  groupKeys = ['automation_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpAutomationsReportConfig) {
    const client = MailchimpProvider.getClient(account);
    const day: string = toShortISO(new Date());

    const automations = await client.automationsReport(config.page);
    return automations.map((c: any) => {
      const automation_id = c.id;
      delete c.id;
      const automation_emails_sent = c.emails_sent;
      delete c.emails_sent;
      return {automation_id, day, ...c, automation_emails_sent};
    });
  }

  queries(account: MailchimpAccount) {
    const automations = account.automations ? account.automations : [];
    return automations.length > 0 ? [{automation_id: automations.map(c => c.id)}] : [];
  }
}
