import {FacebookAdsConnector} from './facebook_ads.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('FacebookAds Connector', () => {
  const context: any = {
    connector: new FacebookAdsConnector(database(), firestore(), auth()),
    accountId: 'facebook-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
