import {WooCommerceConnector} from './woocommerce.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('WooCommerce Connector', () => {
  const context: any = {
    connector: new WooCommerceConnector(database(), firestore(), auth()),
    accountId: 'woocommerce-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
