import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {CampaignMonitorProvider} from '../../provider/campaignmonitor.provider';
import {CampaignMonitorConnectorConfig} from './config/campaignmonitor.config';
import {CampaignMonitorConnectorSchema} from './schema/campaignmonitor.schema';

import {CampaignMonitorAccount} from '../../campaignmonitor.account';
import {CampaignMonitorListsReport} from './reports/lists.report';
import {CampaignMonitorCampaignsReport} from './reports/campaigns.report';
import {CampaignMonitorAutomationsReport} from './reports/automations.report';
import {CampaignMonitorListsDimensionsReport} from './reports/lists_dimensions.report';
import {CampaignMonitorCampaignsDimensionsReport} from './reports/campaigns_dimensions.report';
import {CampaignMonitorAutomationsDimensionsReport} from './reports/automations_dimensions.report';
import {Storage} from '@google-cloud/storage';

export class CampaignMonitorConnector extends Connector<CampaignMonitorAccount> {
  type = 'campaignmonitor';

  provider = new CampaignMonitorProvider();
  metadata = new Metadata(this.type, 'Campaign Monitor');

  config = new CampaignMonitorConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = CampaignMonitorConnectorSchema;
  secrets = ['CAMPAIGNMONITOR_CLIENT_SECRET'];

  reports = [
    new CampaignMonitorListsReport(),
    new CampaignMonitorCampaignsReport(),
    new CampaignMonitorAutomationsReport(),
    new CampaignMonitorListsDimensionsReport(),
    new CampaignMonitorCampaignsDimensionsReport(),
    new CampaignMonitorAutomationsDimensionsReport(),
  ];

  dataStudioConfig = {
    sourceNames: ['CAMPAIGN_MONITOR'],
    appsScriptId: '12K2mvK67UXnetAujqwE5wHbEa92H0RKR-IZcEKR3qoAtiKF8J7VY3LIn',
    deploymentId: 'AKfycbw0Kwc6VRuxbGKhTOgWWRZ9cKgJ7_dw-w741ya-gfDCxknWBYyIq0hr7tN2bCJqxnI',
    templateId: 'a59d12a1-ebbd-4762-a6bf-71a40ccd41e6',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
