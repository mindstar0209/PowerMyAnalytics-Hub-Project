import {GoogleEventsConnector} from './google_events.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('GoogleEvents Connector', () => {
  const context: any = {
    connector: new GoogleEventsConnector(database(), firestore(), auth()),
    accountId: 'google-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
