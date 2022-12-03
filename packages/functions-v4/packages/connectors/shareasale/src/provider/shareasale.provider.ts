import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {ShareASaleAuth} from '../auth/shareasale.auth';
import {ShareASaleAccount} from '../shareasale.account';

export class ShareASaleProvider extends Provider<ShareASaleAccount> {
  type = 'shareasale';

  metadata = new Metadata(this.type, 'ShareASale', new MetadataColor('#ffcc00', 'white'));
  auth = new ShareASaleAuth();
}
