import {GoogleSearchConsoleConnector} from './google_searchconsole.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('GoogleSearchConsole Connector', () => {
  const context: any = {
    connector: new GoogleSearchConsoleConnector(database(), firestore(), auth(), storage()),
    accountId: 'google-100369494734555415588',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
