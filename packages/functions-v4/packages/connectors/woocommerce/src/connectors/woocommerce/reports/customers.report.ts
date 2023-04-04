import {DateRange} from '@pma/shared/interfaces/date-range';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';

export type WoocommerceCustomersReportConfig = ReportDataConfig;

export class WoocommerceCustomersReport extends LifetimeConnectorReport<
  WoocommerceAccount,
  WoocommerceCustomersReportConfig
> {
  type = 'customers';

  isLive = false; // no live report live requests because it crash clients server

  dataAvailabilityDays = {start: 0, end: Infinity};

  snapshotDateColumn = 'date';

  dateColumns = ['date_created'];

  groupKeys = ['customer_id'];

  maxReportDays = Infinity;

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceCustomersReportConfig) {
    const client = WoocommerceAuth.getClient(account);

    const otherParams: any = {
      per_page: 100,
      page: config.page || 1,
    };

    const customers = await client.customersReport(config.page, otherParams);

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

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }

  reportQueries(account: WoocommerceAccount): Dictionary[] {
    return [];
  }
}
