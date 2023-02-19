import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShipStationAccount} from '../../../shipstation.account';
import {accountsService} from '@pma-functions/core/src/services';
import {ShipStationAPIClient} from '../../../api/shipstation.api';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ConfigItem} from '@pma/shared/types/connector';
import {ReportFilters} from '@pma-functions/connectors-base/src/connector/reporter/connector.reporter';

export class ShipStationConnectorConfig extends ConnectorConfig {
  async config(account: ShipStationAccount) {
    const client = new ShipStationAPIClient(account);

    const orderStatuses = [
      'awaiting_payment',
      'awaiting_shipment',
      'pending_fulfillment',
      'shipped',
      'on_hold',
      'cancelled',
    ];

    const stores = await client.stores();
    await accountsService.update(accountsService.id(account), {stores});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'orderStatus',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: orderStatuses.map(s => ({
          label: readableName(s),
          value: s,
        })),
      } as ConfigItem,
    ];
  }
}

//  TODO: @Fiodor ask @Snir about usage of this function
export function orderStatusReportFilter(orderStatus: string | string[]): ReportFilters | undefined {
  // config could be an array (Sheets) or a string (DS)
  const status = Array.isArray(orderStatus) ? orderStatus.join(',') : orderStatus;
  if (!status) {
    return undefined;
  }

  const statuses = new Set(status.split(','));
  return {
    behaviorIncludeExclude: 'include',
    behaviorAndOr: 'and',
    conditions: [
      {
        field: 'orderStatus',
        operator: 'in',
        value: [...statuses],
      },
    ],
  };
}
