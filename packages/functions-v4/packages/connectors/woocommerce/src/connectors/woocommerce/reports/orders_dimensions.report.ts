import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {WooCommerceAccount} from '../../../woocommerce.account';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {WooCommerceOrdersLineItemsReport, WooCommerceOrdersLineItemsReportConfig} from './orders_line_items.report';

export type WooCommerceOrdersDimensionsReportConfig = WooCommerceOrdersLineItemsReportConfig;

export class WooCommerceOrdersDimensionsReport extends WooCommerceOrdersLineItemsReport {
  type = 'orders_dimensions';

  isCache = true;

  parent = new WooCommerceOrdersLineItemsReport();

  joins = {customers: {isUnique: true, keys: ['customer_id', 'siteId']}};

  async report(account: WooCommerceAccount, dateRange: DateRange, config: WooCommerceOrdersDimensionsReportConfig) {
    const report = await super.report(account, dateRange, config);

    return new DataResponse(report.data.orders_dimensions, report.extras);
  }

  queries(account: WooCommerceAccount): Dictionary[] {
    return [];
  }

  reportQueries(account: WooCommerceAccount): Dictionary[] {
    return [{siteId: account.id}];
  }
}
