import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {WoocommerceProvider} from '../../provider/woocommerce.provider';
import {WoocommerceConnectorConfig} from './config/woocommerce.config';

import {WoocommerceAccount} from '../../woocommerce.account';
import {WoocommerceOrdersReport} from './reports/orders.report';
import {WoocommerceOrdersLineItemsReport} from './reports/orders_line_items.report';
import {WoocommerceOrdersDimensionsReport} from './reports/orders_dimensions.report';
import {WoocommerceLineItemsReport} from './reports/line_items.report';
import {WoocommerceCustomersReport} from './reports/customers.report';
import {WoocommerceInventoryReport} from './reports/inventory.report';

export class WoocommerceConnector extends Connector<WoocommerceAccount> {
  type = 'woocommerce';

  provider = new WoocommerceProvider();
  metadata = new Metadata(this.type, 'WooCommerce');

  config = new WoocommerceConnectorConfig();

  customSchema = require('./schema/schema.json');

  reports = [
    new WoocommerceOrdersReport(),
    new WoocommerceOrdersLineItemsReport(),
    new WoocommerceOrdersDimensionsReport(),
    new WoocommerceLineItemsReport(),
    new WoocommerceCustomersReport(),
    new WoocommerceInventoryReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1b3eIrVopNzgppIzG-9TJs2VVBqK9cZgUPprANy836fPosBpmBZAbK3zZ',
    deploymentId: 'AKfycbzSGZZ_OwKVjuYevnhuJfZRALT-xTImgS5NyvMv_iFbKmsQj1IXZjZOYdvJeVwycwk',
    templateId: '48dee510-2b5f-4a45-b361-a6c3bbeef13b',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth) {
    super(database, firestore, auth);
    this.init();
  }
}
