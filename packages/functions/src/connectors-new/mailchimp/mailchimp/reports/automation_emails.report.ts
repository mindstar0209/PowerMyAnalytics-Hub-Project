import {DateRange} from '../../../../../../shared/interfaces/date-range';
import {MailChimpAccount, MailChimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '../../../base/connector.report';

interface MailchimpAutomationEmailsReportConfig extends ReportDataConfig{
  automation_id: string;
}


export class MailchimpAutomationEmailsReport extends LifetimeConnectorReport {
  type = 'automation_emails';
  dateColumns = ['start_time'];
  groupKeys = ['email_id'];

  async report(account: MailChimpAccount, dateRange: DateRange, config: MailchimpAutomationEmailsReportConfig) {
    const client = MailChimpProvider.getClient(account);
    const day: string = toShortISO(new Date());

    const emails = await client.automationEmailsReport(config.automation_id, config.page);
    return emails.map((c: any) => {
      const email_id = c.id;
      delete c.id;
      delete c.workflow_id; // Just another name for automation id
      const automation_emails_sent = c.emails_sent;
      delete c.emails_sent;
      delete c._links;
      return {
        automation_id: config.automation_id,
        email_id,
        day,
        ...c,
        automation_emails_sent,
        send_time: c.send_time !== '' ? new Date(c.send_time) : null,
      };
    }).tz(account.timezone);
  }

  queries(account: MailChimpAccount) {
    const automations = account.automations ? account.automations : [];
    return automations.map(a => ({automation_id: a.id}));
  }
}
