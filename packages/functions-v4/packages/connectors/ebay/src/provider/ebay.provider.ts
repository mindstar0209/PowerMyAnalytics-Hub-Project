import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {EbayAuth} from '../auth/ebay.auth';
import {EbayAccount} from '../ebay.account';

export class EbayProvider extends Provider<EbayAccount> {
  type = 'ebay';

  metadata = new Metadata(this.type, 'eBay Seller Center', new MetadataColor('#b62020', 'white'));
  auth = new EbayAuth();
}
