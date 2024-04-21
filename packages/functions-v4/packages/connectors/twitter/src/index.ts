import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {TwitterAuth} from './auth/twitter.auth';
import {TwitterConnector} from './connectors/twitter_analytics/twitter_analytics.connector';
import {TwitterAnalyticsConnectorScheduler} from './connectors/twitter_analytics/twitter_analytics.scheduler';

const providerAuth = new TwitterAuth();

export const twitter: Dictionary = {
  auth: providerAuth.exports(),
};

const twitterAnalyticsConnector = new TwitterConnector(database(), firestore(), auth(), storage());
const twitterAnalyticsConnectorScheduler = new TwitterAnalyticsConnectorScheduler(
  twitterAnalyticsConnector,
  database('scheduler'),
  firestore(),
  storage(),
);

twitter.analytics = {
  http: twitterAnalyticsConnector.exports(),
  scheduler: twitterAnalyticsConnectorScheduler.exports(),
};
