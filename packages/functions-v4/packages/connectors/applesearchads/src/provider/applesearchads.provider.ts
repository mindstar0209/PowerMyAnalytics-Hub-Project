import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {AppleSearchAdsAuth} from '../auth/applesearchads.auth';
import {AppleSearchAdsAccount} from '../applesearchads.account';

export class AppleSearchAdsProvider extends Provider<AppleSearchAdsAccount> {
  type = 'applesearchads';

  metadata = new Metadata(this.type, 'Apple Search Ads', new MetadataColor('#F7F7F7', 'black'));
  auth = new AppleSearchAdsAuth();
}
