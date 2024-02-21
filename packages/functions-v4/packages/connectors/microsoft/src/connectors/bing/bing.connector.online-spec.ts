import {BingConnector} from './bing.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Bing Connector', () => {
  const context: any = {
    connector: new BingConnector(database(), firestore(), auth(), storage()),
    accountId: 'bing-94001157',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
