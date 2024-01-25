import {AdRollConnector} from './adroll.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('AdRoll Connector', () => {
  const context: any = {
    connector: new AdRollConnector(database(), firestore(), auth(), storage()),
    accountId: 'adroll-YMIY7O7IXVDJDM3SB6WNM5',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
