import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {ShopifyConnector} from './connectors/shopify/shopify.connector';
import {ShopifyAuth} from './auth/shopify.auth';
import {ShopifyConnectorScheduler} from '@pma-functions/connectors-shopify/src/connectors/shopify/scheduler/shopify.scheduler';
import {ShopifyAPIClient} from './api/shopify.api';

ShopifyAPIClient.rtdb = database();

const providerAuth = new ShopifyAuth();

const shopifyConnector = new ShopifyConnector(database(), firestore(), auth(), storage());
const shopifyConnectorScheduler = new ShopifyConnectorScheduler(shopifyConnector, database('scheduler'), firestore(), storage());

export const shopify = {
  auth: providerAuth.exports(),

  http: shopifyConnector.exports(),
  scheduler: shopifyConnectorScheduler.exports(),
};
