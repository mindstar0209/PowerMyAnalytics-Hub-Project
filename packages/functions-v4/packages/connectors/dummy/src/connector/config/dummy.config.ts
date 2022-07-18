import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ConfigItem} from '@pma/shared/types/connector';

export class DummyConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: any) {
    console.log('GOT CONFIG', account);
    const item: ConfigItem = {
      type: 'TEXTINPUT',
      name: 'seed',
      displayName: 'Seed',
      helpText: 'Random seed for dummy data consistency',
    };
    return [item];
  }
}
