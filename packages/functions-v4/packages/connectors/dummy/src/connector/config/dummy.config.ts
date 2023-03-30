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
        helpText: 'To get consistent sample data, enter a unique number.',
      },
      {
        type: 'TEXTINPUT',
        name: 'magnitude',
        displayName: 'Magnitude (optional) %',
        helpText: 'To adjust sample size, enter a percentage <100% to reduce or >100% to increase.',
      },
      {
        type: 'INFO_LIST',
        name: 'dummyInstructions',
        displayName: 'For more information about sample data follow https://www.powermyanalytics.com/sample-data',
      },
    ];
    return items;
  }
}
