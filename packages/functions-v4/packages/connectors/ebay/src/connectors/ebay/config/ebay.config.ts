import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {EbayAccount} from '../../../ebay.account';

export class EbayConnectorConfig extends ConnectorConfig {
  async config(account: EbayAccount) {
    // TODO: Add config
    if (isTasker) {
      // check account keys
      await this.provider.account(account.token);
    }
    // By default, there is no config per account
    return [];
  }
}
