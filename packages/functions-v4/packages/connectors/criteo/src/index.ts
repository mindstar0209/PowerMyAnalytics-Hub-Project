import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {CriteoConnector} from './connectors/criteo/criteo.connector';
import {CriteoAuth} from './auth/criteo.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new CriteoAuth();

const criteoConnector = new CriteoConnector(database(), firestore(), auth(), storage());
const criteoConnectorScheduler = new ConnectorScheduler(criteoConnector, database('scheduler'), firestore(), storage());

export const criteo = {
  auth: providerAuth.exports(),

  http: criteoConnector.exports(),
  scheduler: criteoConnectorScheduler.exports(),
};
