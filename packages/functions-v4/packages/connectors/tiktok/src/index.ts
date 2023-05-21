import {TikTokConnector} from './connectors/tiktok/tiktok.connector';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TikTokAuth} from './auth/tiktok.auth';

const providerAuth = new TikTokAuth();

const tiktokConnector = new TikTokConnector(database(), firestore(), auth());
const tiktokConnectorScheduler = new ConnectorScheduler(tiktokConnector, database(), firestore(), storage());

export const tiktok: Dictionary = {
  auth: providerAuth.exports(),

  http: tiktokConnector.exports(),
  scheduler: tiktokConnectorScheduler.exports(),
};
