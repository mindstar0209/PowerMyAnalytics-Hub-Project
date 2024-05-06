import {HubspotConnector} from './hubspot.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';
import {HubspotAPIClient} from '../../api/hubspot.api';

HubspotAPIClient.rtdb = database();
describe('Hubspot Connector', () => {
  const context: any = {
    connector: new HubspotConnector(database(), firestore(), auth(), storage()),
    accountId: 'hubspot-21748317',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
