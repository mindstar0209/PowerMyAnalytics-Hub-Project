import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {ShareASaleProvider} from '../../provider/shareasale.provider';
import {ShareASaleConnectorConfig} from './config/shareasale.config';

import {ShareASaleAccount} from '../../shareasale.account';
import {ShareASaleTransactionsReport} from './reports/transactions.report';
import {ShareASaleBalanceReport} from './reports/balance.report';
import {ShareASaleProgressReport} from './reports/progress.report';
import {ShareASaleProgressDailyReport} from './reports/progress_daily.report';
import {ShareASaleProgressLifetimeReport} from './reports/progress_lifetime.report';
import {Storage} from '@google-cloud/storage';

export class ShareASaleConnector extends Connector<ShareASaleAccount> {
  type = 'shareasale';

  provider = new ShareASaleProvider();
  metadata = new Metadata(this.type, 'ShareASale');

  config = new ShareASaleConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new ShareASaleTransactionsReport(),
    new ShareASaleBalanceReport(),
    new ShareASaleProgressReport(),
    new ShareASaleProgressDailyReport(),
    new ShareASaleProgressLifetimeReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1XpTNLArdTiLY_qM7G5e2Sus7hFstJZRk6D0OUsFYPSRvdkRyGpbVF4A-',
    deploymentId: 'AKfycbyLETMhRLQdtDBzIJGFs0iWcIUrrGvsoO3qWuqh653c7Wt0qFfNG7YIMVMPX8SEnLnX',
    templateId: '7dae7143-f529-4d58-a361-755182b446b5',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
