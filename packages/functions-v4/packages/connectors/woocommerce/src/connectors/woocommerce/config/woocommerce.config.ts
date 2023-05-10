import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {WooCommerceAccount} from '../../../woocommerce.account';

export class WooCommerceConnectorConfig extends ConnectorConfig {
  async config(account: WooCommerceAccount) {
    // TODO: Add config
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [
          {label: '>> Completed, Pending and Processing (Recommended)', value: 'completed,pending,processing'},
        ].concat(
          woocommerce_config_1.wooCommerceOrderStatuses.map(s => ({
            label: (0, readable_name_1.readableName)(s),
            value: s,
          }))
        ),
      },
    ];
  }
}
