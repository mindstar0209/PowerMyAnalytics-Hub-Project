import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {CartStackAccount} from '../../../cartstack.account';
import {CartStackAuth} from '../../../auth/cartstack.auth';

export class CartStackConnectorConfig extends ConnectorConfig {
  async config(account: CartStackAccount) {
    const client = CartStackAuth.getClient(account);

    // check account keys
    await client.me();

    return [];
  }
}
