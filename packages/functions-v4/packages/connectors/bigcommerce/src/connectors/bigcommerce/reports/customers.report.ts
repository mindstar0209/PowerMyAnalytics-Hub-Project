import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {BigCommerceBaseReportConfig} from './_base.report';

export interface BigCommerceCustomersReportConfig extends BigCommerceBaseReportConfig {
  page?: number;
}

export class BigCommerceCustomersReport extends LifetimeConnectorReport<
  BigCommerceAccount,
  BigCommerceCustomersReportConfig
> {
  type = 'customers';
  groupKeys = ['customer_id'];
  maxReportDays = Infinity;
  dateColumns = ['date_created'];

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceCustomersReportConfig) {
    const client = BigCommerceAuth.getClient(account);

    const request = await client.customersReport(dateRange, config);
    const res = request.data;

    const report = res.map((datum: any) => {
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

    return new DataResponse(report, report.extras);
  }

  queries(account: BigCommerceAccount): Dictionary[] {
    return [{['store_id']: account.id}];
  }
}
