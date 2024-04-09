import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {FacebookAuth} from './auth/facebook.auth';
import {FacebookAdsConnector} from './connectors/facebook_ads/facebook_ads.connector';

const providerAuth = new FacebookAuth();

export const facebook: Dictionary = {
  auth: providerAuth.exports(),
};

const facebookAdsConnector = new FacebookAdsConnector(database(), firestore(), auth(), storage());
const facebookAdsConnectorScheduler = new ConnectorScheduler(facebookAdsConnector, database('scheduler'), firestore(), storage());

facebook.ads = {
  http: facebookAdsConnector.exports(),
  scheduler: facebookAdsConnectorScheduler.exports(),
};
