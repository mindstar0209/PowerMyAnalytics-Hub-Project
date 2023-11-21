import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {SnapchatAuth} from '../auth/snapchat.auth';
import {SnapchatAccount} from '../snapchat.account';

export class SnapchatProvider extends Provider<SnapchatAccount> {
  type = 'snapchat';

  metadata = new Metadata(this.type, 'Snapchat Ads', new MetadataColor('#fffc00', 'black'));
  auth = new SnapchatAuth();
}
