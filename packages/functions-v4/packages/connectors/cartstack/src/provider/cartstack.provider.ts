import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {CartStackAuth} from '../auth/cartstack.auth';
import {CartStackAccount} from '../cartstack.account';

export class CartStackProvider extends Provider<CartStackAccount> {
  type = 'cartstack';

  metadata = new Metadata(this.type, 'CartStack', new MetadataColor('#52527a', 'white'));
  auth = new CartStackAuth();
}
