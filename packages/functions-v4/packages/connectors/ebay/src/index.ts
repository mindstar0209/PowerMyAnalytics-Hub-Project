import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {EbayConnector} from './connectors/ebay/ebay.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {EbayAuth} from './auth/ebay.auth';

const providerAuth = new EbayAuth();

const cartStackConnector = new EbayConnector(database(), firestore(), auth());
const cartStackConnectorScheduler = new ConnectorScheduler(cartStackConnector, database(), firestore(), storage());

export const cartstack = {
  auth: providerAuth.exports(),

  cartstack: {
    http: cartStackConnector.exports(),
    scheduler: cartStackConnectorScheduler.exports(),
  },
};
