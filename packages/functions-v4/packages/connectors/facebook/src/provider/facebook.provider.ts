import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {FacebookAdsAuth} from '../auth/facebook.auth';
import {FacebookAdsAccount} from '../facebook.account';

export class FacebookAdsProvider extends Provider<FacebookAdsAccount> {
  type = 'facebook';

  metadata = new Metadata(this.type, 'Facebook & Instagram', new MetadataColor('#3b5998', 'white'));
  auth = new FacebookAdsAuth();
}
