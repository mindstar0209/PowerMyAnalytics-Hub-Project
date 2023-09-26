import {TwitterConnector} from './twitter_analytics.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Twitter Connector', () => {
  const context: any = {
    connector: new TwitterConnector(database(), firestore(), auth()),
    accountId: 'twitter-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
