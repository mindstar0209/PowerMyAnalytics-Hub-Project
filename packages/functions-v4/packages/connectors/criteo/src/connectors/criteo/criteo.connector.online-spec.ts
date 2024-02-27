import {CriteoConnector} from './criteo.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Criteo Connector', () => {
  const context: any = {
    connector: new CriteoConnector(database(), firestore(), auth(), storage()),
    accountId: 'criteo-8c9b9dfa35c24103a572d24591ae72f2_EUR',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
