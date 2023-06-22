import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {AmazonMwsAuth} from './auth/amazonmws.auth';

const providerAuth = new AmazonMwsAuth();

import {AmazonMwsConnector} from './connectors/amazonmws/amazonmws.connector'; // TODO move up to imports
const amazonmwsConnector = new AmazonMwsConnector(database(), firestore(), auth());
const amazonmwsConnectorScheduler = new ConnectorScheduler(amazonmwsConnector, database(), firestore(), storage());

export const amazonmws: Dictionary = {
  auth: providerAuth.exports(),

  http: amazonmwsConnector.exports(),
  scheduler: amazonmwsConnectorScheduler.exports(),
};
