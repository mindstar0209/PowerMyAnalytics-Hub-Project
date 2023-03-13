import {BigcommerceConnector} from './bigcommerce.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Bigcommerce Connector', () => {
  const context: any = {
    connector: new BigcommerceConnector(database(), firestore(), auth()),
    accountId: 'bigcommerce-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
