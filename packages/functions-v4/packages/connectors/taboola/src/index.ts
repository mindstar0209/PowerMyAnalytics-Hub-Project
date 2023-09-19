import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TaboolaAuth} from './auth/taboola.auth';
import {TaboolaConnector} from './connectors/taboola/taboola.connector';
import {TaboolaScheduler} from './connectors/taboola/scheduler/taboola.scheduler';

const providerAuth = new TaboolaAuth();

const taboolaConnector = new TaboolaConnector(database(), firestore(), auth());
const taboolaConnectorScheduler = new TaboolaScheduler(taboolaConnector, database(), firestore(), storage());

export const taboola: Dictionary = {
  auth: providerAuth.exports(),

  http: taboolaConnector.exports(),
  scheduler: taboolaConnectorScheduler.exports(),
};
