import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {ShopifyConnector} from './connectors/shopify/shopify.connector';

export const shopify = new ShopifyConnector(database(), firestore(), auth()).exports();
