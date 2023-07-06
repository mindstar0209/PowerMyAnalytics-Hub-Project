import {AmazonMwsConnector} from './amazonmws.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('AmazonMws Connector', () => {
  const context: any = {
    connector: new AmazonMwsConnector(database(), firestore(), auth()),
    accountId: 'amazonmws-A21J0N0ZYP0SZ9', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
