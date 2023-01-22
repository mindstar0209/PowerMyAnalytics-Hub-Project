import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShipStationAccount} from '../../../shipstation.account';
import {
  ShipStationOrdersAndLineItemsReport,
  ShipStationOrdersAndLineItemsReportConfig,
} from './orders_and_line_items.report';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {ProviderAccount} from '@pma/shared/types/account';

export type ShipStationLineItemsReportConfig = ShipStationOrdersAndLineItemsReportConfig;

export class ShipStationLineItemsReport extends ShipStationOrdersAndLineItemsReport {
  type = 'line_items';
  isCache = true;

  joins = {orders_dimensions: {isUnique: true, keys: ['orderId', 'account_id']}};

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationLineItemsReportConfig) {
    const lineItems = await super.report(account, dateRange, config);
    return new DataResponse(lineItems.data.line_items, lineItems.extras);
  }

  queries(account: ShipStationAccount) {
    return [];
  }

  reportQueries(account: ProviderAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
