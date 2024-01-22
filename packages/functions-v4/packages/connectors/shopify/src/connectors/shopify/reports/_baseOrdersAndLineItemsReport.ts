import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShopifyAccount} from '../../../shopify.account';
import {ShopifyBaseReportConfig} from './_base.report';
import {ConnectorReport} from '@pma-functions/connectors-base/src/connector/report/connector.report';
import {ShopifyAuth} from '../../../auth/shopify.auth';

export class BaseShopifyOrdersAndLineItemsReport extends ConnectorReport {
  type = 'base_orders_and_line_items';

  isOverrideDb = false;
  isDateRangeExclusive = true;
  maxReportDays = Infinity;
  isCache = false;

  buildData(data: any): any {
    return new DataResponse([]);
  }

  async report(account: ShopifyAccount, dateRange: DateRange, config: ShopifyBaseReportConfig): Promise<DataResponse> {
    const client = ShopifyAuth.getClient(account);

    const ordersAndLineItems = await client.ordersAndLineItemsRequest(dateRange);

    const report = this.buildData(ordersAndLineItems);

    return new DataResponse(report, []);
  }

  queries(account: ShopifyAccount) {
    return [{shop_id: account.id}];
  }
}
