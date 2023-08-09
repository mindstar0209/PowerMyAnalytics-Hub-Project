import {GoogleSearchConsoleConnector} from './google_searchconsole.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('GoogleSearchConsole Connector', () => {
  const context: any = {
    connector: new GoogleSearchConsoleConnector(database(), firestore(), auth()),
    accountId: 'google-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
