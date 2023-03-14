import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {WoocommerceAuth} from '../auth/woocommerce.auth';
import {WoocommerceAccount} from '../woocommerce.account';

export class WoocommerceProvider extends Provider<WoocommerceAccount> {
  type = 'woocommerce';

  metadata = new Metadata(this.type, 'WooCommerce', new MetadataColor('#7F54B3', 'white'));
  auth = new WoocommerceAuth();
}
