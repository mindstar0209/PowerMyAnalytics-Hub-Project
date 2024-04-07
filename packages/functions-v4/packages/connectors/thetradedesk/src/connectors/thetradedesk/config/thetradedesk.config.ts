import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {accountsService} from '@pma-functions/core/src/services';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {md5} from 'js-md5';

export class TheTradeDeskConnectorConfig extends ConnectorConfig {
  mainKeys = ['advertiser_id'];

  getName(account: TheTradeDeskAccount, config: any) {
    const accounts = account.advertisers ?? [];
    const adAccount = accounts.find(a => a.id === config.advertiser_id);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return adAccount.name;
  }

  async config(account: TheTradeDeskAccount, live = false) {
    const client = new TheTradeDeskAPIClient(account);

    let advertisers = account.advertisers ?? [];
    if (live ?? advertisers) {
      advertisers = await client.getAdvertisers(account);
      const advertisersIds = advertisers.map((ad: any) => {
        return ad.id;
      });

      const advertisersIdsHash = md5(JSON.stringify(advertisersIds));
      let schedulerId = account.schedulerId;

      if (advertisersIdsHash !== account.advertisersIdHash || !schedulerId) {
        if (schedulerId) {
          await client.deleteSchedulerReport(schedulerId);
        }
        schedulerId = await client.createSchedulerReport(advertisersIds);
      }

      await accountsService.update(accountsService.id(account), {advertisersIdsHash, schedulerId, advertisers});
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
