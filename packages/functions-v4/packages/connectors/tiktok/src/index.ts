import {TikTokConnector} from './connectors/tiktok/tiktok.connector';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {TikTokAuth} from './auth/tiktok.auth';
import {TikTokAPIClient} from './api/tiktok.api';
import {TikTokConnectorScheduler} from './connectors/tiktok/scheduler/tiktok.scheduler';

TikTokAPIClient.rtdb = database();

const providerAuth = new TikTokAuth();

const tiktokConnector = new TikTokConnector(database(), firestore(), auth(), storage());
const tiktokConnectorScheduler = new TikTokConnectorScheduler(tiktokConnector, database('scheduler'), firestore(), storage());

export const tiktok = {
  auth: providerAuth.exports(),

  http: tiktokConnector.exports(),
  scheduler: tiktokConnectorScheduler.exports(),
};
