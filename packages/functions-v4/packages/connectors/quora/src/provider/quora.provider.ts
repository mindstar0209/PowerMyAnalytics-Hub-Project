import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {QuoraAuth} from '../auth/quora.auth';
import {QuoraAccount} from '../quora.account';

export class QuoraProvider extends Provider<QuoraAccount> {
  type = 'quora';

  metadata = new Metadata(this.type, 'Quora Ads', new MetadataColor('#b92b27', 'black'));
  auth = new QuoraAuth();
}
