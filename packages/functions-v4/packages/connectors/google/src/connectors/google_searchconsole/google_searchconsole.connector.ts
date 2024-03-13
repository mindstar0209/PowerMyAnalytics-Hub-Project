import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {GoogleProvider} from '../../provider/google.provider';
import {GoogleSearchConsoleConnectorConfig} from './config/google_searchconsole.config';
import {GoogleSearchConsoleSitemapsReport} from './reports/sitemaps.report';
import {GoogleSearchConsoleInsightsReport} from './reports/insights.report';
import {GoogleConnector} from '../../google.connector';
import {Storage} from '@google-cloud/storage';

export class GoogleSearchConsoleConnector extends GoogleConnector {
  type = 'google_searchconsole';

  provider = new GoogleProvider();
  metadata = new Metadata(this.type, 'Google Search Console', this.provider.metadata.color, {
    logo: 'google/google_searchconsole',
    websiteType: 'google-search-console',
  });

  config = new GoogleSearchConsoleConnectorConfig();

  customSchema = require('./schema/schema.json');

  secrets = ['GOOGLE_CLIENT_SECRET'];

  reports = [new GoogleSearchConsoleSitemapsReport(), new GoogleSearchConsoleInsightsReport()];

  dataStudioConfig = {
    sourceNames: ['GOOGLE_SEARCH_CONSOLE'],
    appsScriptId: '1-rl6LwV1kUP__eL_h2-nVu7afshy6Aj23IFzkrBFOLGY1XxoUQNMudav',
    deploymentId: 'AKfycbybLUkmAQ2VmP1CsiDQjJ_QM7qo0hyJbdD2iICqS--V3w-u_cmPV5pmOizoStWGek8',
    templateId: '27ce8dd3-4720-458d-b4a4-b72d27359d4a',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
