import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CartStackAccount} from '../../../cartstack.account';
import {CartStackAuth} from '../../../auth/cartstack.auth';
import {fixKeysName} from '@pma/functions/src/utils/fix-keys-name/fix-keys-name';
import {ProviderAccount} from '@pma/shared/types/account';
import {toShortISO} from '@pma/shared/utils/date/date';

export type CartStackSitesReportConfig = ReportDataConfig;

export class CartStackSitesReport extends ConnectorReport<CartStackAccount, CartStackSitesReportConfig> {
  type = 'sites';

  dataAvailabilityDescription =
    'can fetch 2 years back (365 * 2) in chunks of 365 ,https://help.cartstack.com/article/125-data-api';
  dataAvailabilityDays = {start: 0, end: 365 * 2};
  maxReportDays = 365;

  async report(account: CartStackAccount, dateRange: DateRange, config: CartStackSitesReportConfig) {
    const client = CartStackAuth.getClient(account);

    const sites = await client.sitesReport(dateRange);

    // generate null rows for dates that not in the report
    const paddingDays: any[] = [{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}];

    return sites
      .map((datum: any) => {
        const fixed = fixKeysName(datum);
        fixed.date = fixed.Date;
        delete fixed.Date;
        fixed.Arrived_Count = fixed.Email_Sent - fixed.Bounce_Count;

        return fixed;
      })
      .concat(paddingDays);
  }

  queries(account: ProviderAccount) {
    return [{site_id: account.id}];
  }
}
