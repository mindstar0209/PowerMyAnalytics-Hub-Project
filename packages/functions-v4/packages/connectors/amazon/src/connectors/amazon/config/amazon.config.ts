import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {AmazonAdsAccount, AmazonAdsSubAccount} from '../../../amazon.account';
import {AmazonAPIClient} from '../../../api/amazon.api';
import {accountsService} from '@pma-functions/core/src/services';
import {ConfigItem} from '@pma/shared/types/connector';
import {amazonMWSMarketplaces} from '@pma-functions/connectors-amazonmws/src/connectors/amazonmws/constants';

export class AmazonConnectorConfig extends ConnectorConfig {
  mainKeys = ['profile_id'];

  private adAccountName(adAccount: AmazonAdsSubAccount) {
    return `${adAccount.name} - ${
      amazonMWSMarketplaces[adAccount.marketplaceId] ? amazonMWSMarketplaces[adAccount.marketplaceId].name : 'Unknown'
    } (${adAccount.id})`;
  }

  async config(account: AmazonAdsAccount) {
    const client = new AmazonAPIClient(account);
    const adAccounts = await client.profiles();
    await accountsService.update(accountsService.id(account), {profiles: adAccounts});

    return [
      {
        type: 'SELECT_MULTIPLE',
        name: 'profile_id',
        displayName: 'Accounts', // naming as in the UI
        helpText: 'Select the account you want to report on',
        options: adAccounts.map((a: any) => ({
          label: this.adAccountName(a),
          value: a.id,
        })),
      } as ConfigItem,
    ];
  }

  getName(account: AmazonAdsAccount, config: any) {
    const accounts = account.profiles || [];
    const adAccount = accounts.find(a => a.id === config['profile_id']);
    if (!adAccount) {
      return super.getName(account, config);
    }
    return this.adAccountName(adAccount);
  }
}
