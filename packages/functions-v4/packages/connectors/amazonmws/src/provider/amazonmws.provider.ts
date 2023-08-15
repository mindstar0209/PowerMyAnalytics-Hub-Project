import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {AmazonMWSAuth} from '../auth/amazonmws.auth';
import {AmazonMWSAccount} from '../amazonmws.account';

export class AmazonMwsProvider extends Provider<AmazonMWSAccount> {
  type = 'amazonmws';

  metadata = new Metadata(this.type, 'Amazon Seller Central', new MetadataColor('#ff9900', 'black'), {
    logo: 'amazon/amazon',
  });
  auth = new AmazonMWSAuth();
}
