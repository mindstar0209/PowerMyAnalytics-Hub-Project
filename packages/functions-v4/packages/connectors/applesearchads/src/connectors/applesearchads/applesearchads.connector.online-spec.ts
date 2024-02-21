import {AppleSearchAdsConnector} from './applesearchads.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('AppleSearchAds Connector', () => {
  const context: any = {
    connector: new AppleSearchAdsConnector(database(), firestore(), auth(), storage()),
    accountId: 'applesearchads-2982550',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
