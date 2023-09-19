import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {SnapchatAuth} from './auth/snapchat.auth';
import {SnapchatConnector} from './connectors/snapchat/snapchat.connector';
import {SnapchatAPIClient} from './api/snapchat.api';
import {SnapchatScheduler} from './connectors/snapchat/scheduler/snapchat.scheduler';

SnapchatAPIClient.rtdb = database();
const providerAuth = new SnapchatAuth();

const snapchatConnector = new SnapchatConnector(database(), firestore(), auth());
const snapchatConnectorScheduler = new SnapchatScheduler(snapchatConnector, database(), firestore(), storage());

export const snapchat: Dictionary = {
  auth: providerAuth.exports(),
  http: snapchatConnector.exports(),
  scheduler: snapchatConnectorScheduler.exports(),
};
