import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {QuoraAuth} from './auth/quora.auth';

const providerAuth = new QuoraAuth();

import {QuoraConnector} from './connectors/quora/quora.connector'; // TODO move up to imports
const quoraConnector = new QuoraConnector(database(), firestore(), auth());
const quoraConnectorScheduler = new ConnectorScheduler(quoraConnector, database(), firestore(), storage());

export const quora: Dictionary = {
  auth: providerAuth.exports(),

  http: quoraConnector.exports(),
  scheduler: quoraConnectorScheduler.exports(),
};
