import {ShopifyConnector} from './shopify.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Shopify Connector', () => {
  const context: any = {
    connector: new ShopifyConnector(database(), firestore(), auth(), storage()),
    accountId: 'shopify-27000635501',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
