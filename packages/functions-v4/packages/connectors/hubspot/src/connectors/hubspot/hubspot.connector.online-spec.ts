import {HubspotConnector} from './hubspot.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';
import {HubspotAPIClient} from '../../api/hubspot.api';

HubspotAPIClient.rtdb = database();
describe('Hubspot Connector', () => {
  const context: any = {
    connector: new HubspotConnector(database(), firestore(), auth()),
    accountId: 'hubspot-1162114',
    organizationId: 'gxkqqMMRD9VpWw5R8HiZ',
  };

  testConnectorOnline(context);
});
