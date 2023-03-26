import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ReportDataConfig} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';
import {DateInvariantConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {pick} from 'lodash';
import {WoocommerceAuth} from '../../../auth/woocommerce.auth';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export type WoocommerceInventoryReportConfig = ReportDataConfig;

export class WoocommerceInventoryReport extends DateInvariantConnectorReport<
  WoocommerceAccount,
  WoocommerceInventoryReportConfig
> {
  type = 'inventory';

  groupKeys = ['product_id', 'siteId'];

  dataAvailabilityDescription = ''; // TODO remove if default
  dataAvailabilityDays = {start: 0, end: Infinity}; // TODO remove if default;

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceInventoryReportConfig) {
    const client = WoocommerceAuth.getClient(account);

    //     let req, res, report;
    // const otherParams = {
    //   per_page: 100,
    //   page: config.page || 1,
    // };
    // // no live report live requests because it crash clients server
    // if (config.fields) {
    //     return new DataResponse([]);
    // }

    const req = await client.inventoryReport(config.page);

    const report = req.data.map((datum: any) => {
      const productData: any = pick(datum, [
        'slug',
        'permalink',
        'date_created',
        'date_modified',
        'type',
        'short_description',
        'sku',
        'price',
        'regular_price',
        'sale_price',
        'total_sales',
        'stock_quantity',
        'stock_status',
      ]);
      productData.product_id = datum.id;
      productData.product_name = datum.name;
      productData.product_status = datum.status;
      if (datum.images.length > 0) {
        productData.image = datum.images[0].src;
      }
      if (datum.tags.length > 0) {
        productData.tags = datum.tags.map((tag: any) => tag.name).join(', ');
      }
      if (datum.categories.length > 0) {
        productData.categories = datum.categories.map((category: any) => category.name).join(', ');
        productData.categoriesIds = datum.categories.map((category: any) => category.id).join(', ');
      }
      return productData;
    });
    return new DataResponse(report, req.extras, account.timezone);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
