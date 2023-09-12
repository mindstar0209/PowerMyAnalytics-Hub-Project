import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {TikTokAuth} from '../auth/tiktok.auth';
import {TikTokAccount} from '../tiktok.account';

export class TikTokProvider extends Provider<TikTokAccount> {
  type = 'tiktok';

  metadata = new Metadata(this.type, 'TikTok Ads', new MetadataColor('#111111', 'white'));
  auth = new TikTokAuth();
}
