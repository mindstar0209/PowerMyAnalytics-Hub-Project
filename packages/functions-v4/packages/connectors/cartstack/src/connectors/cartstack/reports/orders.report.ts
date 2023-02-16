import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {CartStackAccount} from '../../../cartstack.account';
import {CartStackAuth} from '../../../auth/cartstack.auth';
import {ProviderAccount} from '@pma/shared/types/account';
import {toShortISO} from '@pma/shared/utils/date/date';

export type CartStackOrdersReportConfig = ReportDataConfig;

export class CartStackOrdersReport extends ConnectorReport<CartStackAccount, CartStackOrdersReportConfig> {
  type = 'orders';
  dataAvailabilityDescription =
    'can fetch 1 years back in chunks of 365 ,https://help.cartstack.com/article/125-data-api';
  dataAvailabilityDays = {start: 0, end: 365};

  async report(account: CartStackAccount, dateRange: DateRange, config: CartStackOrdersReportConfig) {
    const client = CartStackAuth.getClient(account);

    const orders = await client.ordersReport(dateRange);

    // generate null rows for dates that not in the report
    const paddingDays: any[] = [{date: toShortISO(dateRange.start)}, {date: toShortISO(dateRange.end)}];

    return orders
      .map(order => ({
        email_address: order['Email Address'],
        date: order['Recovery Date'],
        order_amount: order['Order Amount'],
      }))
      .concat(paddingDays);
  }

  queries(account: ProviderAccount) {
    return [{site_id: account.id}];
  }
}
