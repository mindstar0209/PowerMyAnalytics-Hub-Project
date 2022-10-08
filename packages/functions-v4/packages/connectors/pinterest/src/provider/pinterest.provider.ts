import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {PinterestAuth} from '../auth/pinterest.auth';
import {PinterestAccount} from '../pinterest.account';

export class PinterestProvider extends Provider<PinterestAccount> {
  type = 'pinterest';

  metadata = new Metadata(this.type, 'Pinterest', new MetadataColor('#C92228', 'white'));
  auth = new PinterestAuth();
}
