import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {AmazonConnector} from './connectors/amazon/amazon.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {AmazonAuth} from './auth/amazon.auth';

const providerAuth = new AmazonAuth();

const amazonConnector = new AmazonConnector(database(), firestore(), auth(), storage());
const amazonConnectorScheduler = new ConnectorScheduler(amazonConnector, database('scheduler'), firestore(), storage());

export const amazon = {
  auth: providerAuth.exports(),

  http: amazonConnector.exports(),
  scheduler: amazonConnectorScheduler.exports(),
};
