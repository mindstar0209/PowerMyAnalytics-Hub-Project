import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {GoogleAccount} from '../../../google.account';
import {accountsService} from '@pma-functions/core/src/services';
import {GoogleSearchConsoleAggregationTypes, GoogleSearchConsoleSearchTypes} from '../constants';
import {GoogleAPIClient} from '../../../api/google.api';
import {ConfigItem} from '@pma/shared/types/connector';

export class GoogleSearchConsoleConnectorConfig extends ConnectorConfig {
  mainKeys = ['siteUrl'];

  async config(account: GoogleAccount) {
    const client = new GoogleAPIClient(account);

    const searchConsoleSites = await client.sites();
    await accountsService.update(accountsService.id(account), {searchConsoleSites});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.mainKeys[0],
        displayName: 'Sites',
        helpText: 'Select the site you want to report on',
        options: searchConsoleSites.map(a => ({label: a, value: a})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'aggregationType',
        displayName: 'Tables',
        helpText: 'Select the table you want to report on',
        options: Object.entries(GoogleSearchConsoleAggregationTypes).map(([key, value]) => ({
          label: key,
          value,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'searchType',
        displayName: 'Property Parameter',
        helpText: 'Select the property parameter you want to report on',
        options: Object.entries(GoogleSearchConsoleSearchTypes).map(([key, value]) => ({
          label: key,
          value,
        })),
      },
    ] as ConfigItem[];
  }

  getName(account: GoogleAccount, config: any) {
    return config[this.mainKeys[0]];
  }
}
