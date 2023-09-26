import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {Dictionary} from '@pma/shared/interfaces/dictionary.interface';
import {ConnectorScheduler} from '@pma-functions/connectors-base/src/scheduler/connector.scheduler';
import {TwitterAuth} from './auth/twitter.auth';

const providerAuth = new TwitterAuth();

export const twitter: Dictionary = {
  auth: providerAuth.exports(),
};

import {TwitterConnector} from './connectors/twitter_analytics/twitter_analytics.connector'; // TODO move up to imports
const twitterAnalyticsConnector = new TwitterConnector(database(), firestore(), auth());
const twitterAnalyticsConnectorScheduler = new ConnectorScheduler(
  twitterAnalyticsConnector,
  database(),
  firestore(),
  storage()
);

twitter.analytics = {
  http: twitterAnalyticsConnector.exports(),
  scheduler: twitterAnalyticsConnectorScheduler.exports(),
};
