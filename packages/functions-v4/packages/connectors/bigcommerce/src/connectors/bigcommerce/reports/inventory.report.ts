import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import fs from 'fs';

export type BigCommerceInventoryReportConfig = ReportDataConfig;

export class BigCommerceInventoryReport extends DateInvariantConnectorReport<
  BigCommerceAccount,
  BigCommerceInventoryReportConfig
> {
  type = 'inventory';

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceInventoryReportConfig) {
    const client = BigCommerceAuth.getClient(account);
    // no idea why, but we want to be bug comaptible with the old connector
    if (config.fields) {
      return new DataResponse([]);
    }
    if (config.type !== 'inventory') {
      return new DataResponse([]);
    }
    // let req, res: any, report: any[];
    const otherParams: any = {
      limit: 250,
      page: config.page || 1,
    };

    const req = await client.inventoryReport(config.type, otherParams);
    const res = req.data.data;
    const report = res.map((datum: any) => {
      const productData: any = pick(datum, [
        'name',
        'type',
        'sku',
        'description',
        'price',
        'cost_price',
        'retail_price',
        'sale_price',
        'is_free_shipping',
        'availability',
        'condition',
        'view_count',
        'gtin',
        'mpn',
        'reviews_rating_sum',
        'reviews_count',
        'total_sold',
        'date_modified',
      ]);

      productData.product_id = datum.id;
      productData.stock_quantity = datum.inventory_level;
      return productData;
    });

    console.log('Inventory report result =>', report);
    fs.writeFileSync('./src/connectors/bigcommerce/reports/test-assets/inventory.json', JSON.stringify(report));

    return new DataResponse(report, req.extras).tz(account.timezone);
  }

  queries(account: BigCommerceAccount) {
    return super.queries(account);
  }
}
