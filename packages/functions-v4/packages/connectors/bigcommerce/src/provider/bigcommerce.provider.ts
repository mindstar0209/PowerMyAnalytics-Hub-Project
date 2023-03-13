import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {BigcommerceAuth} from '../auth/bigcommerce.auth';
import {BigcommerceAccount} from '../bigcommerce.account';

export class BigcommerceProvider extends Provider<BigcommerceAccount> {
  type = 'bigcommerce';

  metadata = new Metadata(this.type, 'BigCommerce', new MetadataColor('#273a8a', 'white'));
  auth = new BigcommerceAuth();
}
