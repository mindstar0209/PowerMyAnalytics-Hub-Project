import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {AmazonMWSAuth} from './auth/amazonmws.auth';
import {AmazonMWSConnector} from './connectors/amazonmws/amazonmws.connector';
import {AmazonMWSConnectorScheduler} from './connectors/amazonmws/scheduler/amazonmws.scheduler';
import {AmazonMWSAPIClient} from './api/amazonmws.api';

AmazonMWSAPIClient.rtdb = database();

const providerAuth = new AmazonMWSAuth();

const amazonmwsConnector = new AmazonMWSConnector(database(), firestore(), auth(), storage());
const amazonmwsConnectorScheduler = new AmazonMWSConnectorScheduler(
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
