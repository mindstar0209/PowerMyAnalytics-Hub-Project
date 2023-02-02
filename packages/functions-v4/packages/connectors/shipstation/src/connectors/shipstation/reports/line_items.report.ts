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

export type ShipStationLineItemsReportConfig = ShipStationOrdersAndLineItemsReportConfig;

export class ShipStationLineItemsReport extends ShipStationOrdersAndLineItemsReport {
  type = 'line_items';
  isCache = true;

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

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

  filters(config: any) {
    return orderStatusReportFilter(config.orderStaus);
  }
}
