import {BaseShopifyOrdersAndLineItemsReport} from './_baseOrdersAndLineItemsReport';
import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyBaseReportConfig} from './_base.report';
import {ShopifyAccount} from '../../../shopify.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';

export class ShopifyOrdersReport extends BaseShopifyOrdersAndLineItemsReport {
  type = 'orders';

  joins = {orders_dimensions: {isUnique: true, keys: ['order_id']}};
  parent = new BaseShopifyOrdersAndLineItemsReport();

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig) {
    const report = await super.report(account, dateRange, config);

    return new DataResponse(report.data.orders, report.extras);
  }

  queries(account: ShopifyAccount) {
    return [];
  }

  reportQueries(account: ShopifyAccount): Dictionary[] {
    return super.queries(account);
  }
}
