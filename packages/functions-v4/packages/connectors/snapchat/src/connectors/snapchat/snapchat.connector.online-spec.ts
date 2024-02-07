import {SnapchatConnector} from './snapchat.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {SnapchatAPIClient} from '../../api/snapchat.api';

SnapchatAPIClient.rtdb = database();

describe('Snapchat Connector (online)', () => {
  const context: any = {
    connector: new SnapchatConnector(database(), firestore(), auth(), storage()),
    accountId: 'snapchat-d7648645-61d6-4332-9692-8bd7f44505aa',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
