import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {OutbrainAuth} from '../auth/outbrain.auth';
import {OutbrainAccount} from '../outbrain.account';

export class OutbrainProvider extends Provider<OutbrainAccount> {
  type = 'outbrain';

  metadata = new Metadata(this.type, 'Outbrain', new MetadataColor('#ff9900', 'white'));
  auth = new OutbrainAuth();
}
