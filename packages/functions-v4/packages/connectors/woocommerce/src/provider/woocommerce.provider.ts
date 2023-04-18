import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {WooCommerceAuth} from '../auth/woocommerce.auth';
import {WooCommerceAccount} from '../woocommerce.account';

export class WooCommerceProvider extends Provider<WooCommerceAccount> {
  type = 'woocommerce';

  metadata = new Metadata(this.type, 'WooCommerce', new MetadataColor('#7F54B3', 'white'));
  auth = new WooCommerceAuth();
}
