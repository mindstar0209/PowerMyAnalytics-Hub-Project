import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {PinterestAdsConnector} from './connectors/pinterest_ads/pinterest_ads.connector';

export const pinterestAds = new PinterestAdsConnector(database(), firestore(), auth()).exports();

import {PinterestAdsConnector} from './connectors/pinterest_ads/pinterest_ads.connector';

export const pinterest_ads = new PinterestAdsConnector(database(), firestore(), auth()).exports();

import {PinterestAdsConnector} from './connectors/pinterest_ads/pinterest_ads.connector';

export const pinterest_ads = new PinterestAdsConnector(database(), firestore(), auth()).exports();
