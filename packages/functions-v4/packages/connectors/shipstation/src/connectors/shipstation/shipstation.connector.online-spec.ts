import {ShipStationConnector} from './shipstation.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('ShipStation Connector', () => {
  const context: any = {
    connector: new ShipStationConnector(database(), firestore(), auth(), storage()),
    accountId: 'shipstation-66344c20-3f4d-40e7-a0e5-d5cdfc93e013',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
