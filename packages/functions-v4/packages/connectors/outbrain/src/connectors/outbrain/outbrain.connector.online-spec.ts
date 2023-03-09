import {OutbrainConnector} from './outbrain.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Outbrain Connector', () => {
  const context: any = {
    connector: new OutbrainConnector(database(), firestore(), auth()),
    accountId: 'outbrain-morgan-jones@powermyanalytics-com',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
