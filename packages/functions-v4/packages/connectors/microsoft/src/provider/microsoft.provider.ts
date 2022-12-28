import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {MicrosoftAccount} from '../microsoft.account';
import {MicrosoftAuth} from '../auth/microsoft.auth';

export class MicrosoftProvider extends Provider<MicrosoftAccount> {
  type = 'bing';

  metadata = new Metadata(this.type, 'Microsoft Advertising', new MetadataColor('#00ADEF', 'white'));
  auth = new MicrosoftAuth();
}
