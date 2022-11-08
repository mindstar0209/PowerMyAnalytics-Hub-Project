import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShopifyAccount} from '../../../shopify.account';

export class ShopifyConnectorConfig extends ConnectorConfig {
  async config(account: ShopifyAccount) {
    // TODO: Add config
    if (isTasker) {
      // check account keys
      await this.provider.account(account.token);
    }
    // By default, there is no config per account
    return [];
  }

  getName(account: ShopifyAccount, config: any) {
    // TODO

    return account.token.shop_id; // The identifier of the store (unique shop name)
  }
}
