import {QuoraConnector} from './quora.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Quora Connector', () => {
  const context: any = {
    connector: new QuoraConnector(database(), firestore(), auth(), storage()),
    accountId: 'quora-5d53917cdb0a467fa9bdd7a991362a7b',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
