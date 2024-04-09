import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {QuoraConnector} from './connectors/quora/quora.connector';
import {QuoraAuth} from './auth/quora.auth';

const providerAuth = new QuoraAuth();
const quoraConnector = new QuoraConnector(database(), firestore(), auth(), storage());
const quoraConnectorScheduler = new ConnectorScheduler(quoraConnector, database('scheduler'), firestore(), storage());

export const quora: Dictionary = {
  auth: providerAuth.exports(),

  http: quoraConnector.exports(),
  scheduler: quoraConnectorScheduler.exports(),
};
