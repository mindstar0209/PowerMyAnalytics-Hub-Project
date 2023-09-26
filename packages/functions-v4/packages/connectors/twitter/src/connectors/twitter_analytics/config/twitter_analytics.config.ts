import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TwitterAccount} from '../../../twitter.account';
import {accountsService} from '@pma-functions/core/src/services';
import {TwitterAPIClient} from '../../../api/twitter.api';

export class TwitterConnectorConfig extends ConnectorConfig {
  async config(account: TwitterAccount) {
    const adAccount = await this.adAccount(account);
    if (adAccount) {
      await accountsService.update(accountsService.id(account), {adAccount});
    }
    return super.config(account);
  }

  async adAccount(account: TwitterAccount) {
    const client = new TwitterAPIClient(account);

    const adAccounts = await client.accounts();

    // search for ad account that promotes this twitter account
    for (const adAccount of adAccounts) {
      const promotableUsers = await client.promotableUsers(adAccount.id);

      const isPromoted = promotableUsers.some((u: any) => u.user_id === account.id);
      if (isPromoted) {
        return adAccount.id;
      }
    }

    return undefined;
  }
}
