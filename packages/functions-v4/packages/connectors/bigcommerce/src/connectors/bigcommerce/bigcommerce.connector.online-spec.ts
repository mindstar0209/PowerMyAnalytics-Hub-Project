import {BigCommerceConnector} from './bigcommerce.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('BigCommerce Connector', () => {
  const context: any = {
    connector: new BigCommerceConnector(database(), firestore(), auth(), storage()),
    accountId: 'bigcommerce-793jdx792l',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
