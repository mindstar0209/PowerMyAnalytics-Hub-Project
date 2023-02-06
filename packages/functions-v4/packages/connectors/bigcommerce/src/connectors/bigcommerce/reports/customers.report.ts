import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {LifetimeConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import * as fs from 'fs';

export type BigCommerceCustomersReportConfig = ReportDataConfig;

export class BigCommerceCustomersReport extends LifetimeConnectorReport<
  BigCommerceAccount,
  BigCommerceCustomersReportConfig
> {
  type = 'customers';
  mainKey = 'store_id';

  //   dataAvailabilityDescription = ''; // TODO remove if default
  //   dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default
  //   snapshotDateColumn = 'date'; // TODO remove if default
  //   dateColumns = ['date_created']; // TODO remove if default
  groupKeys = ['customer_id'];

  maxReportDays = Infinity;

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceCustomersReportConfig) {
    const client = BigCommerceAuth.getClient(account);
    // no idea why, but we want to be bug comaptible with the old connector
    if (config.fields) {
      return new DataResponse([]);
    }
    if (config.type !== 'customers') {
      return new DataResponse([]);
    }
    // let req, res: any, report: any[];
    const otherParams: any = {
      limit: 250,
      page: config.page || 1,
    };

    const request = await client.customersReport(config.type, otherParams);
    const res = request.data;

    console.log('request response =>', res);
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
      customerData.customer_full_name = datum.first_name + ' ' + datum.last_name;

      return customerData;
    });
    console.log('Customers report request =>', request);
    fs.writeFileSync('./src/connectors/bigcommerce/reports/test-assets/customers.json', JSON.stringify(report));

    return new DataResponse(report, report.extras).tz(account.timezone);
  }

  queries(account: BigCommerceAccount) {
    return super.queries(account);
  }
}
