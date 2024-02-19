import {AmazonConnector} from './amazon.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('Amazon Connector', () => {
  const context: any = {
    connector: new AmazonConnector(database(), firestore(), auth(), storage()),
    accountId: 'amazon-amzn1-account-AHCTG73G2FNJFR46SKGHUGKLSBKQ',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
