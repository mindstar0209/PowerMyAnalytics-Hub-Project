import {EbayConnector} from './ebay.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Ebay Connector', () => {
  const context: any = {
    connector: new EbayConnector(database(), firestore(), auth()),
    accountId: 'ebay-greekinternetmarket', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
