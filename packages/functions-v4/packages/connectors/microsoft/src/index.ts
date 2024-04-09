import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {BingConnector} from './connectors/bing/bing.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {MicrosoftAuth} from './auth/microsoft.auth';

const providerAuth = new MicrosoftAuth();

const bingConnector = new BingConnector(database(), firestore(), auth(), storage());
const bingConnectorScheduler = new ConnectorScheduler(bingConnector, database('scheduler'), firestore(), storage());

export const bing = {
  auth: providerAuth.exports(),

  http: bingConnector.exports(),
  scheduler: bingConnectorScheduler.exports(),
};
