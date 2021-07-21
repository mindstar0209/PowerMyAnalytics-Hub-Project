import {DateRange} from '../../../../../../../../../shared/interfaces/date-range';
import {MailchimpAccount, MailchimpProvider} from '../../mailchimp.provider';
import {toShortISO} from '../../../../../../../../../shared/utils/date/date';
import {ReportDataConfig} from '../../../../../../../connectors/base/base.connector';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';

type MailchimpLandingPagesReportConfig = ReportDataConfig;

export class MailchimpLandingPagesReport extends LifetimeConnectorReport {
  type = 'landing_pages';
  dateColumns = ['day'];
  groupKeys = ['landing_page_id'];

  async report(account: MailchimpAccount, dateRange: DateRange, config: MailchimpLandingPagesReportConfig) {
    const client = MailchimpProvider.getClient(account);
    const day: string = toShortISO(new Date());

    const landingPages = await client.landingPagesReport(config.page);

    return landingPages.map((l: any) => {
      const landing_page_id = l.id;
      const landing_page_name = l.name;
      delete l.id;
      delete l.name;

      return {
        day,
        landing_page_id,
        landing_page_name,
        ...l
      };
    }).tz(account.timezone);
  }

  queries(account: MailchimpAccount) {
    return [{account_id: account.id}];
  }
}
