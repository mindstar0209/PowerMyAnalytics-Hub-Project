import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WoocommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WoocommerceOrdersLineItemsReport, WoocommerceOrdersLineItemsReportConfig} from './orders_line_items.report';

export type WoocommerceOrdersDimensionsReportConfig = WoocommerceOrdersLineItemsReportConfig;

export class WoocommerceOrdersDimensionsReport extends WoocommerceOrdersLineItemsReport {
  isCache = true;

  type = 'orders_dimensions';

  isDateRangeExclusive = true;

  joins = {
    customers: {
      isUnique: true,
      keys: ['customer_id', 'siteId'],
    },
  };

  async report(account: WoocommerceAccount, dateRange: DateRange, config: WoocommerceOrdersDimensionsReportConfig) {
    const orders_dimensions = await super.report(account, dateRange, config);

    return new DataResponse(orders_dimensions.data.orders_dimensions, orders_dimensions.extras);
  }

  queries(account: WoocommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WoocommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
