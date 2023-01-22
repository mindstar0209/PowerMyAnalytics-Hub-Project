import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShipStationAccount} from '../../../shipstation.account';
import {accountsService} from '@pma-functions/core/src/services';
import {ShipStationAPIClient} from '../../../api/shipstation.api';
import {readableName} from '@pma/shared/utils/snake-to-camel/readable-name';
import {ConfigItem} from '@pma/shared/types/connector';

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

    const stores = await client.buildStores();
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
