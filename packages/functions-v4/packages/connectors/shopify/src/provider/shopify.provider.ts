import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {ShopifyAuth} from '../auth/shopify.auth';
import {ShopifyAccount} from '../shopify.account';

export class ShopifyProvider extends Provider<ShopifyAccount> {
  type = 'shopify';

  metadata = new Metadata(this.type, 'Shopify', new MetadataColor('#92B558', 'white'));
  auth = new ShopifyAuth();
}
