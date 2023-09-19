import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {SnapchatAuth} from './auth/snapchat.auth';

const providerAuth = new SnapchatAuth();

import {SnapchatConnector} from './connectors/snapchat/snapchat.connector'; // TODO move up to imports
const snapchatConnector = new SnapchatConnector(database(), firestore(), auth());
const snapchatConnectorScheduler = new ConnectorScheduler(snapchatConnector, database(), firestore(), storage());

export const snapchat: Dictionary = {
  auth: providerAuth.exports(),

  http: snapchatConnector.exports(),
  scheduler: snapchatConnectorScheduler.exports(),
};
