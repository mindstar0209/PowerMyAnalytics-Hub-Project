import {BaseShopifyOrdersAndLineItemsReport} from './_baseOrdersAndLineItemsReport';
import {ShopifyAccount} from '../../../shopify.account';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {ShopifyBaseReportConfig} from './_base.report';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class ShopifyLineItemsReport extends BaseShopifyOrdersAndLineItemsReport {
  type = 'line_items';

  joins = {
    orders_dimensions: {isUnique: true, keys: ['order_id']},
    inventory: {isUnique: true, keys: ['product_id']},
    inventory_variations: {isUnique: true, keys: ['product_id', 'sku']},
  };
  parent = new BaseShopifyOrdersAndLineItemsReport();

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const report = await super.report(account, dateRange, config);

    return new DataResponse(report.data.line_items, report.extras);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount): Dictionary[] {
    return super.queries(account);
  }
}
