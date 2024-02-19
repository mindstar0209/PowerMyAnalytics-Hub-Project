import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {TwitterAuth} from '../auth/twitter.auth';
import {TwitterAccount} from '../twitter.account';

export class TwitterProvider extends Provider<TwitterAccount> {
  type = 'twitter';

  metadata = new Metadata(this.type, 'Twitter', new MetadataColor('#00aced', 'white'));
  auth = new TwitterAuth();
}
