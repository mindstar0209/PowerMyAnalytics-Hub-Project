import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {AmazonMwsAuth} from '../auth/amazonmws.auth';
import {AmazonMwsAccount} from '../amazonmws.account';

export class AmazonMwsProvider extends Provider<AmazonMwsAccount> {
  type = 'amazonmws';

  metadata = new Metadata(this.type, 'Amazon Seller Central', new MetadataColor('#ff9900', 'black'), {logo: 'amazon'});
  auth = new AmazonMwsAuth();
}
