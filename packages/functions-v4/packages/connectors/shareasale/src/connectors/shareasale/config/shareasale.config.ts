import {ConnectorConfig} from '@pma-functions/connectors-base/src/connector/config/connector.config';
import {ShareASaleAccount} from '../../../shareasale.account';
import {ShareASaleAuth} from '../../../auth/shareasale.auth';

export class ShareASaleConnectorConfig extends ConnectorConfig {
  async config(account: ShareASaleAccount, live = false) {
    if (live) {
      const client = ShareASaleAuth.getClient(account);
      await client.verifyCredentials(); // under strict rate limit of 200 requests per month
    }

    return [];
  }
}
