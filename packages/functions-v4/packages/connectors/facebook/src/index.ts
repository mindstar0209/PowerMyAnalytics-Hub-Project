import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {FacebookAdsAuth} from './auth/facebook.auth';
import {FacebookAdsConnector} from './connectors/facebook_ads/facebook_ads.connector';

const providerAuth = new FacebookAdsAuth();

export const facebook: Dictionary = {
  auth: providerAuth.exports(),
};

const facebookAdsConnector = new FacebookAdsConnector(database(), firestore(), auth());
const facebookAdsConnectorScheduler = new ConnectorScheduler(facebookAdsConnector, database(), firestore(), storage());

facebook.ads = {
  http: facebookAdsConnector.exports(),
  scheduler: facebookAdsConnectorScheduler.exports(),
};
