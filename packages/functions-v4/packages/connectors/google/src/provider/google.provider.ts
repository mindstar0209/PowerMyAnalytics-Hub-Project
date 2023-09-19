import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {GoogleAuth} from '../auth/google.auth';
import {GoogleAccount} from '../google.account';

export class GoogleProvider extends Provider<GoogleAccount> {
  type = 'google';

  metadata = new Metadata(this.type, 'Google', new MetadataColor('#4285F4', 'white'));
  auth = new GoogleAuth();
}
