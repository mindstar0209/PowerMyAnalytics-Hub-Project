import {FacebookAdsConnector} from './facebook_ads.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('FacebookAds Connector', () => {
  const context: any = {
    connector: new FacebookAdsConnector(database(), firestore(), auth(), storage()),
    accountId: 'facebook-831481303602318',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
