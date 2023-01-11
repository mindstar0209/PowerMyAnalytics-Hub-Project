import {ShipStationConnector} from './shipstation.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('ShipStation Connector', () => {
  const context: any = {
    connector: new ShipStationConnector(database(), firestore(), auth()),
    accountId: 'shipstation-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
