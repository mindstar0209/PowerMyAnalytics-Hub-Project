import {CampaignMonitorConnector} from './campaignmonitor.connector';
import {testConnectorOnline} from '@pma-functions/connectors-base/src/connector/connector.extend-online-spec';
import {auth, database, firestore, storage} from '@pma-functions/core/src/firebase';

describe('CampaignMonitor Connector', () => {
  const context: any = {
    connector: new CampaignMonitorConnector(database(), firestore(), auth(), storage()),
    accountId: 'campaignmonitor-chris-araldi@powermyanalytics-com',
    organizationId: 'LythOlpWZHzQFv6XPeRV',
  };

  testConnectorOnline(context);
});
