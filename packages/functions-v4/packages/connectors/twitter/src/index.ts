import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TwitterAuth} from './auth/twitter.auth';
import {TwitterConnector} from './connectors/twitter_analytics/twitter_analytics.connector';

const providerAuth = new TwitterAuth();

export const twitter: Dictionary = {
  auth: providerAuth.exports(),
};

const twitterAnalyticsConnector = new TwitterConnector(database(), firestore(), auth(), storage());
const twitterAnalyticsConnectorScheduler = new ConnectorScheduler(
  twitterAnalyticsConnector,
  database('scheduler'),
  firestore(),
  storage()
);

twitter.analytics = {
  http: twitterAnalyticsConnector.exports(),
  scheduler: twitterAnalyticsConnectorScheduler.exports(),
};
