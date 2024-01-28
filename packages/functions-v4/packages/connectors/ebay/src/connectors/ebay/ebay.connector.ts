import {Connector} from '@pma-functions/connectors-base/src/connector/connector';
import {Metadata} from '@pma-functions/connectors-base/src/metadata/metadata';
import {FirebaseAuth} from '@firebase/auth-types';
import {FirebaseFirestore} from '@firebase/firestore-types';
import {FirebaseDatabase} from '@firebase/database-types';
import {EbayProvider} from '../../provider/ebay.provider';
import {EbayConnectorConfig} from './config/ebay.config';
import {EbayAccount} from '../../ebay.account';
import {EbayItemsReport} from './reports/items.report';
import {EbayOrdersReport} from './reports/orders.report';
import {EbayProfilesReport} from './reports/profiles.report';
import {EbayItemVariationsReport} from './reports/item_variations.report';
import {EbayTrafficDayReport} from './reports/traffic_day.report';
import {EbayTrafficListingReport} from './reports/traffic_listing.report';
import {EbayItemsAndVariationReport} from './reports/items_and_variations';
import {Storage} from '@google-cloud/storage';

export class EbayConnector extends Connector<EbayAccount> {
  type = 'ebay';

  provider = new EbayProvider();
  metadata = new Metadata(this.type, 'eBay Seller Center');

  config = new EbayConnectorConfig();

  customSchema = require('./schema/schema.json');

  secrets = ['EBAY_CLIENT_SECRET'];

  reports = [
    new EbayItemsReport(),
    new EbayOrdersReport(),
    new EbayProfilesReport(),
    new EbayItemVariationsReport(),
    new EbayTrafficDayReport(),
    new EbayTrafficListingReport(),
    new EbayItemsAndVariationReport(),
  ];

  dataStudioConfig = {
    appsScriptId: '1CCxHmpX0ZkwIbfQMuv13g-LIotDtwIt6kcTR-f48t6XCHLrObxGtZYE0',
    deploymentId: 'AKfycbzKSXD-PGJJYLK0TntMgMKYPdqSeyluF9xVcMWsNMRaNsRi-iXTpWJR',
    templateId: '690a334e-d5dc-4137-ad3a-aee4ae2f3560',
  };

  constructor(database: FirebaseDatabase, firestore: FirebaseFirestore, auth: FirebaseAuth, storage: Storage) {
    super(database, firestore, auth, storage);
    this.init();
  }
}
