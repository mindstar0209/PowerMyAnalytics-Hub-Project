import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {FacebookAuth} from '../auth/facebook.auth';
import {FacebookAccount} from '../facebook.account';

export class FacebookProvider extends Provider<FacebookAccount> {
  type = 'facebook';

  metadata = new Metadata(this.type, 'Facebook & Instagram', new MetadataColor('#3b5998', 'white'), {
    logo: 'facebook_instagram/facebook_instagram',
  });
  auth = new FacebookAuth();
}
