import {Metadata, MetadataColor} from '@pma-functions/connectors-base/src/metadata/metadata';
import {Provider} from '@pma-functions/connectors-base/src/base.provider';
import {CriteoAuth} from '../auth/criteo.auth';
import {CriteoAccount} from '../criteo.account';

export class CriteoProvider extends Provider<CriteoAccount> {
  type = 'criteo';

  metadata = new Metadata(this.type, 'Criteo', new MetadataColor('#FB9816', 'white'));
  auth = new CriteoAuth();
}
