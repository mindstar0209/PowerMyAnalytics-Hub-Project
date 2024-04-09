import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {AdRollConnector} from './connectors/adroll/adroll.connector';
import {AdRollAuth} from './auth/adroll.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new AdRollAuth();

const adrollConnector = new AdRollConnector(database(), firestore(), auth(), storage());
const adrollConnectorScheduler = new ConnectorScheduler(adrollConnector, database('scheduler'), firestore(), storage());

export const adroll = {
  auth: providerAuth.exports(),

  http: adrollConnector.exports(),
  scheduler: adrollConnectorScheduler.exports(),
};
