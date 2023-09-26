import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {TwitterAccount} from '../../../twitter.account';

export class TwitterConnectorConfig extends ConnectorConfig {
  async config(account: TwitterAccount) {
    // TODO: Add config
    const adAccount = await this.adAccount(account);
    if (adAccount) {
      await services_1.accountsService.update(this.provider.id(account), {adAccount});
    }
    return super.accountConfig(account);
  }
}
