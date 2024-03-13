import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {BigCommerceProvider} from '../../provider/bigcommerce.provider';
import {BigCommerceConnectorConfig} from './config/bigcommerce.config';
import {BigCommerceConnectorSchema} from './schema/bigcommerce.schema';
import {BigCommerceAccount} from '../../bigcommerce.account';
import {BigCommerceOrdersReport} from './reports/orders.report';
import {BigCommerceCustomersReport} from './reports/customers.report';
import {BigCommerceInventoryReport} from './reports/inventory.report';
import {Storage} from '@google-cloud/storage';

export class BigCommerceConnector extends Connector<BigCommerceAccount> {
  type = 'bigcommerce';

  provider = new BigCommerceProvider();
  metadata = new Metadata(this.type, 'BigCommerce');

  config = new BigCommerceConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = BigCommerceConnectorSchema;

  reports = [new BigCommerceOrdersReport(), new BigCommerceCustomersReport(), new BigCommerceInventoryReport()];

  dataStudioConfig = {
    appsScriptId: '1FDT7maZHA7xwbH5ObTZGYOqVfQqydHeOVTfA1kIBKySfYf4cHQqG1U-p',
    deploymentId: 'AKfycbwYXSH3pkYaxo6mLT5YGoTSZuD5_HbU7TNEOimK-T9yfWYYt9ntUX5wuptvDcK8_TY',
    templateId: '98683cb2-7890-4d86-98e8-925123278c15',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
