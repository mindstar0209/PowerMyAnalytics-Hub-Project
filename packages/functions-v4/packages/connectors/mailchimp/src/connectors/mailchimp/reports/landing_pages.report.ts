import {DateRange} from '@pma/shared/interfaces/date-range';
import {toShortISO} from '@pma/shared/utils/date/date';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {MailchimpAccount} from '../../../mailchimp.account';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {MailchimpAuth} from '../../../auth/mailchimp.auth';

export type MailchimpLandingPagesReportConfig = ReportDataConfig;

export class MailchimpLandingPagesReport extends LifetimeConnectorReport<
  MailchimpAccount,
  MailchimpLandingPagesReportConfig
> {
  type = 'landing_pages';

  snapshotDateColumn = 'day';
  dateColumns = ['day'];
  groupKeys = ['landing_page_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpLandingPagesReportConfig) {
    const client = MailchimpAuth.getClient(account);
    const day: string = toShortISO(new Date());

    const landingPages = await client.landingPagesReport(config.page);

    return landingPages
      .map((l: any) => {
        const landing_page_id = l.id;
        const landing_page_name = l.name;
        delete l.id;
        delete l.name;

        return {
          day,
          landing_page_id,
          landing_page_name,
          ...l,
        };
      })
      .tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
