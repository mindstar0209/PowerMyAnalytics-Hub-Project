import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShipStationAccount} from '../../../shipstation.account';
import {
  ShipStationOrdersAndLineItemsReport,
  ShipStationOrdersAndLineItemsReportConfig,
} from './orders_and_line_items.report';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {ProviderAccount} from '@pma/shared/types/account';
import {orderStatusReportFilter} from '../config/shipstation.config';

export interface ShipStationLineItemsReportConfig extends ShipStationOrdersAndLineItemsReportConfig {
  orderStatus?: string | string[];
}

export class ShipStationLineItemsReport extends ShipStationOrdersAndLineItemsReport {
  type = 'line_items';
  isCache = true;

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

  parent = new ShipStationOrdersAndLineItemsReport();

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationLineItemsReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.line_items, report.extras);
  }

  queries(account: ShipStationAccount) {
    return [];
  }

  reportQueries(account: ProviderAccount): Dictionary[] {
    return [{account_id: account.id}];
  }

  filters(config: ShipStationLineItemsReportConfig) {
    return orderStatusReportFilter(config.orderStatus!);
  }
}
