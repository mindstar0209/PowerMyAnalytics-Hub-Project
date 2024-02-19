import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {WooCommerceProvider} from '../../provider/woocommerce.provider';
import {WooCommerceConnectorConfig} from './config/woocommerce.config';
import {WooCommerceAccount} from '../../woocommerce.account';
import {WooCommerceOrdersReport} from './reports/orders.report';
import {WooCommerceOrdersLineItemsReport} from './reports/orders_line_items.report';
import {WooCommerceOrdersDimensionsReport} from './reports/orders_dimensions.report';
import {WooCommerceLineItemsReport} from './reports/line_items.report';
import {WooCommerceCustomersReport} from './reports/customers.report';
import {WooCommerceInventoryReport} from './reports/inventory.report';
import {Storage} from '@google-cloud/storage';

export class WooCommerceConnector extends Connector<WooCommerceAccount> {
  type = 'woocommerce';

  provider = new WooCommerceProvider();
  metadata = new Metadata(this.type, 'WooCommerce');

  config = new WooCommerceConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new WooCommerceOrdersReport(),
    new WooCommerceOrdersLineItemsReport(),
    new WooCommerceOrdersDimensionsReport(),
    new WooCommerceLineItemsReport(),
    new WooCommerceCustomersReport(),
    new WooCommerceInventoryReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1b3eIrVopNzgppIzG-9TJs2VVBqK9cZgUPprANy836fPosBpmBZAbK3zZ',
    deploymentId: 'AKfycbzSGZZ_OwKVjuYevnhuJfZRALT-xTImgS5NyvMv_iFbKmsQj1IXZjZOYdvJeVwycwk',
    templateId: '9ee1eb7d-604a-4ec6-b78f-498800bc76f5',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
