import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {BigcommerceProvider} from '../../provider/bigcommerce.provider';
import {BigcommerceConnectorConfig} from './config/bigcommerce.config';
import {BigcommerceConnectorSchema} from './schema/bigcommerce.schema';

import {BigcommerceAccount} from '../../bigcommerce.account';
import {BigcommerceOrdersReport} from './reports/orders.report';
import {BigcommerceCustomersReport} from './reports/customers.report';
import {BigcommerceInventoryReport} from './reports/inventory.report';

export class BigcommerceConnector extends Connector<BigcommerceAccount> {
  type = 'bigcommerce';

  provider = new BigcommerceProvider();
  metadata = new Metadata(this.type, 'BigCommerce');

  config = new BigcommerceConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = BigcommerceConnectorSchema;

  reports = [new BigcommerceOrdersReport(), new BigcommerceCustomersReport(), new BigcommerceInventoryReport()];

  dataStudioConfig = {
    appsScriptId: '1FDT7maZHA7xwbH5ObTZGYOqVfQqydHeOVTfA1kIBKySfYf4cHQqG1U-p',
    deploymentId: 'AKfycbwYXSH3pkYaxo6mLT5YGoTSZuD5_HbU7TNEOimK-T9yfWYYt9ntUX5wuptvDcK8_TY',
    templateId: '98683cb2-7890-4d86-98e8-925123278c15',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
