import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {QuoraProvider} from '../../provider/quora.provider';
import {QuoraConnectorConfig} from './config/quora.config';
import {QuoraConnectorSchema} from './schema/quora.schema';
import {QuoraAccount} from '../../quora.account';
import {QuoraDailyReport} from './reports/daily.report';
import {QuoraNonDailyReport} from './reports/non_daily.report';
import {Storage} from '@google-cloud/storage';

export class QuoraConnector extends Connector<QuoraAccount> {
  type = 'quora';

  provider = new QuoraProvider();
  metadata = new Metadata(this.type, 'Quora Ads');

  config = new QuoraConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = QuoraConnectorSchema;
  secrets = ['QUORA_CLIENT_SECRET'];

  reports = [new QuoraDailyReport(), new QuoraNonDailyReport()];

  dataStudioConfig = {
    appsScriptId: '1v3fVU7w_MV661U3kzf_OEqA04njCtKvLTJm5fqdVZDXMqn2TWtUbDvFw',
    deploymentId: 'AKfycbyIMmFN8Wq6L8cYOsxBmiTQN8iOcqHfIHmPQRvXXWm69e3WCcf_p1DEjc-oAtv7udFr',
    templateId: '0a4ce4e2-380e-41c4-9e6c-1a48965cec4a',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
