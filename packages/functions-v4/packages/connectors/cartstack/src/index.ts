import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {CartStackConnector} from './connectors/cartstack/cartstack.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {CartStackAuth} from './auth/cartstack.auth';

const providerAuth = new CartStackAuth();

const cartStackConnector = new CartStackConnector(database(), firestore(), auth());
const cartStackConnectorScheduler = new ConnectorScheduler(cartStackConnector, database(), firestore(), storage());

export const cartstack = {
  auth: providerAuth.exports(),

  cartstack: {
    http: cartStackConnector.exports(),
    scheduler: cartStackConnectorScheduler.exports(),
  },
};
