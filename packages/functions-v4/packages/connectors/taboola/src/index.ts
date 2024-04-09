import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TaboolaAuth} from './auth/taboola.auth';
import {TaboolaConnector} from './connectors/taboola/taboola.connector';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';

const providerAuth = new TaboolaAuth();

const taboolaConnector = new TaboolaConnector(database(), firestore(), auth(), storage());
const taboolaConnectorScheduler = new ConnectorScheduler(taboolaConnector, database('scheduler'), firestore(), storage());

export const taboola: Dictionary = {
  auth: providerAuth.exports(),

  http: taboolaConnector.exports(),
  scheduler: taboolaConnectorScheduler.exports(),
};
