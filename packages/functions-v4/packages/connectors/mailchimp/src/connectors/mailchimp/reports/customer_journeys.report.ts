import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';
import {toShortISO} from '@pma/shared/utils/date/date';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export interface MailchimpCustomersJourneysReportConfig extends ReportDataConfig {
  customer_journey_id: string;
}

export class MailchimpCustomersJourneysReport extends DateInvariantConnectorReport<
  MailchimpAccount,
  MailchimpCustomersJourneysReportConfig
> {
  type = 'customer_journeys';

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpCustomersJourneysReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const journeys = await client.customerJourneysReport(config.customer_journey_id, config.page);

    const report = journeys.data.steps
      .filter((step: any) => step.step_type === 'action-send_email')
      .map((c: any) => c.action_details.email)
      .map((c: any) => {
        const email_id = c.id;
        delete c.id;
        delete c.type; // alias for step.step_type
        const automation_emails_sent = c.emails_sent;
        delete c.emails_sent;

        return {
          customer_journey_id: config.customer_journey_id,
          email_id,
          day,
          ...c,
          automation_emails_sent,
          send_time: c.send_time !== '' ? new Date(c.send_time) : null,
        };
      });
    return new DataResponse(report, journeys.extras, account.timezone);
  }

  queries(account: MailchimpAccount) {
    const customerJourneys = account.customerJourneys ? account.customerJourneys : [];
    return customerJourneys.map(a => ({customer_journey_id: a.id}));
  }
}
