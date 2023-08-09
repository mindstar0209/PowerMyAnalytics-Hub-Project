import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {GoogleAccount} from '../../../google.account';

export class GoogleSearchConsoleConnectorConfig extends ConnectorConfig {
  mainKeys = ['siteUrl'];

  async config(account: GoogleAccount) {
    // TODO: Add config
    this.provider.verifyScopes(account, this.type, this.wwwConnectorId, this.title);
    const accounts = await this.accounts(account.token);
    await services_1.accountsService.update(this.provider.id(account), {searchConsoleSites: accounts});
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: this.configMainKey,
        displayName: 'Sites',
        helpText: 'Select the site you want to report on',
        options: accounts.map(a => ({label: a, value: a})),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'aggregationType',
        displayName: 'Tables',
        helpText: 'Select the table you want to report on',
        options: Object.entries(google_config_1.GoogleSearchConsoleAggregationTypes).map(([key, value]) => ({
          label: key,
          value,
        })),
      },
      {
        type: 'SELECT_SINGLE',
        name: 'searchType',
        displayName: 'Property Parameter',
        helpText: 'Select the property parameter you want to report on',
        options: Object.entries(google_config_1.GoogleSearchConsoleSearchTypes).map(([key, value]) => ({
          label: key,
          value,
        })),
      },
    ];
  }

  getName(account: GoogleAccount, config: any) {
    // TODO

    return config[this.configMainKey];
  }
}
