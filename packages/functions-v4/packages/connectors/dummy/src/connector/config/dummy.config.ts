import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ConfigItem} from '@pma/shared/types/connector';

export class DummyConnectorConfig extends ConnectorConfig {
  isCurrencySupported = true;

  async config(account: any) {
    const items: ConfigItem[] = [
      {
        type: 'TEXTINPUT',
        name: 'seed',
        displayName: 'Seed (optional)',
        helpText: 'Enter a number for consistent sample data. Leave blank for random data on each refresh.',
      },
      {
        type: 'TEXTINPUT',
        name: 'magnitude',
        displayName: 'Magnitude (optional)',
        helpText: 'Enter a number for consistent sample data. Leave blank for random data on each refresh.',
      },
    ];
    return items;
  }
}
