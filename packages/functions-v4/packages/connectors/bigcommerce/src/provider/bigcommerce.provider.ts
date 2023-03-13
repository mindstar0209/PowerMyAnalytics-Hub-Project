import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {BigCommerceAuth} from '../auth/bigcommerce.auth';
import {BigCommerceAccount} from '../bigcommerce.account';

export class BigCommerceProvider extends Provider<BigCommerceAccount> {
  type = 'bigcommerce';

  metadata = new Metadata(this.type, 'BigCommerce', new MetadataColor('#273a8a', 'white'));
  auth = new BigCommerceAuth();
}
