import {ShareASaleConnector} from './shareasale.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('ShareASale Connector', () => {
  const context: any = {
    connector: new ShareASaleConnector(database(), firestore(), auth(), storage()),
    accountId: 'shareasale-29056',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
