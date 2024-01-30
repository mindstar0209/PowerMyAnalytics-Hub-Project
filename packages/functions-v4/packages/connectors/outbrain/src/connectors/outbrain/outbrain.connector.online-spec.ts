import {OutbrainConnector} from './outbrain.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Outbrain Connector', () => {
  const context: any = {
    connector: new OutbrainConnector(database(), firestore(), auth(), storage()),
    accountId: 'outbrain-andreas-ahlfeldt@h-2-f-de',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
