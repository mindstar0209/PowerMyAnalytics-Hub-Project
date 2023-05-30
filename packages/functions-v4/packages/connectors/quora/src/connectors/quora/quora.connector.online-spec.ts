import {QuoraConnector} from './quora.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Quora Connector', () => {
  const context: any = {
    connector: new QuoraConnector(database(), firestore(), auth()),
    accountId: 'quora-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
