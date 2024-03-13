import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {ShopifyProvider} from '../../provider/shopify.provider';
import {ShopifyConnectorConfig} from './config/shopify.config';
import {ShopifyConnectorSchema} from './schema/shopify.schema';
import {ShopifyAccount} from '../../shopify.account';
import {ShopifyOrdersDimensionsReport} from './reports/orders_dimensions.report';
import {ShopifyOrdersReport} from './reports/orders.report';
import {ShopifyLineItemsReport} from './reports/line_items.report';
import {ShopifyInventoryReport} from './reports/inventory.report';
import {ShopifyInventoryVariationsReport} from './reports/inventory_variations.report';
import {Storage} from '@google-cloud/storage';
import {BaseShopifyOrdersAndLineItemsReport} from './reports/_baseOrdersAndLineItemsReport';

export class ShopifyConnector extends Connector<ShopifyAccount> {
  type = 'shopify';

  provider = new ShopifyProvider();
  metadata = new Metadata(this.type, 'Shopify');

  config = new ShopifyConnectorConfig();

  customSchema = require('./schema/schema.json');
  schemaClass = ShopifyConnectorSchema;
  secrets = ['SHOPIFY_CLIENT_SECRET', 'SHOPIFY_API_SECRET_KEY'];

  reports = [
    new ShopifyOrdersReport(),
    new BaseShopifyOrdersAndLineItemsReport(),
    new ShopifyOrdersDimensionsReport(),
    new ShopifyInventoryReport(),
    new ShopifyInventoryVariationsReport(),
    new ShopifyLineItemsReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1mdeiD4MdcsUSKtlTUvqRAC_8egV1TlkmaAtnU748YlcvkzJORP58HzSL',
    deploymentId: 'AKfycbxV0--B1PTl6TuPsnqJ7RaZl9P09FlT7OQ7Isbq38Na3hjhkNEhypDG1wgTgoWPTKQ',
    templateId: '9cf0fb91-39c3-4dfb-9e32-be46348a8d45',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }

  // TODO add GDPR webhooks from v3
}
