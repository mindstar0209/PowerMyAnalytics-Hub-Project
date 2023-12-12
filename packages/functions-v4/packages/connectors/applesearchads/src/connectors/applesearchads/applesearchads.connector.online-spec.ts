import {AppleSearchAdsConnector} from './applesearchads.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('AppleSearchAds Connector', () => {
  const context: any = {
    connector: new AppleSearchAdsConnector(database(), firestore(), auth()),
    accountId: 'applesearchads-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
