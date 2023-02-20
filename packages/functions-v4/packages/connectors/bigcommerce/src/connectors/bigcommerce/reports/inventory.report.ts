import {DateRange} from '@pma/shared/interfaces/date-range';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {BigCommerceAccount} from '../../../bigcommerce.account';
import {BigCommerceAuth} from '../../../auth/bigcommerce.auth';
import {pick} from 'lodash';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export interface BigCommerceInventoryReportConfig extends ReportDataConfig {
  page?: number;
}

export class BigCommerceInventoryReport extends DateInvariantConnectorReport<
  BigCommerceAccount,
  BigCommerceInventoryReportConfig
> {
  type = 'inventory';

  dataAvailabilityDays = {start: 0, end: Infinity};

  async report(account: BigCommerceAccount, dateRange: DateRange, config: BigCommerceInventoryReportConfig) {
    const client = BigCommerceAuth.getClient(account);

    const inventory = await client.inventoryReport(dateRange, config.page);

    return inventory.map((datum: any) => {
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
  }

  queries(account: BigCommerceAccount): Dictionary[] {
    return [{store_id: account.id}];
  }
}
