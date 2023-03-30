import {WoocommerceConnector} from './woocommerce.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Woocommerce Connector', () => {
  const context: any = {
    connector: new WoocommerceConnector(database(), firestore(), auth()),
    accountId: 'woocommerce-realconservera-com',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
