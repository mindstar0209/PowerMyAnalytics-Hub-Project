import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {AmazonConnector} from './connectors/amazon/amazon.connector';
import {AmazonConnectorScheduler} from './connectors/amazon/scheduler/amazon.scheduler';
import {AmazonAuth} from './auth/amazon.auth';

const providerAuth = new AmazonAuth();

const amazonConnector = new AmazonConnector(database(), firestore(), auth(), storage());
const amazonConnectorScheduler = new AmazonConnectorScheduler(amazonConnector, database('scheduler'), firestore(), storage());

export const amazon = {
  auth: providerAuth.exports(),

  http: amazonConnector.exports(),
  scheduler: amazonConnectorScheduler.exports(),
};
