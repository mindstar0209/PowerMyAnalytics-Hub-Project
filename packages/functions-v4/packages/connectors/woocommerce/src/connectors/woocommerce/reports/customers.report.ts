import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {WooCommerceAuth} from '../../../auth/woocommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export type WooCommerceCustomersReportConfig = ReportDataConfig;

export class WooCommerceCustomersReport extends LifetimeConnectorReport<
  WooCommerceAccount,
  WooCommerceCustomersReportConfig
> {
  type = 'customers';

  isLive = false; // no live report requests because it crashes clients server

  dataAvailabilityDays = {start: 0, end: Infinity};

  dateColumns = ['date_created'];
  groupKeys = ['customer_id', 'siteId'];

  async report(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceCustomersReportConfig) {
    const client = WooCommerceAuth.getClient(account);

    const otherParams: any = {
      per_page: 100,
      page: config.page || 1,
    };

    const customers = await client.customersReport(otherParams);

    const report = customers.data.map((datum: any) => {
      const customerData: any = pick(datum, [
        'date_created',
        'date_modified',
        'email',
        'first_name',
        'last_name',
        'username',
        'is_paying_customer',
      ]);

      customerData.date = customerData.date_created;
      customerData.customer_id = datum.id;
      customerData.customer_full_name = `${datum.first_name} ${datum.last_name}`;

      return customerData;
    });

    return new DataResponse(report, customers.extras, account.timezone);
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
  // TODO: ASK Amichay if it needed
  // reportQueries(account: WooCommerceAccount): Dictionary[] {
  //   return [];
  // }
}
