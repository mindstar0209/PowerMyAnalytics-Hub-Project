import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonMwsAuth} from './auth/amazonmws.auth';
import {AmazonMwsConnector} from './connectors/amazonmws/amazonmws.connector';
import {AmazonMwsConnectorScheduler} from './connectors/amazonmws/scheduler/amazonmws.scheduler'; // TODO move up to imports

const providerAuth = new AmazonMwsAuth();

const amazonmwsConnector = new AmazonMwsConnector(database(), firestore(), auth());
const amazonmwsConnectorScheduler = new AmazonMwsConnectorScheduler(
  amazonmwsConnector,
  database(),
  firestore(),
  storage()
);

export const amazonmws: Dictionary = {
  auth: providerAuth.exports(),

  http: amazonmwsConnector.exports(),
  scheduler: amazonmwsConnectorScheduler.exports(),
};
