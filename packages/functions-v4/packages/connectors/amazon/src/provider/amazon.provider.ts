import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {AmazonAuth} from '../auth/amazon.auth';
import {AmazonAdsAccount} from '../amazon.account';

export class AmazonProvider extends Provider<AmazonAdsAccount> {
  type = 'amazon';

  metadata = new Metadata(this.type, 'Amazon Ads', new MetadataColor('#ff9900', 'black'), {logo: 'amazon'});
  auth = new AmazonAuth();
}
