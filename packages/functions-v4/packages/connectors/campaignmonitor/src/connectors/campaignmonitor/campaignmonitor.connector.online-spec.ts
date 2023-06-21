import {CampaignMonitorConnector} from './campaignmonitor.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore} from '@pma-functions/core/src/firebase';

describe('CampaignMonitor Connector', () => {
  const context: any = {
    connector: new CampaignMonitorConnector(database(), firestore(), auth()),
    accountId: 'campaignmonitor-', // TODO: Add testing account
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
