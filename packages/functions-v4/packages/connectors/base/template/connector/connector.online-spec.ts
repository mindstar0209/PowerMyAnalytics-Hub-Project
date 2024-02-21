import {__CONNECTOR_NAME__Connector} from './__CONNECTOR_TYPE__.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('__CONNECTOR_NAME__ Connector', () => {
  const context: any = {
    connector: new __CONNECTOR_NAME__Connector(database(), firestore(), auth(), storage()),
    accountId: '__PROVIDER_TYPE__-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
