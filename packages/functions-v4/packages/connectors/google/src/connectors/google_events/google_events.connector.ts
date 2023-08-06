import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {GoogleProvider} from '../../provider/google.provider';
import {GoogleEventsConnectorConfig} from './config/google_events.config';

import {GoogleAccount} from '../../google.account';
import {GoogleEventsInsightsReport} from './reports/insights.report';

export class GoogleEventsConnector extends Connector<GoogleAccount> {
  type = 'google_events';

  provider = new GoogleProvider();
  metadata = new Metadata(this.type, 'BigQuery (Firebase Events)');

  config = new GoogleEventsConnectorConfig();

  customSchema = require('./schema/schema.json');

  secrets = ['GOOGLE_CLIENT_SECRET'];

  reports = [new GoogleEventsInsightsReport()];

  dataStudioConfig = {
    sourceNames: ['GOOGLE_SEARCH_CONSOLE'], // TODO
    appsScriptId: '1-rl6LwV1kUPeL_h2-nVu7afshy6Aj23IFzkrBFOLGY1XxoUQNMudav', // TODO
    deploymentId: 'AKfycbybLUkmAQ2VmP1CsiDQjJ_QM7qo0hyJbdD2iICqS--V3w-u_cmPV5pmOizoStWGek8', // TODO
    templateId: '27ce8dd3-4720-458d-b4a4-b72d27359d4a', // TODO
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
