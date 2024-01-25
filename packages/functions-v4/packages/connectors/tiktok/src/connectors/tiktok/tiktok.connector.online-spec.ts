import {TikTokConnector} from './tiktok.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {TikTokAPIClient} from '../../api/tiktok.api';

TikTokAPIClient.rtdb = database();
describe('TikTok Connector', () => {
  const context: any = {
    connector: new TikTokConnector(database(), firestore(), auth(), storage()),
    accountId: 'tiktok-6822982777303794693',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
