import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {TaboolaAuth} from '../auth/taboola.auth';
import {TaboolaAccount} from '../taboola.account';

export class TaboolaProvider extends Provider<TaboolaAccount> {
  type = 'taboola';

  metadata = new Metadata(this.type, 'Taboola', new MetadataColor('#004d99', 'white'));
  auth = new TaboolaAuth();
}
