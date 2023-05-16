import {TikTokConnector} from './tiktok.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('TikTok Connector', () => {
  const context: any = {
    connector: new TikTokConnector(database(), firestore(), auth()),
    accountId: 'tiktok-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
