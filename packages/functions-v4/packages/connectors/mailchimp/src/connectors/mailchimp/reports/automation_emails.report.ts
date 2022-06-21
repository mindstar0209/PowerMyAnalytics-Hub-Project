import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {MailchimpAccount} from '../../../mailchimp.account';

interface MailchimpAutomationEmailsReportConfig extends ReportDataConfig {
  automation_id: string;
}

export class MailchimpAutomationEmailsReport extends LifetimeConnectorReport<
  MailchimpAccount,
  MailchimpAutomationEmailsReportConfig
> {
  type = 'automation_emails';

  snapshotDateColumn = 'day';
  dateColumns = ['start_time'];
  groupKeys = ['email_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpAutomationEmailsReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const emails = await client.automationEmailsReport(config.automation_id, config.page);
    return emails
      .map((c: any) => {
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
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    const automations = account.automations ? account.automations : [];
    return automations.map(a => ({automation_id: a.id}));
  }
}
