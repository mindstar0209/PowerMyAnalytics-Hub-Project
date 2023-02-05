import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {BigCommerceAccount} from '../../../bigcommerce.account';

export class BigCommerceConnectorConfig extends ConnectorConfig {
  async config(account: BigCommerceAccount) {
    // TODO: Add config
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'status',
        displayName: 'Optional - Order Status Filter',
        helpText: 'Select the order statuses you want to report on',
        options: [{label: '>> Completed and Pending (Recommended)', value: 'Completed,Pending'}].concat(
          bigcommerce_config_1.bigCommerceOrderStatuses.map(s => ({
            label: (0, readable_name_1.readableName)(s),
            value: s,
          }))
        ),
      },
    ];
  }
}
