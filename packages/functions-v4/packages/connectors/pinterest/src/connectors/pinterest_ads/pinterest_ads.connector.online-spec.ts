import {PinterestAdsConnector} from './pinterest_ads.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('PinterestAds Connector', () => {
  const context: any = {
    connector: new PinterestAdsConnector(database(), firestore(), auth(), storage()),
    accountId: 'pinterest-584623732786601569',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
