import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {EbayConnector} from './connectors/ebay/ebay.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {EbayAuth} from './auth/ebay.auth';

const providerAuth = new EbayAuth();

const ebayConnector = new EbayConnector(database(), firestore(), auth(), storage());
const ebayConnectorScheduler = new ConnectorScheduler(ebayConnector, database('scheduler'), firestore(), storage());

export const ebay = {
  auth: providerAuth.exports(),

  http: ebayConnector.exports(),
  scheduler: ebayConnectorScheduler.exports(),
};
