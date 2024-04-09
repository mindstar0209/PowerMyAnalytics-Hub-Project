import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {PinterestAuth} from './auth/pinterest.auth';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {PinterestAdsConnector} from './connectors/pinterest_ads/pinterest_ads.connector';

const providerAuth = new PinterestAuth();

const pinterestAdsConnector = new PinterestAdsConnector(database(), firestore(), auth(), storage());
const pinterestAdsConnectorScheduler = new ConnectorScheduler(
  pinterestAdsConnector,
  database('scheduler'),
  firestore(),
  storage()
);

export const pinterest = {
  auth: providerAuth.exports(),

  ads: {
    http: pinterestAdsConnector.exports(),
    scheduler: pinterestAdsConnectorScheduler.exports(),
  },
};
