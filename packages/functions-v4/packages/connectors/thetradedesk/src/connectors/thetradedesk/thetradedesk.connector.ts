import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {TheTradeDeskProvider} from '../../provider/thetradedesk.provider';
import {TheTradeDeskConnectorConfig} from './config/thetradedesk.config';

import {TheTradeDeskAccount} from '../../thetradedesk.account';
import {TheTradeDeskCampaignsReport} from './reports/campaigns.report';
import {Storage} from '@google-cloud/storage';

export class TheTradeDeskConnector extends Connector<TheTradeDeskAccount> {
  type = 'thetradedesk';

  provider = new TheTradeDeskProvider();
  metadata = new Metadata(this.type, 'The Trade Desk');

  config = new TheTradeDeskConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [new TheTradeDeskCampaignsReport()];

  dataStudioConfig = {
    appsScriptId: '',
    deploymentId: '',
    templateId: '',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
