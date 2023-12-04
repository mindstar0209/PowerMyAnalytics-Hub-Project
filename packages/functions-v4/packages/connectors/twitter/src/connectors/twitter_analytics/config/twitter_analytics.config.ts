import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TwitterAccount} from '../../../twitter.account';
import {TwitterAPIClient} from '../../../api/twitter.api';
import {accountsService} from '@pma-functions/core/src/services';

export class TwitterConnectorConfig extends ConnectorConfig {
  async config(account: TwitterAccount) {
    const adAccounts = await this.adAccounts(account);

    await accountsService.update(accountsService.id(account), {adAccounts});
    return [];
  }

  async adAccounts(account: TwitterAccount) {
    const client = new TwitterAPIClient(account);

    const adAccounts = (await client.accounts()).filter(
      account => account.approval_status === 'ACCEPTED' || account.approval_status === 'PAUSED'
    );

    return adAccounts.map(adAccount => ({ad_accountId: adAccount.id, name: adAccount.name}));
  }
}
