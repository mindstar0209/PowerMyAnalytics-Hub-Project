import {DateRange} from '@pma/shared/interfaces/date-range';
import {DataResponse} from '@pma-functions/connectors-base/src/data-response/data-response';
import {ShipStationAccount} from '../../../shipstation.account';
import {
  ShipStationOrdersAndLineItemsReport,
  ShipStationOrdersAndLineItemsReportConfig,
} from './orders_and_line_items.report';
import {Dictionary} from 'firebase-admin/lib/utils/jwt';
import {ProviderAccount} from '@pma/shared/types/account';

export type ShipStationOrdersDimensionsReportConfig = ShipStationOrdersAndLineItemsReportConfig;

export class ShipStationOrdersDimensionsReport extends ShipStationOrdersAndLineItemsReport {
  type = 'orders_dimensions';
  isCache = true;

  parent = new ShipStationOrdersAndLineItemsReport();

  async report(account: ShipStationAccount, dateRange: DateRange, config: ShipStationOrdersDimensionsReportConfig) {
    const report = await super.report(account, dateRange, config);
    return new DataResponse(report.data.orders_dimensions, report.extras);
  }

  queries(account: ShipStationAccount) {
    return [];
  }

  reportQueries(account: ProviderAccount): Dictionary[] {
    return [{account_id: account.id}];
  }
}
