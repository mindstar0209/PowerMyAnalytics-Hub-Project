import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {BigCommerceAuth} from './auth/bigcommerce.auth';
import {BigCommerceConnector} from './connectors/bigcommerce/bigcommerce.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new BigCommerceAuth();

const bigCommerceConnector = new BigCommerceConnector(database(), firestore(), auth(), storage());
const bigCommerceConnectorScheduler = new ConnectorScheduler(bigCommerceConnector, database('scheduler'), firestore(), storage());

export const bigcommerce = {
  auth: providerAuth.exports(),

  http: bigCommerceConnector.exports(),
  scheduler: bigCommerceConnectorScheduler.exports(),
};
