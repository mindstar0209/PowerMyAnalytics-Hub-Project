import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {CriteoProvider} from '../../provider/criteo.provider';
import {CriteoConnectorConfig} from './config/criteo.config';
import {CriteoConnectorSchema} from './schema/criteo.schema';

import {CriteoAccount} from '../../criteo.account';
import {CriteoCampaignsReport} from './reports/campaigns.report';

export class CriteoConnector extends Connector<CriteoAccount> {
  type = 'criteo';

  provider = new CriteoProvider();
  metadata = new Metadata(this.type, 'Criteo');

  config = new CriteoConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = CriteoConnectorSchema;

  reports = [new CriteoCampaignsReport()];

  // TODO implement
  // minTaskDays = 4; // Criteo data changes after some time

  // TODO implement
  // googleAnalyticsConfig = {
  //   date: [this.dateColumn],
  //   source: [],
  //   medium: [],
  //   campaign: ['Campaign_Name'],
  //   adCost: ['Cost'],
  //   adClicks: ['Clicks'],
  //   impressions: ['Impressions']
  // };

  dataStudioConfig = {
    appsScriptId: '1UaFyHZy0oPnz8S6eKXEk-mRk58lY5VF7h9gWPX8RD2PbOocHwv3KqvN1',
    deploymentId: 'AKfycbyHF6mUr1B4KKy1s51xAhrZJ7Gr5SAUieQrU6J8Y5q85D8oU3PA4ls',
    templateId: '1PHLCA79vpbcyIRYWsirnyr-I2WnnCEve',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
