import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShipStationAccount} from '../../../shipstation.account';

export class ShipStationConnectorConfig extends ConnectorConfig {
  async config(account: ShipStationAccount) {
    // TODO: Add config
    const stores = await this.stores(account.token);
    await services_1.accountsService.update(this.provider.id(account), {stores});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'orderStatus',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: shipstation_config_1.shipstationOrderStatuses.map(s => ({
          label: (0, readable_name_1.readableName)(s),
          value: s,
        })),
      },
    ];
  }
}
