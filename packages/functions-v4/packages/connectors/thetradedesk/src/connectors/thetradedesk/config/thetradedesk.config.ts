import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {accountsService} from '@pma-functions/core/src/services';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {ConfigItem} from '@pma/shared/types/connector';

export class TheTradeDeskConnectorConfig extends ConnectorConfig {
  mainKeys = ['advertiser_id'];

  async config(account: TheTradeDeskAccount, live = false) {
    const client = new TheTradeDeskAPIClient(account);

    let advertisers = account.advertisers ?? [];
    if (live ?? advertisers) {
      advertisers = await client.getAdvertisers(account);
      await accountsService.update(accountsService.id(account), {advertisers});
    }
    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'advertiser_id',
        displayName: 'Advertisers',
        helpText: 'Select the advertisers you want to report on',
        options: advertisers.map(a => ({label: a.name, value: a.id})),
      } as ConfigItem,
    ];
  }
}
