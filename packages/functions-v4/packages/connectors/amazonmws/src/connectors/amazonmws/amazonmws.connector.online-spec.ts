import {AmazonMWSConnector} from './amazonmws.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {AmazonMWSAPIClient} from '../../api/amazonmws.api';

AmazonMWSAPIClient.rtdb = database();

describe('AmazonMWS Connector', () => {
  const context: any = {
    connector: new AmazonMWSConnector(database(), firestore(), auth(), storage()),
    accountId: 'amazonmws-A21J0N0ZYP0SZ9',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
