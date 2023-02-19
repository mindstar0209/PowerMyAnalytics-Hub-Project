import {DateRange} from '@pma/shared/interfaces/date-range';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export interface BigCommerceCustomersReportConfig extends ReportDataConfig {
  page?: number;
}

export class BigCommerceCustomersReport extends LifetimeConnectorReport<
  BigCommerceAccount,
  BigCommerceCustomersReportConfig
> {
  type = 'customers';

  dateColumns = ['date_created'];
  groupKeys = ['customer_id'];

  maxReportDays = Infinity;

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceCustomersReportConfig) {
    const client = BigCommerceAuth.getClient(account);

    // // no data for this report page not provided
    // if(!config.page){
    //   return new DataResponse([]);
    // }

    // TODO: @Fiodor change usage same as orders report ? >>>-----> ordersReport(dateRange, config.page)
    const customers = await client.customersReport(dateRange, config);

    // TODO: @Fiodor explain why use map on DataResponse, instead of reading .data.map

    // TODO: @Fiodor currently getting errors: this.data.map is not a function => TypeError: this.data.map is not a function from extended tests
    return customers.map((datum: any) => {
      const customerData: any = pick(datum, [
        'email',
        'first_name',
        'last_name',
        'company',
        'phone',
        'date_modified',
        'date_created',
      ]);

      customerData.date = datum.date_created;
      customerData.customer_id = datum.id;
      customerData.customer_full_name = `${datum.first_name} ${datum.last_name}`;

      return customerData;
    });
  }

  queries(account: BigCommerceAccount): Dictionary[] {
    return [{store_id: account.id}];
  }
}
