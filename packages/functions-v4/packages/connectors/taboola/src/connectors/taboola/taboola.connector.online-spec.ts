import {TaboolaConnector} from './taboola.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Taboola Connector', () => {
  const context: any = {
    connector: new TaboolaConnector(database(), firestore(), auth(), storage()),
    accountId: 'taboola-taboolaaccount-fletcherallenhcgmailcom',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
