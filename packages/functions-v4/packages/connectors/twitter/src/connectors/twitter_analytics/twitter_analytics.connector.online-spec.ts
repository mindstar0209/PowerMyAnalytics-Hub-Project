import {TwitterConnector} from './twitter_analytics.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Twitter Connector', () => {
  const context: any = {
    connector: new TwitterConnector(database(), firestore(), auth(), storage()),
    accountId: 'twitter-1486062273844154373',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
