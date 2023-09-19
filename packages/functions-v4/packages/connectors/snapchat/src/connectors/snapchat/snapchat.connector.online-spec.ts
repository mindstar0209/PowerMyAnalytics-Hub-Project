import {SnapchatConnector} from './snapchat.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('Snapchat Connector', () => {
  const context: any = {
    connector: new SnapchatConnector(database(), firestore(), auth()),
    accountId: 'snapchat-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
