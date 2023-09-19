import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TaboolaAuth} from './auth/taboola.auth';

const providerAuth = new TaboolaAuth();

import {TaboolaConnector} from './connectors/taboola/taboola.connector'; // TODO move up to imports
const taboolaConnector = new TaboolaConnector(database(), firestore(), auth());
const taboolaConnectorScheduler = new ConnectorScheduler(taboolaConnector, database(), firestore(), storage());

export const taboola: Dictionary = {
  auth: providerAuth.exports(),

  http: taboolaConnector.exports(),
  scheduler: taboolaConnectorScheduler.exports(),
};
