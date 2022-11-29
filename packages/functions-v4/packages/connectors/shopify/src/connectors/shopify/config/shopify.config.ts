import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShopifyAccount} from '../../../shopify.account';

export class ShopifyConnectorConfig extends ConnectorConfig {
  getName(account: ShopifyAccount, config: any) {
    return account.token.shop_id; // The identifier of the store (unique shop name)
  }
}
