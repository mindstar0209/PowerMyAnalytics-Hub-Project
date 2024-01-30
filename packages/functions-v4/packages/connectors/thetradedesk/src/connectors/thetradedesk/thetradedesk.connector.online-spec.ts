import {TheTradeDeskConnector} from './thetradedesk.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('TheTradeDesk Connector', () => {
  const context: any = {
    connector: new TheTradeDeskConnector(database(), firestore(), auth(), storage()),
    accountId: 'thetradedesk-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
