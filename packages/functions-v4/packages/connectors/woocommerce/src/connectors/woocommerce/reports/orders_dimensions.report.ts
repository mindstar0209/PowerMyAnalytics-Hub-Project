import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WooCommerceOrdersLineItemsReport, WooCommerceOrdersLineItemsReportConfig} from './orders_line_items.report';

export type WooCommerceOrdersDimensionsReportConfig = WooCommerceOrdersLineItemsReportConfig;

export class WooCommerceOrdersDimensionsReport extends WooCommerceOrdersLineItemsReport {
  type = 'orders_dimensions';

  isCache = true;

  isDateRangeExclusive = true;

  joins = {customers: {isUnique: true, keys: ['customer_id', 'siteId']}};

  async report(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceOrdersDimensionsReportConfig) {
    const orders_dimensions = await super.report(account, dateRange, config);

    return new DataResponse(orders_dimensions.data.orders_dimensions, orders_dimensions.extras);
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
