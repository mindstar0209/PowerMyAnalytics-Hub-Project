import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShopifyConnector} from './connectors/shopify/shopify.connector';
import {ShopifyAuth} from './auth/shopify.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new ShopifyAuth();

const shopifyConnector = new ShopifyConnector(database(), firestore(), auth());
const shopifyConnectorScheduler = new ConnectorScheduler(shopifyConnector, database(), firestore(), storage());

export const shopify = {
  auth: providerAuth.exports(),

  shopify: {
    http: shopifyConnector.exports(),
    scheduler: shopifyConnectorScheduler.exports(),
  },
};
