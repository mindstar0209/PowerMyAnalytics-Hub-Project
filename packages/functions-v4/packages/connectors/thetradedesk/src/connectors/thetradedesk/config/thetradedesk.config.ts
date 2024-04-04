import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TheTradeDeskAccount} from '../../../thetradedesk.account';
import {accountsService} from '@pma-functions/core/src/services';
import {TheTradeDeskAPIClient} from '../../../api/thetradedesk.api';
import {ConfigItem} from '@pma/shared/types/connector';
import {md5} from 'js-md5';

export class TheTradeDeskConnectorConfig extends ConnectorConfig {
  mainKeys = ['advertiser_id'];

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
        schedulerId = await client.createSchedulerReport(advertisersIds);
        console.log('schedulerId', schedulerId);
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
