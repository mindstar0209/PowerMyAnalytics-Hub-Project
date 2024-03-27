import {ShopifyConnector} from './shopify.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShopifyAPIClient} from '../../api/shopify.api';

ShopifyAPIClient.rtdb = database();

describe('Shopify Connector', () => {
  const context: any = {
    connector: new ShopifyConnector(database(), firestore(), auth(), storage()),
    accountId: 'shopify-75330617626',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
